import { test, expect } from './fixtures';

test('inspects a planet and returns through the system on desktop and mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/earth');
  await page.getByRole('button', { name: 'Рассмотреть планету', exact: true }).click();
  await expect(page).toHaveURL(/\/earth\/detail$/);
  await expect(page.getByRole('status')).toContainText('Изучение тела');
  await expect(page.getByRole('button', { name: 'Крупный план', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('slider', { name: 'Поворот карты' })).toHaveCount(0);
  // Orbit changes the viewpoint, not the scientific map's longitude offset.
  await page.evaluate(() => window.__quasariumQA.engine.rotateCamera(0.15, 0));
  await expect(page.getByRole('checkbox', { name: 'Учебный свет' })).toBeChecked();
  await expect(page.getByRole('status')).toContainText('Изучение тела');
  await expect
    .poll(
      async () =>
        page.locator('canvas').evaluate((canvas) => {
          const data = JSON.parse((canvas as HTMLCanvasElement).dataset.surfaces ?? '[]') as Array<{
            mapped: boolean;
            width: number;
            rotation: number;
            inspectionLight: boolean;
          }>;
          return (
            data.length === 1 &&
            data[0]?.mapped &&
            data[0].width >= 2048 &&
            data[0].rotation === 0 &&
            data[0].inspectionLight
          );
        }),
      { timeout: 15000 },
    )
    .toBe(true);
  await page.getByRole('checkbox', { name: 'Учебный свет' }).uncheck();
  await expect
    .poll(async () =>
      page
        .locator('canvas')
        .evaluate(
          (canvas) => JSON.parse((canvas as HTMLCanvasElement).dataset.surfaces ?? '[]')[0]?.inspectionLight,
        ),
    )
    .toBe(false);
  await page.getByRole('button', { name: 'Назад', exact: true }).click();
  await expect(page).toHaveURL(/\/earth$/);
  await expect(page.getByRole('status')).toContainText('Система планеты');
});
