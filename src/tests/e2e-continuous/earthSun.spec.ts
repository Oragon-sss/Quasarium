import { test, expect } from '../e2e/fixtures';
import type { Page } from '@playwright/test';

type Surface = {
  id: string;
  mapped: boolean;
  waterMapped: boolean;
  width: number;
  materialUuid: string;
  model: string;
  modelTime: number;
};
async function surface(page: Page, id: string) {
  return (JSON.parse((await page.locator('canvas').getAttribute('data-surfaces')) ?? '[]') as Surface[]).find(
    (s) => s.id === id,
  );
}

test('ocean-only fallback remains blue with educational lighting, not a black disc', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Isolate the water material: a white cloud is not a failed blue ocean pixel.
  await page.route('**/assets/surfaces/earth-clouds-*.webp', (route) =>
    route.fulfill({ status: 404, body: 'missing cloud layer' }),
  );
  await page.goto('/earth/detail');
  await expect.poll(async () => (await surface(page, 'earth'))?.mapped).toBe(true);
  await expect.poll(async () => (await surface(page, 'earth'))?.waterMapped).toBe(true);
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const s = window.__quasariumQA.useEngineStore.getState();
          return s.autoFrame || s.isTransitioning;
        }),
      { timeout: 15000 },
    )
    .toBe(false);
  const beforeCamera = await page.locator('canvas').getAttribute('data-camera');
  await page.evaluate(() => window.__quasariumQA.engine.rotateCamera(2.4, 0));
  await expect
    .poll(() => page.locator('canvas').getAttribute('data-camera'), { timeout: 15000 })
    .not.toBe(beforeCamera);
  let clip: { x: number; y: number; width: number; height: number } | undefined;
  // Do not clip a stale off-screen diagnostic during a slow CI first frame.
  // Poll actual rendered projection, not a fixed wall-clock delay or clamped coords.
  await expect
    .poll(
      async () => {
        const list = JSON.parse((await page.locator('canvas').getAttribute('data-bodies')) ?? '[]') as Array<{
          id: string;
          x: number;
          y: number;
        }>;
        const earth = list.find((b) => b.id === 'earth'),
          bounds = await page.locator('canvas').boundingBox(),
          view = page.viewportSize();
        if (!earth || !bounds || !view) return false;
        const next = { x: bounds.x + earth.x - 25, y: bounds.y + earth.y - 25, width: 50, height: 50 };
        if (
          !Number.isFinite(next.x + next.y) ||
          next.x < 0 ||
          next.y < 0 ||
          next.x + 50 > view.width ||
          next.y + 50 > view.height
        )
          return false;
        clip = next;
        return true;
      },
      { timeout: 15000 },
    )
    .toBe(true);
  const pixels = await page.screenshot({ clip: clip! });
  const blue = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + base64;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let count = 0;
    const mean = [0, 0, 0];
    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) mean[c]! += data[i + c]! / (data.length / 4);
      if (data[i + 2]! >= 40 && data[i + 2]! > data[i + 1]! * 1.3 && data[i + 1]! > data[i]! * 1.5) count++;
    }
    return { fraction: count / (data.length / 4), mean };
  }, pixels.toString('base64'));
  expect(blue.fraction, JSON.stringify(blue)).toBeGreaterThan(0.5);
  await expect(page.getByLabel('Учебный свет', { exact: true })).toBeChecked();
  await expect(page.getByLabel('Стиль поверхности', { exact: true })).toHaveCount(0);
  expect((await surface(page, 'earth-clouds'))?.mapped).toBe(false);
});

test('clouds are a separate leased layer and educational light preserves the permanent Earth', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/earth/detail');
  await expect.poll(async () => (await surface(page, 'earth-clouds'))?.mapped).toBe(true);
  const ground = (await surface(page, 'earth'))!,
    clouds = (await surface(page, 'earth-clouds'))!;
  const before = await page.locator('canvas').screenshot();
  await page.getByLabel('Учебный свет', { exact: true }).uncheck();
  await page.waitForTimeout(1100);
  expect((await surface(page, 'earth'))?.materialUuid).toBe(ground.materialUuid);
  expect((await surface(page, 'earth-clouds'))?.materialUuid).toBe(clouds.materialUuid);
  expect(await page.locator('canvas').screenshot()).not.toEqual(before);
  await page.getByLabel('Учебный свет', { exact: true }).check();
  await page.waitForTimeout(1100);
  await page.evaluate(() => window.__quasariumQA.engine.rotateCamera(0.6, 0));
  await page.waitForTimeout(1100);
  expect((await surface(page, 'earth-clouds'))?.materialUuid).toBe(clouds.materialUuid);
  expect(clouds.width).toBeLessThanOrEqual(2048);
  await expect.poll(async () => (await surface(page, 'earth'))?.waterMapped).toBe(true);
  const coverage = await page.evaluate(async () => {
    const image = new Image();
    image.src = '/assets/surfaces/earth-water-medium.webp';
    await image.decode();
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const ctx = c.getContext('2d')!;
    return [
      [51, 42],
      [52, 26],
      [19, 57],
      [18, 35],
      [20, 10],
      [100, 60],
    ].map(([lon, lat]) => {
      ctx.drawImage(
        image,
        Math.floor(((lon! + 180) / 360) * image.width),
        Math.floor(((90 - lat!) / 180) * image.height),
        1,
        1,
        0,
        0,
        1,
        1,
      );
      return ctx.getImageData(0, 0, 1, 1).data[0]! > 127;
    });
  });
  expect(coverage).toEqual([true, true, true, true, false, false]);
});

test('the Sun renders the disclosed photosphere and retains the historical UV source', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sun');
  // The lazy scene chunk and the solar shaders compile on first open; under a
  // loaded parallel run that can take longer than the default 5 s.
  await expect
    .poll(async () => (await surface(page, 'sun'))?.model, { timeout: 15000 })
    .toBe('photosphere-v2');
  const before = (await surface(page, 'sun'))!;
  expect(before.mapped).toBe(false);
  expect(before.width).toBe(0);
  await page.getByRole('button', { name: 'Сбросить ракурс', exact: true }).click();
  expect((await surface(page, 'sun'))?.materialUuid).toBe(before.materialUuid);
  const card = page.getByRole('button', { name: 'Карточка', exact: true });
  if (await card.isVisible()) await card.click();
  // Disclosures live in the folded «Как это нарисовано» block since P1-03.
  await page.getByText('Как это нарисовано', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'Грануляция и пятна · NSO / Inouye' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Карточка объекта' })).toContainText('не фотография');
  await page.getByText('Прежняя УФ-карта · архив', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'STEREO / SDO · УФ 304 Å' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Карточка объекта' })).toContainText(
    'не видимая фотосфера',
  );
  expect((await surface(page, 'sun'))?.modelTime).toBe(before.modelTime);
});

test('the photosphere needs no solar bitmap and keeps navigation when old tiers are unavailable', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const requests: string[] = [];
  page.on('request', (request) => {
    if (/\/surfaces\/sun-/.test(request.url())) requests.push(request.url());
  });
  await page.route('**/assets/surfaces/sun-*.webp', (route) =>
    route.fulfill({ status: 404, body: 'missing test map' }),
  );
  await page.goto('/sun');
  // The lazy scene chunk and the solar shaders compile on first open; under a
  // loaded parallel run that can take longer than the default 5 s.
  await expect
    .poll(async () => (await surface(page, 'sun'))?.model, { timeout: 15000 })
    .toBe('photosphere-v2');
  await expect.poll(async () => (await surface(page, 'sun'))?.mapped).toBe(false);
  expect(
    await page.locator('canvas').evaluate((c) => {
      const gl = (c as HTMLCanvasElement).getContext('webgl2');
      return !!gl && !gl.isContextLost();
    }),
  ).toBe(true);
  await page.getByRole('button', { name: 'Ко всей системе', exact: true }).click();
  await expect(page).toHaveURL(/\/atlas$/);
  expect(errors).toEqual([]);
  expect(requests).toEqual([]);
});

test('solar granulation has visible contrast and animation retains the material', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/sun');
  // The lazy scene chunk and the solar shaders compile on first open; under a
  // loaded parallel run that can take longer than the default 5 s.
  await expect
    .poll(async () => (await surface(page, 'sun'))?.model, { timeout: 15000 })
    .toBe('photosphere-v2');
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const s = window.__quasariumQA.useEngineStore.getState();
          return s.autoFrame || s.isTransitioning;
        }),
      { timeout: 15000 },
    )
    .toBe(false);
  const before = (await surface(page, 'sun'))!;
  await expect
    .poll(async () => (await surface(page, 'sun'))?.modelTime, { timeout: 15000 })
    .toBeGreaterThan(before.modelTime);
  const bodies = JSON.parse((await page.locator('canvas').getAttribute('data-bodies'))!) as Array<{
    id: string;
    x: number;
    y: number;
  }>;
  const sun = bodies.find((b) => b.id === 'sun')!,
    box = (await page.locator('canvas').boundingBox())!;
  const pixels = await page.screenshot({
    clip: { x: box.x + sun.x - 40, y: box.y + sun.y - 40, width: 80, height: 80 },
  });
  const stats = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + base64;
    await image.decode();
    const c = document.createElement('canvas');
    c.width = c.height = 80;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const data = ctx.getImageData(0, 0, 80, 80).data;
    let warm = 0;
    const red: number[] = [];
    for (let i = 0; i < data.length; i += 4) {
      red.push(data[i]!);
      if (data[i]! > data[i + 1]! && data[i + 1]! > data[i + 2]! && data[i]! > 100) warm++;
    }
    const mean = red.reduce((sum, n) => sum + n, 0) / red.length;
    return {
      warm: warm / red.length,
      deviation: Math.sqrt(red.reduce((sum, n) => sum + (n - mean) ** 2, 0) / red.length),
    };
  }, pixels.toString('base64'));
  expect(stats.warm, JSON.stringify(stats)).toBeGreaterThan(0.85);
  expect(stats.deviation, JSON.stringify(stats)).toBeGreaterThan(2.5);
  expect((await surface(page, 'sun'))?.materialUuid).toBe(before.materialUuid);
});
