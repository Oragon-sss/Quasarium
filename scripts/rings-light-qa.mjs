import { chromium, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const directory = 'docs/reports/codex/stage-04-rings';
mkdirSync(directory, { recursive: true });
const browser = await chromium.connectOverCDP('http://127.0.0.1:9337');
const measurements = [], cycles = [], errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' });
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
try {
  for (const body of ['saturn', 'uranus']) {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
      await page.goto(`http://127.0.0.1:5173/${body}/detail`);
      await page.waitForFunction(id => JSON.parse(document.querySelector('canvas')?.dataset.rings ?? '[]')[0]?.body === id, body);
      for (const inspectionLight of [true, false]) {
        await page.getByRole('checkbox', { name: 'Учебный свет' }).setChecked(inspectionLight);
        await page.waitForFunction(value => JSON.parse(document.querySelector('canvas')?.dataset.rings ?? '[]')[0]?.inspectionLight === value, inspectionLight);
        await page.screenshot({ path: `${directory}/${body}-${width}-${inspectionLight ? 'study' : 'directional'}.png` });
        const data = await page.locator('canvas').evaluate(canvas => ({ rings: JSON.parse(canvas.dataset.rings), surfaces: JSON.parse(canvas.dataset.surfaces), diagnostics: JSON.parse(canvas.dataset.diagnostics), renderer: canvas.dataset.renderer, overflow: document.documentElement.scrollWidth > innerWidth }));
        if (data.overflow || data.rings.length !== 1 || data.surfaces[0].inspectionLight !== inspectionLight) throw new Error('Incorrect lighting state');
        measurements.push({ body, width, inspectionLight, ...data });
      }
      if (width === 390) await page.getByRole('button', { name: 'Карточка', exact: true }).click();
      await expect(page.getByText(/Кольца: художественный профиль, не измеренная карта/)).toBeVisible();
      await page.screenshot({ path: `${directory}/${body}-credits-${width}.png` });
    }
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(`http://127.0.0.1:5173/${body}`);
    const samples = [];
    for (let index = 0; index < 20; index++) {
      await page.getByRole('button', { name: 'Рассмотреть планету', exact: true }).click();
      await page.waitForURL(`**/${body}/detail`);
      await page.getByRole('button', { name: 'Назад', exact: true }).click();
      await page.waitForURL(`**/${body}`);
      if (index % 5 === 4) {
        await page.waitForTimeout(4500);
        samples.push(await page.locator('canvas').evaluate(canvas => JSON.parse(canvas.dataset.diagnostics)));
      }
    }
    if (samples.at(-1).textures > samples[0].textures || samples.at(-1).geometries > samples[0].geometries) throw new Error('Resource growth');
    cycles.push({ body, count: 20, samples });
  }
} finally { await page.close(); await browser.close(); }
writeFileSync(`${directory}/measurements.json`, JSON.stringify({ measurements, cycles, errors }, null, 2) + '\n');
if (errors.length) throw new Error(errors.join('\n'));
console.log(JSON.stringify({ views: measurements.length, cycles, errors }, null, 2));
