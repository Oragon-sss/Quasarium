import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const output = fileURLToPath(new URL('.', import.meta.url));
const browser = await chromium.connectOverCDP('http://127.0.0.1:9340');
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
      for (const [name, route] of [
        ['overview', '/'],
        ['earth', '/earth/detail'],
        ['system', '/earth'],
        ['moon', '/earth/moon'],
        ['sun', '/sun'],
      ]) {
        await page.goto(`http://127.0.0.1:5174${route}`);
        await page.locator('canvas').waitFor();
        await page.waitForTimeout(1800);
        assert.equal(await page.getByRole('slider', { name: 'Поворот карты' }).count(), 0);
        assert.deepEqual(await page.locator('.app-object').allTextContents(), ['Солнце', 'Земля', 'Луна']);
        const canvas = page.locator('canvas');
        const alive = await canvas.evaluate((c) => {
          const gl = c.getContext('webgl2') ?? c.getContext('webgl');
          return !!gl && !gl.isContextLost();
        });
        assert.equal(alive, true);
        assert.equal(await page.evaluate(() => !!window.__quasariumQA), false);
        assert.equal(await canvas.getAttribute('data-bodies'), null);
        assert.equal(await canvas.getAttribute('data-camera'), null);
        const reset = await page.getByRole('button', { name: 'Сбросить ракурс', exact: true }).boundingBox();
        const footer = await page.locator('.app-scene-footer').boundingBox();
        assert(
          reset &&
            reset.x >= 0 &&
            reset.y >= 0 &&
            reset.x + reset.width <= viewport.width &&
            reset.y + reset.height <= viewport.height,
        );
        assert(footer && footer.y >= 0 && footer.y + footer.height <= viewport.height);
        const png = await page.screenshot({ path: `${output}${profile}-${name}.png`, fullPage: true });
        results.push({
          profile,
          viewport,
          route: webRoute(page),
          name,
          webglAlive: alive,
          errors: [...errors],
          devBridgeAbsent: true,
          diagnosticsAbsent: true,
          threeControlsOnly: true,
          legacySliderAbsent: true,
          resetFullyVisible: true,
          footerFullyVisible: true,
          screenshotSha256: createHash('sha256').update(png).digest('hex'),
        });
        assert.deepEqual(errors, []);
        assert.equal(
          await page
            .getByRole('list', { name: 'Спутники Земли', includeHidden: true })
            .getByRole('button', { name: 'Луна', exact: true, includeHidden: true })
            .count(),
          1,
        );
        if (name === 'earth' || name === 'moon')
          assert.equal(
            await page.getByRole('button', { name: 'Система Земля—Луна', exact: true }).count(),
            1,
          );
        if (name === 'system')
          assert.equal(await page.getByRole('button', { name: 'Рассмотреть Землю', exact: true }).count(), 1);
        const labelResult = await page.evaluate(() => {
          const visible = [...document.querySelectorAll('[data-body-label]')].filter(
            (e) => getComputedStyle(e).visibility === 'visible',
          );
          const rects = visible.map((e) => e.getBoundingClientRect());
          const status = document.querySelector('[role=status]').getBoundingClientRect();
          const footer = document.querySelector('.app-scene-footer').getBoundingClientRect();
          const overlaps = (a, b) =>
            a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
          return {
            ids: visible.map((e) => e.dataset.bodyLabel),
            safe: rects.every((r) => !overlaps(r, status) && !overlaps(r, footer)),
            separated: rects.every((r, i) => rects.every((b, j) => i === j || !overlaps(r, b))),
          };
        });
        assert.equal(labelResult.safe, true);
        assert.equal(labelResult.separated, true);
        if (name === 'overview') assert.equal(labelResult.ids.length, 3);
        results[results.length - 1].labels = labelResult;
      }
      if (profile === 'narrow') {
        await page.goto('http://127.0.0.1:5174/earth/moon');
        await page.waitForTimeout(1800);
        await page.getByRole('button', { name: 'Объекты', exact: true }).click();
        const moon = page
          .getByRole('list', { name: 'Спутники Земли' })
          .getByRole('button', { name: 'Луна', exact: true });
        assert.equal(await moon.isVisible(), true);
        assert.equal(await moon.getAttribute('aria-current'), 'true');
        await page.screenshot({ path: output + 'narrow-menu.png', fullPage: true });
        await moon.click();
        assert.equal(
          await page.getByRole('button', { name: 'Объекты', exact: true }).getAttribute('aria-expanded'),
          'false',
        );
      }
    } finally {
      await context.close();
    }
  }
  await writeFile(`${output}browser-results.json`, JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
function webRoute(page) {
  return new URL(page.url()).pathname;
}
