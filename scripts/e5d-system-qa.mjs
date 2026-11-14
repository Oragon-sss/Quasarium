import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = 'docs/reports/codex/e5d-system-audit';
const hash = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const result = {
  runnerSHA256: hash('scripts/e5d-system-qa.mjs'),
  build: readdirSync('dist/assets')
    .filter((f) => /\.(js|css)$/.test(f))
    .map((file) => ({ file, sha256: hash('dist/assets/' + file) })),
  browser: '',
  captures: [],
  errors: [],
  accepted: false,
  limits:
    'Representative production UI copy/navigation checks in software Chromium; no new performance/device/visual acceptance qualification.',
};
const browser = await chromium.launch({
  headless: true,
  ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
});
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
    await page.goto('http://127.0.0.1:4173/saturn');
    await page.locator('canvas').waitFor();
    const objects = page.getByRole('button', { name: 'Объекты', exact: true });
    if (await objects.isVisible()) await objects.click();
    const hint = page.locator('#catalog-search-hint');
    await hint.waitFor();
    if (!/465 спутников \(срез 2026-10-28\), 7 выбранных/.test(await hint.innerText()))
      throw Error('Census disclosure missing');
    await hint.scrollIntoViewIfNeeded();
    const file = kind + '-search.png';
    await page.screenshot({ path: root + '/' + file });
    result.captures.push({ file, sha256: hash(root + '/' + file) });
    await page.getByRole('searchbox', { name: 'Найти объект', exact: true }).fill('S/2009 S1');
    await page
      .getByRole('navigation', { name: 'Навигация по объектам' })
      .getByRole('button', { name: /^S\/2009 S1\s/ })
      .click();
    await page.waitForURL('**/saturn/saturn-s-2009-s1');
    const card = page.getByRole('button', { name: 'Карточка', exact: true });
    if (await card.isVisible()) await card.click();
    await page.getByText(/^Условное размещение:/).waitFor();
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
      throw Error('Horizontal overflow');
    if (
      await page.evaluate(
        () => !!window.__quasariumQA || !!document.querySelector('canvas')?.dataset.diagnostics,
      )
    )
      throw Error('DEV hook leaked');
    const selected = kind + '-schematic.png';
    await page.screenshot({ path: root + '/' + selected });
    result.captures.push({ file: selected, sha256: hash(root + '/' + selected) });
    await context.close();
  }
  if (result.errors.length) throw Error(result.errors.join('\n'));
  result.accepted = true;
} catch (error) {
  result.failure = String(error);
  throw error;
} finally {
  writeFileSync(root + '/qa.json', JSON.stringify(result, null, 2) + '\n');
  await browser.close();
}
console.log(JSON.stringify({ captures: result.captures.length, errors: result.errors.length }));
