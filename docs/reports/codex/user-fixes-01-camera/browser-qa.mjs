import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const output = fileURLToPath(new URL('.', import.meta.url));
const browser = await chromium.connectOverCDP('http://127.0.0.1:9338');
const results = [];
try {
  for (const [name, viewport] of [
    ['desktop', { width: 1440, height: 960 }],
    ['narrow', { width: 390, height: 844 }],
  ]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    try {
      const page = await context.newPage(),
        errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      for (const body of ['earth', 'sun']) {
        await page.goto(`http://127.0.0.1:5174/${body === 'earth' ? 'earth/detail' : ''}`);
        if (body === 'sun') {
          const compact = page.getByRole('button', { name: 'Объекты', exact: true });
          if (await compact.isVisible()) await compact.click();
          await page.getByRole('button', { name: 'Солнце', exact: true }).click();
          await page.getByRole('status').filter({ hasText: 'Солнце · изучение' }).waitFor();
        }
        await page.waitForTimeout(1700);
        assert.equal(await page.getByRole('slider', { name: 'Поворот карты' }).count(), 0);
        const canvas = page.locator('canvas');
        const rect = await canvas.boundingBox();
        const footer = await page.locator('.app-scene-footer').boundingBox();
        const status = await page.getByRole('status').boundingBox();
        const x = rect.x + rect.width / 2,
          y = (status.y + status.height + footer.y) / 2;
        const before = await page.screenshot({ path: `${output}/${name}-${body}-before.png` });
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + Math.min(120, rect.width / 3), y - 45, { steps: 16 });
        await page.mouse.up();
        await page.waitForTimeout(1100);
        const after = await page.screenshot({ path: `${output}/${name}-${body}-orbit.png` });
        const hash = (buffer) => createHash('sha256').update(buffer).digest('hex');
        assert.notEqual(hash(before), hash(after), 'Orbit must change rendered pixels');
        const state = await canvas.evaluate((canvas) => ({
          webglAlive: !canvas.getContext('webgl2').isContextLost(),
          devBridgeAbsent: !('__quasariumQA' in window),
          diagnosticsAbsent: !canvas.dataset.camera && !canvas.dataset.bodies,
        }));
        assert.equal(state.webglAlive, true);
        assert.equal(state.devBridgeAbsent, true);
        assert.equal(state.diagnosticsAbsent, true);
        assert.equal(new URL(page.url()).pathname, body === 'earth' ? '/earth/detail' : '/');
        await page.getByRole('button', { name: 'Сбросить ракурс', exact: true }).click();
        const controls = await page
          .getByRole('button', { name: 'Сбросить ракурс', exact: true })
          .boundingBox();
        assert.ok(controls.y + controls.height <= viewport.height);
        results.push({
          profile: name,
          viewport,
          body,
          ...state,
          beforeSha256: hash(before),
          orbitSha256: hash(after),
          route: new URL(page.url()).pathname,
          resetButtonFullyVisible: true,
          legacyMapSliderAbsent: true,
        });
      }
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }
  await writeFile(
    `${output}/browser-results.json`,
    JSON.stringify(
      {
        date: '2026-10-09',
        browserVersion: browser.version(),
        source: 'local production preview :5174',
        physicalMobile: false,
        results,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
