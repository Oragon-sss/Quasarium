import { expect, test } from '@playwright/test';

test('the shell loads and reaches the solar system scale', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByText('QUASARIUM')).toBeVisible();
  await expect(page.getByRole('status')).toContainText('SOLAR_SYSTEM');
});

test('zoom out at the top level is a no-op @visual', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Назад' }).click();
  await expect(page.getByRole('status')).toContainText('SOLAR_SYSTEM');
});
