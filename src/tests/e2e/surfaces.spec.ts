import { expect, test } from './fixtures';

test('retains the visible map during LOD changes and failed replacements', async ({ page }) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  const requests: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (request.url().includes('/assets/surfaces/earth-')) requests.push(request.url());
  });
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/earth/detail');
  const mapWidth = () =>
    page.locator('canvas').evaluate((canvas) => {
      const map = JSON.parse((canvas as HTMLCanvasElement).dataset.surfaces ?? '[]')[0];
      return map?.mapped ? map.width : 0;
    });
  await expect.poll(mapWidth, { timeout: 15000 }).toBe(4096);
  // Expire the released intermediate levels so this is a real replacement request.
  await page.waitForTimeout(4500);
  const initialRequests = requests.length;
  let releaseMedium!: () => void;
  const mediumGate = new Promise<void>((resolve) => {
    releaseMedium = resolve;
  });
  let mediumRequested = false;
  await page.route('**/earth-medium.webp', async (route) => {
    mediumRequested = true;
    await mediumGate;
    await route.continue();
  });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => mediumRequested).toBe(true);
    await expect(page.getByRole('button', { name: 'Карточка', exact: true })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Назад', exact: true })).toBeInViewport({ ratio: 1 });
    for (let sample = 0; sample < 5; sample++) {
      expect(await mapWidth()).toBe(4096);
      await page.waitForTimeout(100);
    }
  } finally {
    releaseMedium();
  }
  await expect.poll(mapWidth, { timeout: 15000 }).toBe(2048);
  await page.unroute('**/earth-medium.webp');
  await page.waitForTimeout(4500);
  let highRequested = false;
  await page.route('**/earth-high.webp', async (route) => {
    highRequested = true;
    await route.fulfill({ status: 404, body: 'Missing replacement' });
  });
  await page.setViewportSize({ width: 1440, height: 960 });
  await expect.poll(() => highRequested).toBe(true);
  await page.waitForTimeout(500);
  expect(await mapWidth()).toBe(2048);
  expect(requests.slice(initialRequests).map((url) => url.split('/').pop())).toEqual([
    'earth-medium.webp',
    'earth-high.webp',
  ]);
  expect(errors).toEqual([]);
});

for (const body of [
  {
    path: '/jupiter/europa',
    parent: '/jupiter',
    name: 'Voyager–Galileo · USGS 500 м',
    limitation: /83° ю. ш. нет данных/,
  },
  {
    path: '/saturn/titan',
    parent: '/saturn',
    name: 'Cassini ISS · поверхность в ИК 938 нм',
    limitation: /серая область — нет данных/,
  },
]) {
  test(`loads the sourced satellite surface ${body.path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(body.path);
    await expect
      .poll(
        async () =>
          page.locator('canvas').evaluate((canvas) => {
            const maps = JSON.parse((canvas as HTMLCanvasElement).dataset.surfaces ?? '[]');
            return maps.length === 1 && maps[0].mapped && maps[0].width >= 2048 && maps[0].mapOffset === 0.25;
          }),
        { timeout: 15000 },
      )
      .toBe(true);
    if (test.info().project.name === 'mobile')
      await page.getByRole('button', { name: 'Карточка', exact: true }).click();
    await expect(page.getByRole('link', { name: body.name, exact: true })).toBeVisible();
    await expect(page.getByText(body.limitation)).toBeVisible();
    if (test.info().project.name === 'mobile')
      await page.getByRole('button', { name: 'Закрыть карточку', exact: true }).click();
    await expect(page.getByRole('slider', { name: 'Поворот карты' })).toHaveCount(0);
    await page.evaluate(() => window.__quasariumQA.engine.rotateCamera(0.15, 0));
    await expect
      .poll(async () =>
        page.locator('canvas').evaluate((canvas) => {
          const map = JSON.parse((canvas as HTMLCanvasElement).dataset.surfaces ?? '[]')[0];
          return map?.rotation === 0 && map?.mapOffset === 0.25;
        }),
      )
      .toBe(true);
    await page.getByRole('button', { name: 'Назад', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${body.parent}$`));
    expect(errors).toEqual([]);
  });
}

test('loads the Moon map and discloses its source processing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/earth/moon');
  await expect
    .poll(
      async () =>
        page.locator('canvas').evaluate((canvas) => {
          const maps = JSON.parse((canvas as HTMLCanvasElement).dataset.surfaces ?? '[]');
          return maps.length === 1 && maps[0].mapped && maps[0].width >= 2048 && maps[0].mapOffset === 0.25;
        }),
      { timeout: 15000 },
    )
    .toBe(true);
  if (test.info().project.name === 'mobile')
    await page.getByRole('button', { name: 'Карточка', exact: true }).click();
  await expect(page.getByRole('link', { name: 'LRO · NASA CGI Moon Kit 2019' })).toBeVisible();
  await expect(page.getByText(/не для научных измерений/)).toBeVisible();
  await expect(page.getByText(/полюса дополнены/)).toBeVisible();
  if (test.info().project.name === 'mobile')
    await page.getByRole('button', { name: 'Закрыть карточку', exact: true }).click();
  await expect(page.getByRole('slider', { name: 'Поворот карты' })).toHaveCount(0);
  await page.evaluate(() => window.__quasariumQA.engine.rotateCamera(0.15, 0));
  await expect
    .poll(async () =>
      page.locator('canvas').evaluate((canvas) => {
        const map = JSON.parse((canvas as HTMLCanvasElement).dataset.surfaces ?? '[]')[0];
        return map?.rotation === 0 && map?.mapOffset === 0.25;
      }),
    )
    .toBe(true);
  await page.getByRole('button', { name: 'Назад', exact: true }).click();
  await expect(page).toHaveURL(/\/earth$/);
});

test('loads local mapped planets and exposes attribution', async ({ page }) => {
  const maps: string[] = [];
  const errors: string[] = [];
  page.on('response', (response) => {
    if (response.url().includes('/assets/surfaces/')) {
      expect(response.status()).toBe(200);
      maps.push(response.url());
    }
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/jupiter');
  await expect.poll(() => maps.some((url) => url.includes('jupiter-low'))).toBe(true);
  await expect
    .poll(async () =>
      page.locator('canvas').evaluate((canvas) => {
        const surfaces = JSON.parse((canvas as HTMLCanvasElement).dataset.surfaces ?? '[]') as Array<{
          mapped: boolean;
          width: number;
        }>;
        const diagnostics = JSON.parse((canvas as HTMLCanvasElement).dataset.diagnostics ?? '{}') as {
          textures?: number;
        };
        return (
          surfaces.some((surface) => surface.mapped && surface.width >= 1024) &&
          (diagnostics.textures ?? 0) > 0
        );
      }),
    )
    .toBe(true);
  if (test.info().project.name === 'mobile')
    await page.getByRole('button', { name: 'Карточка', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Hubble OPAL · ноябрь 2024' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'CC BY 4.0', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('survives unavailable texture files without losing the canvas', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/assets/surfaces/**', (route) =>
    route.fulfill({ status: 404, body: 'Missing test asset' }),
  );
  await page.goto('/earth');
  await page.waitForTimeout(1500);
  await expect(page.locator('canvas')).toBeVisible();
  const healthy = await page.locator('canvas').evaluate((canvas) => {
    const context = (canvas as HTMLCanvasElement).getContext('webgl2');
    return context !== null && !context.isContextLost();
  });
  expect(healthy).toBe(true);
  expect(errors).toEqual([]);
});
