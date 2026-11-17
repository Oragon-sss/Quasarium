import { test, expect } from '../e2e/fixtures';
import type { Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

async function capture(page: Page, name: string) {
  const directory = process.env.QUASARIUM_CAPTURE_DIR;
  if (!directory) return;
  mkdirSync(directory, { recursive: true });
  await page.screenshot({ path: join(directory, `${test.info().project.name}-${name}.png`) });
}

const belt = (page: Page) =>
  page.locator('canvas').evaluate(
    (canvas) =>
      JSON.parse((canvas as HTMLCanvasElement).dataset.belt ?? 'null') as {
        visible: boolean;
        count: number;
        geometry: string;
        time: number;
      } | null,
  );
const rings = (page: Page) =>
  page.locator('canvas').evaluate(
    (canvas) =>
      JSON.parse((canvas as HTMLCanvasElement).dataset.rings ?? '[]') as Array<{
        body: string;
        style: number;
        visible: boolean;
        bounds: number[];
        inspectionLight: boolean;
      }>,
  );
test.describe.configure({ timeout: 120000 });

test('main belt is persistent, bounded and switchable without replacing its geometry', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error' && /WebGL|shader|compile/i.test(e.text())) errors.push(e.text());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/atlas');
  await expect.poll(async () => (await belt(page))?.visible).toBe(true);
  const first = (await belt(page))!;
  await page.locator('.app-layers > summary').click();
  const width = await page.locator('canvas').evaluate((canvas) => canvas.clientWidth);
  expect(first.count).toBe(width < 768 ? 2500 : 6000);
  await capture(page, 'overview-belt-on');
  await page.getByRole('checkbox', { name: 'Пояс астероидов', exact: true }).uncheck();
  await expect.poll(async () => (await belt(page))?.visible).toBe(false);
  await capture(page, 'overview-belt-off');
  await page.getByRole('checkbox', { name: 'Пояс астероидов', exact: true }).check();
  await expect.poll(async () => (await belt(page))?.visible).toBe(true);
  expect((await belt(page))!.geometry).toBe(first.geometry);
  await page.getByRole('checkbox', { name: 'Кольца', exact: true }).uncheck();
  await expect.poll(async () => (await rings(page)).filter((ring) => ring.visible).length).toBe(0);
  await page.getByRole('checkbox', { name: 'Кольца', exact: true }).check();
  await expect.poll(async () => (await rings(page)).filter((ring) => ring.visible).length).toBe(4);
  expect((await belt(page))!.time).toBe(first.time);
  expect(errors).toEqual([]);
});

for (const [body, style] of [
  ['jupiter', 3],
  ['neptune', 4],
  ['saturn', 1],
  ['uranus', 2],
] as const) {
  test(`ring envelope and light remain usable for ${body}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (e) => {
      if (e.type() === 'error' && /WebGL|shader|compile/i.test(e.text())) errors.push(e.text());
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${body}/detail`);
    await expect.poll(async () => (await rings(page)).find((ring) => ring.body === body)?.style).toBe(style);
    const footer = await page.locator('.app-scene-footer').boundingBox();
    const canvas = await page.locator('canvas').boundingBox();
    await expect
      .poll(async () => {
        const bounds = (await rings(page)).find((ring) => ring.body === body)!.bounds;
        return (
          bounds[0]! >= -1 &&
          bounds[1]! >= -1 &&
          bounds[2]! <= canvas!.width + 1 &&
          bounds[3]! <= footer!.y - canvas!.y + 1
        );
      })
      .toBe(true);
    await capture(page, `${body}-study`);
    await page.getByRole('checkbox', { name: 'Учебный свет', exact: true }).uncheck();
    await expect
      .poll(async () => (await rings(page)).find((ring) => ring.body === body)?.inspectionLight)
      .toBe(false);
    await capture(page, `${body}-sunlight`);
    expect(errors).toEqual([]);
  });
}
