import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gpuProbe } from './gpu-resource-probe.mjs';
const directory = 'docs/reports/codex/e5a-four-moons';
mkdirSync(directory, { recursive: true });
const hash = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const choices = [
  ['mimas', 'Мимас'],
  ['tethys', 'Тефия'],
  ['hyperion', 'Гиперион'],
  ['umbriel', 'Умбриэль'],
];
const labels = ['Троянцы Юпитера', 'Околоземные астероиды', 'Кентавры'];
const browser = await chromium.launch({ headless: true });
const result = {
  startedAt: new Date().toISOString(),
  method:
    'Local production Chromium. Reduced-motion deterministic view/toggle soak plus separate normal-motion fixed-overview update window. Not owner acceptance, late JS heap or driver VRAM.',
  browser: browser.version(),
  runnerSHA256: hash('scripts/e5a-four-moons-qa.mjs'),
  probeSHA256: hash('scripts/gpu-resource-probe.mjs'),
  buildFiles: readdirSync('dist/assets')
    .filter((n) => /\.(js|css)$/.test(n))
    .map((name) => ({ name, sha256: hash(`dist/assets/${name}`) })),
  captures: [],
  resources: [],
  errors: [],
};
async function select(page, name) {
  await page
    .getByRole('navigation', { name: 'Навигация по объектам' })
    .getByRole('button', { name, exact: true })
    .click();
  await page.waitForTimeout(250);
}
async function overview(page) {
  await page.getByRole('button', { name: 'Ко всей системе', exact: true }).click();
  await page.waitForTimeout(6500);
}
async function capture(page, file) {
  const state = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > innerWidth,
    dev: !!window.__quasariumQA || !!document.querySelector('canvas')?.dataset.diagnostics,
  }));
  if (state.overflow || state.dev) throw Error(`Invalid production view ${file}`);
  await page.screenshot({ path: `${directory}/${file}` });
  result.captures.push({ file, sha256: hash(`${directory}/${file}`) });
}
async function snapshot(page, label) {
  await page.waitForTimeout(1000);
  const state = await page.evaluate(() => ({
    route: location.pathname,
    gpu: window.__e2GPU
      .filter((s) => s.draws > 0)
      .map(({ buffers, bytes, programs, shaders, textures, renderer }) => ({
        buffers,
        bytes,
        programs,
        shaders,
        textures,
        renderer,
      })),
  }));
  result.resources.push({ label, ...state });
  console.log(JSON.stringify({ label, ...state }));
  return JSON.stringify(state.gpu);
}
try {
  for (const [kind, viewport] of [
    ['desktop', { width: 1600, height: 1000 }],
    ['mobile', { width: 393, height: 851 }],
  ]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' }),
      page = await context.newPage();
    page.on('pageerror', (e) => result.errors.push(e.message));
    page.on('console', (e) => {
      if (e.type() === 'error' && /shader|WebGL|compile/i.test(e.text())) result.errors.push(e.text());
    });
    for (const [id] of [['overview'], ...choices, ['earth'], ['saturn'], ['uranus'], ['sun']]) {
      await page.goto(
        'http://127.0.0.1:4173' +
          (id === 'overview'
            ? '/'
            : id === 'sun'
              ? '/sun'
              : choices.some(([key]) => key === id)
                ? `/${id === 'umbriel' ? 'uranus' : 'saturn'}/${id}`
                : `/${id}/detail`),
      );
      await page.locator('canvas').waitFor();
      await page.waitForTimeout(id === 'earth' ? 5500 : 1800);
      await capture(page, `${kind}-${id}.png`);
      if (kind === 'mobile' && ['hyperion', 'umbriel'].includes(id)) {
        await page.getByRole('button', { name: 'Карточка', exact: true }).click();
        await capture(page, `${kind}-${id}-card.png`);
      }
    }
    await page.goto('http://127.0.0.1:4173/');
    await page.waitForTimeout(1800);
    await page.locator('.app-layers summary').click();
    await capture(page, `${kind}-layers.png`);
    await page.getByRole('checkbox', { name: 'Пояс астероидов', exact: true }).uncheck();
    for (let i = 0; i < labels.length; i++) {
      for (let j = 0; j < labels.length; j++)
        await page.getByRole('checkbox', { name: labels[j], exact: true }).setChecked(i === j);
      await page.locator('.app-layers summary').click();
      await page.waitForTimeout(300);
      await capture(page, `${kind}-group-${i}.png`);
      await page.locator('.app-layers summary').click();
    }
    await context.close();
  }
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    reducedMotion: 'reduce',
  });
  await context.addInitScript(gpuProbe);
  const page = await context.newPage();
  page.on('pageerror', (e) => result.errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/');
  await page.waitForTimeout(6500);
  // Fixed reduced-motion route intentionally isolates E5-A point updates/toggles and cached model LOD from camera tween timing.
  for (let round = 0; round < 3; round++) {
    for (const [, name] of choices) await select(page, name);
    await overview(page);
    await snapshot(page, `prewarm-${round}`);
  }
  const baseline = await snapshot(page, 'baseline');
  for (let round = 1; round <= 20; round++) {
    for (const [, name] of choices) await select(page, name);
    await page.getByRole('button', { name: 'Ко всей системе', exact: true }).click();
    if (round === 10 || round === 20) {
      await page.waitForTimeout(6500);
      if ((await snapshot(page, `cycle-${round}`)) !== baseline)
        throw Error('E5-A retained GPU resources changed after route cycles');
    }
  }
  await page.locator('.app-layers summary').click();
  for (let round = 0; round < 10; round++)
    for (const value of [false, true])
      for (const name of labels) await page.getByRole('checkbox', { name, exact: true }).setChecked(value);
  if ((await snapshot(page, 'layers-restored')) !== baseline)
    throw Error('Population toggles changed retained GPU resources');
  await context.close();
  const live = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    reducedMotion: 'no-preference',
  });
  await live.addInitScript(gpuProbe);
  const livePage = await live.newPage();
  livePage.on('pageerror', (e) => result.errors.push(e.message));
  await livePage.goto('http://127.0.0.1:4173/');
  await livePage.waitForTimeout(6500);
  const liveBaseline = await snapshot(livePage, 'normal-motion-start');
  await livePage.waitForTimeout(20000);
  if ((await snapshot(livePage, 'normal-motion-end')) !== liveBaseline)
    throw Error('Fixed-view normal-motion GPU allocation changed');
  await live.close();
  if (result.errors.length) throw Error(result.errors.join('\n'));
} catch (error) {
  result.failure = error.message;
  throw error;
} finally {
  result.endedAt = new Date().toISOString();
  writeFileSync(`${directory}/qa.json`, JSON.stringify(result, null, 2) + '\n');
  writeFileSync(
    `${directory}/review.html`,
    `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Quasarium · E5-A</title><style>body{background:#10091c;color:#eee;font:16px system-ui;margin:24px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px}img{width:100%}a{color:#c3b0e4}figure{margin:0}</style><h1>E5-A · первые четыре спутника</h1><p>Локальная production-сборка. Четыре новых условных спутника, всего51 модель. Не текущая эфемерида и не полный каталог. Личная приёмка открыта.</p><main>${result.captures.map((c) => `<figure><a href="${c.file}"><img src="${c.file}" alt="${c.file}"></a><figcaption>${c.file}</figcaption></figure>`).join('')}</main></html>`,
  );
  await browser.close();
}
