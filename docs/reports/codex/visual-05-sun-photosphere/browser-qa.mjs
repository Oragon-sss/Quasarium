import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const directory = fileURLToPath(new URL('.', import.meta.url));
const browser = await chromium.connectOverCDP('http://127.0.0.1:9345');
const results = [];
try {
  for (const [profile, viewport] of [['desktop', { width: 1440, height: 960 }], ['narrow', { width: 390, height: 844 }]]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage(), errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('request', r => { if (/\/surfaces\/sun-/.test(r.url())) requests.push(r.url()); });
    async function capture(name) {
      const canvas = page.locator('canvas');
      assert(await canvas.evaluate(c => { const gl = c.getContext('webgl2'); return !!gl && !gl.isContextLost(); }));
      assert.equal(await page.evaluate(() => !!window.__quasariumQA), false);
      assert.equal(await canvas.getAttribute('data-surfaces'), null);
      const footer = await page.locator('.app-scene-footer').boundingBox();
      assert(footer && footer.y >= 0 && footer.y + footer.height <= viewport.height);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: directory + `${profile}-${name}.png`, fullPage: true });
      results.push({ profile, viewport, name, errors: [...errors], webgl: true, production: true });
    }
    await page.goto('http://127.0.0.1:5174/sun'); await page.waitForTimeout(2500);
    await capture('sun');
    const box = await page.locator('canvas').boundingBox();
    await page.mouse.move(box.x + box.width * .5, box.y + box.height * .4); await page.mouse.down();
    await page.mouse.move(box.x + box.width * .5 + 180, box.y + box.height * .4 + 80, { steps: 20 }); await page.mouse.up();
    await page.waitForTimeout(500); await capture('sun-rotated');
    await page.mouse.move(box.x + box.width * .5, box.y + box.height * .4);
    await page.mouse.wheel(0,-350); await page.waitForTimeout(1000); await capture('sun-close');
    await page.goto('http://127.0.0.1:5174/sun'); await page.waitForTimeout(2000);
    const card = page.getByRole('button', { name: 'Карточка', exact: true });
    if (await card.isVisible()) await card.click();
    await page.getByText('Прежняя УФ-карта · архив', { exact: true }).click();
    await capture('sources');
    await page.goto('http://127.0.0.1:5174/'); await page.waitForTimeout(2000); await capture('overview');
    await page.goto('http://127.0.0.1:5174/earth/detail'); await page.waitForTimeout(2500); await capture('earth');
    assert.deepEqual(errors, []); assert.deepEqual(requests, []);
    await context.close();
  }
} finally { await browser.close(); await writeFile(directory + 'browser-results.json', JSON.stringify(results, null, 2) + '\n'); }
console.log(JSON.stringify(results));
