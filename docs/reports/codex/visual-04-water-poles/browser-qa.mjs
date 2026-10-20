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
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    async function capture(name) {
      const canvas = page.locator('canvas');
      assert(await canvas.evaluate(c => { const gl = c.getContext('webgl2'); return !!gl && !gl.isContextLost(); }));
      assert.equal(await page.evaluate(() => !!window.__quasariumQA), false);
      assert.equal(await canvas.getAttribute('data-surfaces'), null);
      assert.equal(await page.getByLabel('Стиль поверхности', { exact: true }).count(), 0);
      const footer = await page.locator('.app-scene-footer').boundingBox();
      assert(footer && footer.y >= 0 && footer.y + footer.height <= viewport.height);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: directory + `${profile}-${name}.png`, fullPage: true });
      results.push({ profile, viewport, name, errors: [...errors], webgl: true, controls: true, production: true });
    }
    await page.goto('http://127.0.0.1:5174/earth/detail'); await page.waitForTimeout(2500);
    await capture('earth-light-on');
    await page.getByLabel('Учебный свет', { exact: true }).uncheck(); await page.waitForTimeout(250);
    await capture('earth-light-off');
    await page.getByLabel('Учебный свет', { exact: true }).check();
    let box = await page.locator('canvas').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * .4); await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 200, box.y + box.height * .4, { steps: 20 }); await page.mouse.up();
    await page.waitForTimeout(500); await capture('earth-rotated');
    // Close Eurasia and polar inspection, matching the owner's new feedback.
    await page.goto('http://127.0.0.1:5174/earth/detail'); await page.waitForTimeout(2500);
    box = await page.locator('canvas').boundingBox();
    const drag = async (dx,dy) => {
      await page.mouse.move(box.x+box.width*.5,box.y+box.height*.35); await page.mouse.down();
      await page.mouse.move(box.x+box.width*.5+dx,box.y+box.height*.35+dy,{steps:20}); await page.mouse.up();
      await page.waitForTimeout(500);
    };
    await drag(-100,55); await capture('earth-eurasia');
    await page.mouse.move(box.x+box.width*.5,box.y+box.height*.4);
    await page.mouse.wheel(0,-250); await page.waitForTimeout(600); await capture('earth-eurasia-close');
    await drag(0,160); await capture('earth-north-pole');
    await page.goto('http://127.0.0.1:5174/sun'); await page.waitForTimeout(2500); await capture('sun');
    box = await page.locator('canvas').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * .4); await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 120, box.y + box.height * .4 + 35, { steps: 20 }); await page.mouse.up();
    await page.waitForTimeout(500); await capture('sun-rotated');
    assert.deepEqual(errors, []); await context.close();
  }
} finally { await browser.close(); await writeFile(directory + 'browser-results.json', JSON.stringify(results, null, 2) + '\n'); }
console.log(JSON.stringify(results));
