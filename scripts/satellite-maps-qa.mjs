import { chromium, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const directory = 'docs/reports/codex/stage-04-satellites';
mkdirSync(directory, { recursive: true });
const browser = await chromium.connectOverCDP('http://127.0.0.1:9336');
const measurements = [], cycles = [], errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
try {
  for (const body of [
    { id: 'europa', parent: 'jupiter', name: 'Европа', high: 4096, limitation: /83° ю. ш. нет данных/ },
    { id: 'titan', parent: 'saturn', name: 'Титан', high: 4040, limitation: /серая область — нет данных/ },
  ]) {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
      await page.goto(`http://127.0.0.1:5173/${body.parent}/${body.id}`);
      await page.waitForFunction(minimum => {
        const maps = JSON.parse(document.querySelector('canvas')?.dataset.surfaces ?? '[]');
        return maps.length === 1 && maps[0].mapped && maps[0].width === minimum && maps[0].mapOffset === 0.25;
      }, width === 390 ? 2048 : body.high);
      for (const rotation of [0, 180]) {
        await page.getByRole('slider', { name: 'Поворот карты' }).fill(String(rotation));
        await page.waitForTimeout(1000);
        await page.screenshot({ path: `${directory}/${body.id}-${width}-${rotation}.png` });
        const data = await page.locator('canvas').evaluate(canvas => ({ surfaces: JSON.parse(canvas.dataset.surfaces), diagnostics: JSON.parse(canvas.dataset.diagnostics), renderer: canvas.dataset.renderer, overflow: document.documentElement.scrollWidth > innerWidth }));
        if (data.overflow || data.surfaces[0].rotation !== rotation / 360) throw new Error('Incorrect satellite state');
        measurements.push({ body: body.id, width, rotation, ...data });
      }
      if (width === 390) await page.getByRole('button', { name: 'Карточка', exact: true }).click();
      await expect(page.getByText(body.limitation)).toBeVisible();
      await page.screenshot({ path: `${directory}/${body.id}-credits-${width}.png` });
      if (width === 390) await page.getByRole('button', { name: 'Закрыть карточку', exact: true }).click();
    }
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(`http://127.0.0.1:5173/${body.parent}`);
    const samples = [];
    for (let index = 0; index < 20; index++) {
      await page.getByRole('button', { name: body.name, exact: true }).click();
      await page.waitForURL(`**/${body.parent}/${body.id}`);
      await page.getByRole('button', { name: 'Назад', exact: true }).click();
      await page.waitForURL(`**/${body.parent}`);
      if (index % 5 === 4) {
        await page.waitForTimeout(4500);
        samples.push(await page.locator('canvas').evaluate(canvas => JSON.parse(canvas.dataset.diagnostics)));
      }
    }
    if (samples.at(-1).textures > samples[0].textures || samples.at(-1).geometries > samples[0].geometries) throw new Error('Resource growth');
    cycles.push({ body: body.id, count: 20, samples });
  }
} finally { await page.close(); await browser.close(); }
writeFileSync(`${directory}/measurements.json`, JSON.stringify({ measurements, cycles, errors }, null, 2) + '\n');
if (errors.length) throw new Error(errors.join('\n'));
console.log(JSON.stringify({ views: measurements.map(x => ({ body: x.body, width: x.width, rotation: x.rotation, map: x.surfaces[0].width })), cycles, errors }, null, 2));
