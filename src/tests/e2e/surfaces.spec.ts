import { expect, test } from '@playwright/test';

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
