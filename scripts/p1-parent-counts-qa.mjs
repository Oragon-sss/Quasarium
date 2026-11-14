import { chromium, expect } from '@playwright/test';
import { readFileSync as r, writeFileSync as w, readdirSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = 'docs/reports/codex/p1-02b-counts';
mkdirSync(root, { recursive: true });
const hash = (p) => createHash('sha256').update(r(p)).digest('hex');
const q = {
  accepted: false,
  browser: '',
  runnerSHA256: hash('scripts/p1-parent-counts-qa.mjs'),
  build: readdirSync('dist/assets')
    .filter((f) => /\.(js|css)$/.test(f))
    .map((file) => ({ file, sha256: hash('dist/assets/' + file) })),
  families: [],
  captures: [],
  errors: [],
  limits:
    'Production scientific counts/source links and dated catalogue UI; no new renderer/performance/device qualification.',
};
const browser = await chromium.launch({ headless: true });
q.browser = browser.version();
try {
  for (const [kind, viewport] of [
    ['desktop', { width: 1600, height: 1000 }],
    ['mobile', { width: 393, height: 727 }],
  ]) {
    const c = await browser.newContext({ viewport, reducedMotion: 'reduce' }),
      p = await c.newPage();
    p.on('pageerror', (e) => q.errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' && /shader|webgl|compile/i.test(m.text())) q.errors.push(m.text());
    });
    await p.goto('http://127.0.0.1:4173/earth/detail');
    await p.locator('canvas').waitFor();
    const card = p.getByRole('button', { name: 'Карточка', exact: true });
    if (await card.isVisible()) await card.click();
    await p.locator('a[href="https://science.nasa.gov/moon/facts/"]').waitFor();
    await p.locator('a[href="https://science.nasa.gov/moon/facts/"]').scrollIntoViewIfNeeded();
    const capture = async (file) => {
      if (
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth > innerWidth ||
            !!window.__quasariumQA ||
            !!document.querySelector('canvas')?.dataset.diagnostics,
        )
      )
        throw Error('Overflow/DEV hook');
      await p.screenshot({ path: root + '/' + file });
      q.captures.push({ file, sha256: hash(root + '/' + file) });
    };
    await capture(kind + '-earth-source.png');
    const closeCard = p.getByRole('button', { name: 'Закрыть карточку', exact: true });
    if (await closeCard.isVisible()) await closeCard.click();
    const objects = p.getByRole('button', { name: 'Объекты', exact: true });
    if (await objects.isVisible()) await objects.click();
    await p.getByRole('button', { name: 'Каталог спутников · 465', exact: true }).click();
    const dialog = p.getByRole('dialog', { name: 'Спутники Солнечной системы' });
    await dialog.waitFor();
    for (const [id, n] of Object.entries({
      earth: 1,
      mars: 2,
      jupiter: 115,
      saturn: 293,
      uranus: 29,
      neptune: 16,
    })) {
      await dialog.getByRole('combobox', { name: 'Семейство', exact: true }).selectOption(id);
      await expect(dialog.getByRole('status')).toHaveText(new RegExp('^Найдено: ' + n + '\\.'));
      const status = await dialog.getByRole('status').innerText();
      if (!status.startsWith('Найдено: ' + n + '.')) throw Error('Family count ' + id + ': ' + status);
      q.families.push({ viewport: kind, id, count: n, status });
      if (id === 'jupiter') await capture(kind + '-jupiter-catalogue.png');
    }
    await c.close();
  }
  if (q.errors.length) throw Error(q.errors.join('\n'));
  q.accepted = true;
} catch (e) {
  q.failure = String(e);
  throw e;
} finally {
  w(root + '/qa.json', JSON.stringify(q, null, 2) + '\n');
  await browser.close();
}
console.log(
  JSON.stringify({
    accepted: q.accepted,
    families: q.families.length,
    captures: q.captures.length,
    errors: q.errors.length,
  }),
);
