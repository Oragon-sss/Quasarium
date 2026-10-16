import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const output = fileURLToPath(new URL('.', import.meta.url));
const browser = await chromium.connectOverCDP('http://127.0.0.1:9342');
const results = [];
try {
  for (const [profile, viewport] of [
    ['desktop', { width: 1440, height: 960 }],
    ['narrow', { width: 390, height: 844 }],
  ]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    try {
      const page = await context.newPage(),
        errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      for (const [body, route] of [
        ['earth', '/earth/detail'],
        ['moon', '/earth/moon'],
      ]) {
        await page.goto('http://127.0.0.1:5174' + route);
        await page.locator('canvas').waitFor();
        await page.waitForTimeout(2000);
        for (const style of ['illustrated', 'map']) {
          await page.getByLabel('Стиль поверхности', { exact: true }).selectOption(style);
          await page.waitForTimeout(600);
          const canvas = page.locator('canvas');
          assert.equal(
            await canvas.evaluate((c) => {
              const gl = c.getContext('webgl2');
              return !!gl && !gl.isContextLost();
            }),
            true,
          );
          assert.equal(await page.evaluate(() => !!window.__quasariumQA), false);
          assert.equal(await canvas.getAttribute('data-surfaces'), null);
          const footer = await page.locator('.app-scene-footer').boundingBox();
          assert(footer && footer.y >= 0 && footer.y + footer.height <= viewport.height);
          const selector = await page.getByLabel('Стиль поверхности', { exact: true }).boundingBox();
          assert(selector && selector.x >= 0 && selector.x + selector.width <= viewport.width);
          const png = await page.screenshot({
            path: output + `${profile}-${body}-${style}.png`,
            fullPage: true,
          });
          assert.deepEqual(errors, []);
          results.push({
            profile,
            viewport,
            route,
            style,
            errors: [...errors],
            webglAlive: true,
            controlsVisible: true,
            devBridgeAbsent: true,
            screenshotSha256: createHash('sha256').update(png).digest('hex'),
          });
        }
      }
    } finally {
      await context.close();
    }
  }
  await writeFile(output + 'browser-results.json', JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
