import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = 'docs/reports/codex/e5c-satellite-parameters';
mkdirSync(root, { recursive: true });
const hash = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const result = { browser: '', captures: [], errors: [], build: readdirSync('dist/assets').filter((f) => /\.(js|css)$/.test(f)).map((f) => ({ file: f, sha256: hash(`dist/assets/${f}`) })) };
const browser = await chromium.launch({ headless: true });
result.browser = browser.version();
async function capture(page, file) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.satellite-dialog, .satellite-dialog__body')].some((e) => e.scrollWidth > e.clientWidth + 1));
  if (overflow) throw Error(`Overflow: ${file}`);
  await page.screenshot({ path: `${root}/${file}` });
  result.captures.push({ file, sha256: hash(`${root}/${file}`) });
}
try {
  for (const [kind, viewport] of [['desktop', { width: 1600, height: 1000 }], ['mobile', { width: 393, height: 851 }]]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', (e) => result.errors.push(e.message));
    for (const [id, label] of [['uranus-iau-15', 'puck'], ['pluto-iau-4', 'kerberos'], ['saturn-s-2009-s1', 'missing']]) {
      await page.goto(`http://127.0.0.1:4173/?moons=${id}`);
      const params = page.getByRole('region', { name: 'Научные параметры спутника' });
      await params.waitFor();
      await params.getByRole('heading', { name: 'Размеры и орбита' }).scrollIntoViewIfNeeded();
      await capture(page, `${kind}-${label}.png`);
      if (label === 'puck') {
        await params.getByRole('heading', { name: /URA184/ }).scrollIntoViewIfNeeded();
        await capture(page, `${kind}-puck-second-solution.png`);
      }
    }
    await page.addStyleTag({ content: 'html {font-size:200% !important}' });
    await page.getByRole('region', { name: 'Научные параметры спутника' }).scrollIntoViewIfNeeded();
    await capture(page, `${kind}-missing-large-text.png`);
    await context.close();
  }
  if (result.errors.length) throw Error(result.errors.join('\n'));
} finally {
  writeFileSync(`${root}/qa.json`, JSON.stringify(result, null, 2) + '\n');
  writeFileSync(`${root}/review.html`, `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>E5-C1 · параметры</title><style>body{font:16px system-ui;background:#10091c;color:#eee;margin:24px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px}img{width:100%}a{color:#bfa5ff}figure{margin:0}</style><h1>E5-C1 · параметры спутников</h1><p>Локальная production-сборка. Карточки источников, альтернативные решения, пробелы, desktop/mobile/200% текста. Не личная приёмка или проверка физических устройств.</p><main>${result.captures.map((c) => `<figure><a href="${c.file}"><img src="${c.file}" alt="${c.file}"></a><figcaption>${c.file}</figcaption></figure>`).join('')}</main></html>`);
  await browser.close();
}
