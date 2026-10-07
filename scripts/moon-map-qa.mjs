import { chromium, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const directory = 'docs/reports/codex/stage-04-moon';
mkdirSync(directory, { recursive: true });
const browser = await chromium.connectOverCDP('http://127.0.0.1:9335');
const measurements = [], cycles = [], errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
try {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    await page.goto('http://127.0.0.1:5173/earth/moon');
    await page.waitForFunction(minimum => {
      const maps = JSON.parse(document.querySelector('canvas')?.dataset.surfaces ?? '[]');
      return maps.length === 1 && maps[0].mapped && maps[0].width >= minimum && maps[0].mapOffset === 0.25;
    }, width === 390 ? 2048 : 4096);
    for (const rotation of [0, 180]) {
      await page.getByRole('slider', { name: 'Поворот карты' }).fill(String(rotation));
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${directory}/moon-${width}-${rotation}.png` });
      const data = await page.locator('canvas').evaluate(canvas => ({ surfaces: JSON.parse(canvas.dataset.surfaces), diagnostics: JSON.parse(canvas.dataset.diagnostics), renderer: canvas.dataset.renderer, overflow: document.documentElement.scrollWidth > innerWidth }));
      if (data.overflow || data.surfaces[0].rotation !== rotation / 360 || (width === 390 && data.surfaces[0].width > 2048)) throw new Error('Incorrect Moon state');
      measurements.push({ width, rotation, ...data });
    }
    if (width === 390) await page.getByRole('button', { name: 'Карточка', exact: true }).click();
    await expect(page.getByText(/не для научных измерений/)).toBeVisible();
    await page.screenshot({ path: `${directory}/credits-${width}.png` });
    if (width === 390) await page.getByRole('button', { name: 'Закрыть карточку', exact: true }).click();
  }
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto('http://127.0.0.1:5173/earth');
  for (let index = 0; index < 20; index++) {
    await page.getByRole('button', { name: 'Луна', exact: true }).click();
    await page.waitForURL('**/earth/moon');
    await page.getByRole('button', { name: 'Назад', exact: true }).click();
    await page.waitForURL('**/earth');
    if (index % 5 === 4) {
      await page.waitForTimeout(4500);
      cycles.push(await page.locator('canvas').evaluate(canvas => JSON.parse(canvas.dataset.diagnostics)));
    }
  }
  if (cycles.at(-1).textures > cycles[0].textures || cycles.at(-1).geometries > cycles[0].geometries) throw new Error('Resource growth');
  await expect(page.locator('canvas')).toBeVisible();
} finally { await page.close(); await browser.close(); }
writeFileSync(`${directory}/measurements.json`, JSON.stringify({ measurements, cycles, errors }, null, 2) + '\n');
if (errors.length) throw new Error(errors.join('\n'));
console.log(JSON.stringify({ views: measurements.map(x => ({ width: x.width, rotation: x.rotation, map: x.surfaces[0].width })), cycles, errors }, null, 2));
