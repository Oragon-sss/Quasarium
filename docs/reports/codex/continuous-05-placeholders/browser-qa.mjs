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
    page.on('request', r => { if (/\/surfaces\//.test(r.url()) && !/\/(earth|moon)(-|\.)/.test(r.url())) requests.push(r.url()); });
    for (const route of ['/', '/mercury/detail', '/venus/detail', '/mars', '/jupiter', '/saturn', '/uranus', '/neptune', '/saturn/titan', '/earth/detail', '/sun']) {
      await page.goto('http://127.0.0.1:5174' + route); await page.waitForTimeout(2500);
      const canvas = page.locator('canvas');
      assert(await canvas.evaluate(c => { const gl = c.getContext('webgl2'); return !!gl && !gl.isContextLost(); }));
      assert.equal(await page.evaluate(() => !!window.__quasariumQA), false);
      assert.equal(await canvas.getAttribute('data-surfaces'), null);
      const footer = await page.locator('.app-scene-footer').boundingBox();
      assert(footer && footer.y >= 0 && footer.y + footer.height <= viewport.height);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      const name = route === '/' ? 'overview' : route.slice(1).replaceAll('/', '-');
      await page.screenshot({ path: directory + `${profile}-${name}.png`, fullPage: true });
      results.push({ profile, viewport, route, errors: [...errors], webgl: true, production: true });
    }
    assert.deepEqual(errors, []); assert.deepEqual(requests, []);
    await context.close();
  }
} finally { await browser.close(); await writeFile(directory + 'browser-results.json', JSON.stringify(results, null, 2) + '\n'); }
console.log(JSON.stringify(results));
