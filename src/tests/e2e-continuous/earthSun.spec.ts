import { test, expect } from '../e2e/fixtures';
import type { Page } from '@playwright/test';

type Surface = { id: string; mapped: boolean; width: number; materialUuid: string };
async function surface(page: Page, id: string) {
  return (JSON.parse((await page.locator('canvas').getAttribute('data-surfaces')) ?? '[]') as Surface[]).find(
    (s) => s.id === id,
  );
}

test('ocean-only fallback remains blue with educational lighting, not a black disc', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Isolate the water material: a white cloud is not a failed blue ocean pixel.
  await page.route('**/assets/surfaces/earth-clouds-*.webp', (route) =>
    route.fulfill({ status: 404, body: 'missing cloud layer' }),
  );
  await page.goto('/earth/detail');
  await expect.poll(async () => (await surface(page, 'earth'))?.mapped).toBe(true);
  await page.evaluate(() => window.__quasariumQA.engine.rotateCamera(2.4, 0));
  await page.waitForTimeout(1200);
  const bodies = JSON.parse((await page.locator('canvas').getAttribute('data-bodies'))!) as Array<{
    id: string;
    x: number;
    y: number;
  }>;
  const earth = bodies.find((b) => b.id === 'earth')!;
  const bounds = (await page.locator('canvas').boundingBox())!;
  const pixels = await page.screenshot({
    clip: { x: bounds.x + earth.x - 25, y: bounds.y + earth.y - 25, width: 50, height: 50 },
  });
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
});

test('the Sun loads a sourced spherical texture and declares the UV wavelength', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sun');
  await expect.poll(async () => (await surface(page, 'sun'))?.mapped).toBe(true);
  const before = (await surface(page, 'sun'))!;
  expect(before.width).toBeGreaterThanOrEqual(1024);
  await page.getByRole('button', { name: 'Сбросить ракурс', exact: true }).click();
  expect((await surface(page, 'sun'))?.materialUuid).toBe(before.materialUuid);
  const card = page.getByRole('button', { name: 'Карточка', exact: true });
  if (await card.isVisible()) await card.click();
  await expect(page.getByRole('link', { name: 'STEREO / SDO · УФ 304 Å' })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Карточка объекта' })).toContainText(
    'не видимая фотосфера',
  );
});

test('missing solar tiers retain a visible procedural fallback and navigation', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/assets/surfaces/sun-*.webp', (route) =>
    route.fulfill({ status: 404, body: 'missing test map' }),
  );
  await page.goto('/sun');
  await expect.poll(async () => (await surface(page, 'sun'))?.mapped).toBe(false);
  expect(
    await page.locator('canvas').evaluate((c) => {
      const gl = (c as HTMLCanvasElement).getContext('webgl2');
      return !!gl && !gl.isContextLost();
    }),
  ).toBe(true);
  await page.getByRole('button', { name: 'Ко всей системе', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(errors).toEqual([]);
});
