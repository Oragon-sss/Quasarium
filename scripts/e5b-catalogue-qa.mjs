import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gpuProbe } from './gpu-resource-probe.mjs';
const root = 'docs/reports/codex/e5b-satellite-catalogue';
mkdirSync(root, { recursive: true });
const hash = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const browser = await chromium.launch({ headless: true });
const result = {
  startedAt: new Date().toISOString(),
  browser: browser.version(),
  method:
    'Production desktop/mobile capture and bounded modal/query/filter navigation soak. Software Chromium, not final device/VRAM/late-heap qualification.',
  runnerSHA256: hash('scripts/e5b-catalogue-qa.mjs'),
  probeSHA256: hash('scripts/gpu-resource-probe.mjs'),
  buildFiles: readdirSync('dist/assets')
    .filter((f) => /\.(js|css)$/.test(f))
    .map((file) => ({ file, sha256: hash('dist/assets/' + file) })),
  captures: [],
  resources: [],
  errors: [],
};
const base = 'http://127.0.0.1:4173';
const errors = (page) => {
  page.on('pageerror', (e) => result.errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error' && /shader|webgl|compile/i.test(e.text())) result.errors.push(e.text());
  });
};
async function capture(page, file) {
  const state = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > innerWidth,
    dialogOverflow: [...document.querySelectorAll('.satellite-dialog__body')].some(
      (el) => el.scrollWidth > el.clientWidth + 1,
    ),
    dev: !!window.__quasariumQA || !!document.querySelector('canvas')?.dataset.diagnostics,
  }));
  if (Object.values(state).some(Boolean))
    throw Error('Invalid production view ' + file + JSON.stringify(state));
  await page.screenshot({ path: root + '/' + file });
  result.captures.push({ file, sha256: hash(root + '/' + file) });
}
async function open(page) {
  const objects = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await objects.isVisible()) await objects.click();
  await page.getByRole('button', { name: 'Каталог спутников · 465', exact: true }).click();
  await page.getByRole('dialog').waitFor();
}
try {
  for (const [kind, viewport] of [
    ['desktop', { width: 1600, height: 1000 }],
    ['mobile', { width: 393, height: 851 }],
  ]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const page = await context.newPage();
    errors(page);
    await page.goto(base);
    await page.locator('canvas').waitFor();
    await page.waitForTimeout(2200);
    await capture(page, kind + '-overview.png');
    await open(page);
    await capture(page, kind + '-all.png');
    await page.getByRole('combobox', { name: 'Доступность', exact: true }).selectOption('model');
    await capture(page, kind + '-available-models.png');
    await page.getByRole('combobox', { name: 'Доступность', exact: true }).selectOption('catalogue');
    await page.getByRole('combobox', { name: 'Семейство', exact: true }).selectOption('saturn');
    await capture(page, kind + '-saturn-catalogue.png');
    await page.getByRole('button', { name: 'Следующая страница', exact: true }).click();
    await capture(page, kind + '-saturn-page2.png');
    await page.getByRole('combobox', { name: 'Семейство', exact: true }).selectOption('all');
    await page.getByRole('searchbox', { name: 'Имя или обозначение', exact: true }).fill('S/2010J1');
    await capture(page, kind + '-search.png');
    await page.locator('#satellite-row-jupiter-iau-51').click();
    await capture(page, kind + '-catalogue-record.png');
    for (const [file, url] of [
      ['model-record', '/?moons=umbriel'],
      ['empty', '/?moons=all&moonHost=mercury'],
      ['unknown', '/?moons=not-a-real-satellite'],
      ['last-page', '/?moons=all&moonPage=19'],
    ]) {
      await page.goto(base + url);
      await page.getByRole('dialog').waitFor();
      await capture(page, kind + '-' + file + '.png');
      if (file === 'model-record') {
        await page.getByRole('button', { name: 'К списку спутников', exact: true }).click();
        await capture(page, kind + '-direct-link-list.png');
      }
    }
    if (kind === 'mobile') {
      await page.goto(base + '/?moons=umbriel');
      await page.getByRole('dialog').waitFor();
      await page.locator('html').evaluate((el) => {
        el.style.fontSize = '200%';
      });
      await capture(page, 'mobile-model-record-large.png');
    }
    await context.close();
  }
  const fallback = await browser.newContext({
    viewport: { width: 393, height: 851 },
    reducedMotion: 'reduce',
  });
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args) {
      return String(args[0]).startsWith('webgl') ? null : get.apply(this, args);
    };
  });
  const fallbackPage = await fallback.newPage();
  errors(fallbackPage);
  await fallbackPage.goto(base + '/?moons=europa');
  await fallbackPage.getByRole('dialog').waitFor();
  await capture(fallbackPage, 'mobile-webgl-fallback.png');
  await fallback.close();
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    reducedMotion: 'reduce',
  });
  await context.addInitScript(gpuProbe);
  const page = await context.newPage();
  errors(page);
  await page.goto(base);
  await page.locator('canvas').waitFor();
  await page.waitForTimeout(5000);
  const cdp = await context.newCDPSession(page);
  const sample = async (label) => {
    await page.waitForTimeout(500);
    await cdp.send('HeapProfiler.collectGarbage');
    const gpu = await page.evaluate(() =>
      window.__e2GPU
        .filter((s) => s.draws > 0)
        .map(({ buffers, bytes, programs, shaders, textures, renderer }) => ({
          buffers,
          bytes,
          programs,
          shaders,
          textures,
          renderer,
        })),
    );
    const state = {
      label,
      gpu,
      dom: await cdp.send('Memory.getDOMCounters'),
      heap: await cdp.send('Runtime.getHeapUsage'),
    };
    result.resources.push(state);
    console.log(JSON.stringify(state));
    return JSON.stringify(gpu);
  };
  const cycle = async () => {
    await open(page);
    await page.getByRole('combobox', { name: 'Семейство', exact: true }).selectOption('saturn');
    await page.getByRole('button', { name: 'Следующая страница', exact: true }).click();
    await page.locator('.satellite-list button').first().click();
    await page.getByRole('button', { name: 'К списку спутников', exact: true }).click();
    await page.getByRole('button', { name: 'Закрыть каталог', exact: true }).click();
    await page.waitForURL(base + '/');
  };
  for (let i = 0; i < 3; i++) await cycle();
  const baseline = await sample('baseline');
  for (let i = 1; i <= 20; i++) {
    await cycle();
    if (i === 10 || i === 20)
      if ((await sample('cycle-' + i)) !== baseline)
        throw Error('Retained GPU allocation changed across modal cycles');
  }
  await context.close();
  if (result.errors.length) throw Error(result.errors.join('\n'));
} catch (error) {
  result.failure = error.message;
  throw error;
} finally {
  result.endedAt = new Date().toISOString();
  writeFileSync(root + '/qa.json', JSON.stringify(result, null, 2) + '\n');
  writeFileSync(
    root + '/review.html',
    `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Quasarium · E5-B</title><style>body{background:#10091c;color:#eee;font:16px system-ui;margin:24px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px}img{width:100%}a{color:#c3b0e4}figure{margin:0}</style><h1>E5-B · каталог спутников</h1><p>Локальная сборка.465 записей по срезу2026-10-28:30 моделей,435 записей каталога. Личная приёмка и физические устройства открыты.</p><main>${result.captures.map((c) => `<figure><a href="${c.file}"><img src="${c.file}" alt="${c.file}"></a><figcaption>${c.file}</figcaption></figure>`).join('')}</main></html>`,
  );
  await browser.close();
}
