import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const output = fileURLToPath(new URL('.', import.meta.url));
const browser = await chromium.connectOverCDP('http://127.0.0.1:9338');
const context = await browser.newContext({ viewport: { width: 1100, height: 650 }, deviceScaleFactor: 1 });
try {
  const page = await context.newPage(),
    errors = [],
    results = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://127.0.0.1:5173/docs/reports/codex/stage-05-ktx-pilot/lab.html');
  await page.waitForFunction(() => window.pilotReady);
  for (const [body, tier] of [
    ['earth', 'medium'],
    ['europa', 'medium'],
    ['earth', 'high'],
  ]) {
    let reference;
    for (const mode of ['webp', 'etc1s', 'uastc']) {
      const result = await page.evaluate(async ({ body, tier, mode }) => window.pilot(body, tier, mode), {
        body,
        tier,
        mode,
      });
      const pixels = await page.evaluate(() => window.pilotPixels);
      assert.equal(result.liveTextures, 1);
      if (mode === 'webp') reference = pixels;
      else {
        let squared = 0,
          absolute = 0,
          max = 0;
        for (let i = 0; i < pixels.length; i++) {
          if (i % 4 === 3) continue;
          const d = Math.abs(pixels[i] - reference[i]);
          squared += d * d;
          absolute += d;
          max = Math.max(max, d);
        }
        const count = (pixels.length / 4) * 3;
        result.renderRgbPsnrDb = 10 * Math.log10(255 ** 2 / (squared / count));
        result.renderMeanAbsoluteError = absolute / count;
        result.renderMaxAbsoluteError = max;
        assert.ok(result.renderRgbPsnrDb > 25, 'Unexpected color/orientation mismatch');
        assert.ok(result.mipBytes > 0);
      }
      results.push(result);
      await page.locator('canvas').screenshot({ path: `${output}/${body}-${tier}-${mode}.png` });
    }
  }
  assert.deepEqual(errors, []);
  await writeFile(
    output + '/browser-results.json',
    JSON.stringify(
      {
        date: '2026-10-09',
        browser: browser.version(),
        localLab: true,
        projection: '1024x512 center crop, one source texel per pixel, sRGB, no tone mapping',
        errors,
        results,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(JSON.stringify({ errors, results }));
} finally {
  await context.close();
  await browser.close();
}
