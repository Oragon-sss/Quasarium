import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = 'docs/reports/codex/p1-02b-legacy-orbits';
mkdirSync(root, { recursive: true });
const hash = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const choices = [
  ['moon', 'Луна'],
  ['phobos', 'Фобос'],
  ['deimos', 'Деймос'],
  ['io', 'Ио'],
  ['europa', 'Европа'],
  ['ganymede', 'Ганимед'],
  ['callisto', 'Каллисто'],
  ['titan', 'Титан'],
  ['enceladus', 'Энцелад'],
  ['rhea', 'Рея'],
  ['dione', 'Диона'],
  ['iapetus', 'Япет'],
  ['miranda', 'Миранда'],
  ['ariel', 'Ариэль'],
  ['titania', 'Титания'],
  ['oberon', 'Оберон'],
  ['earth', 'Земля'],
  ['mars', 'Марс'],
  ['jupiter', 'Юпитер'],
  ['saturn', 'Сатурн'],
  ['uranus', 'Уран'],
  ['sun', 'Солнце'],
];
const result = {
  accepted: false,
  runnerSHA256: hash('scripts/p1-legacy-orbits-qa.mjs'),
  build: readdirSync('dist/assets')
    .filter((f) => /\.(js|css)$/.test(f))
    .map((file) => ({ file, sha256: hash('dist/assets/' + file) })),
  captures: [],
  errors: [],
  browser: '',
  limits:
    'Production software Chromium: representative family framing and all16 changed moons; no new late heap/VRAM/device or ephemeris qualification.',
};
const browser = await chromium.launch({ headless: true });
result.browser = browser.version();
try {
  for (const [kind, viewport] of [
    ['desktop', { width: 1600, height: 1000 }],
    ['mobile', { width: 393, height: 727 }],
  ]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', (e) => result.errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && /shader|webgl|compile/i.test(m.text())) result.errors.push(m.text());
    });
    await page.goto('http://127.0.0.1:4173/');
    await page.locator('canvas').waitFor();
    for (const [id, name] of choices) {
      const objects = page.getByRole('button', { name: 'Объекты', exact: true });
      if (await objects.isVisible()) await objects.click();
      await page.getByRole('searchbox', { name: 'Найти объект', exact: true }).fill(name);
      await page
        .getByRole('navigation', { name: 'Навигация по объектам' })
        .getByRole('button', { name: new RegExp('^' + name + '\\s') })
        .click();
      if (['earth', 'mars', 'jupiter', 'saturn', 'uranus'].includes(id)) {
        await page.waitForURL((url) => url.pathname === '/' + id + '/detail');
        await page
          .getByRole('button', {
            name: id === 'earth' ? 'Система Земля—Луна' : 'Система: ' + name,
            exact: true,
          })
          .click();
        await page.waitForURL((url) => url.pathname === '/' + id);
      } else await page.waitForURL((url) => url.pathname.endsWith('/' + id));
      await page.waitForTimeout(1400);
      if (result.errors.length) throw Error(result.errors.join('\n'));
      if (
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth > innerWidth ||
            !!window.__quasariumQA ||
            !!document.querySelector('canvas')?.dataset.diagnostics,
        )
      )
        throw Error('Overflow or DEV hook');
      const file = kind + '-' + id + '.png';
      await page.screenshot({ path: root + '/' + file });
      result.captures.push({ file, sha256: hash(root + '/' + file) });
    }
    await context.close();
  }
  result.accepted = true;
} catch (error) {
  result.failure = String(error);
  throw error;
} finally {
  writeFileSync(root + '/qa.json', JSON.stringify(result, null, 2) + '\n');
  writeFileSync(
    root + '/review.html',
    `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>P1-02B · орбиты</title><style>body{background:#10091c;color:#eee;font:16px system-ui;margin:24px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px}img{width:100%}a{color:#bfaaff}figure{margin:0}</style><h1>P1-02B · старые орбиты</h1><p>16 спутников, пять семейств и Солнце. Средние учебные орбиты; не текущая эфемерида и не окончательная приёмка.</p><main>${result.captures.map((c) => `<figure><a href="${c.file}"><img src="${c.file}" alt="${c.file}"></a><figcaption>${c.file}</figcaption></figure>`).join('')}</main></html>`,
  );
  await browser.close();
}
console.log(
  JSON.stringify({
    accepted: result.accepted,
    captures: result.captures.length,
    errors: result.errors.length,
  }),
);
