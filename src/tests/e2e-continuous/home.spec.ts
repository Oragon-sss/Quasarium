import { test, expect } from '../e2e/fixtures';

test('home page opens without the 3D engine and leads into the atlas and back', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Космос рядом' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Факт дня' })).toBeVisible();
  await expect(page.getByText('Скоро')).toHaveCount(3);
  // The home page must not create a WebGL canvas.
  await expect(page.locator('canvas')).toHaveCount(0);

  await page.getByRole('link', { name: 'Открыть атлас Солнечной системы' }).click();
  await expect(page).toHaveURL(/\/atlas$/);
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Солнечная система', exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Quasarium — на главную' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Космос рядом' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/atlas$/);
  await expect(page.locator('canvas')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('fact of the day links straight to its body in the atlas', async ({ page }) => {
  await page.goto('/');
  const link = page.getByRole('link', { name: /^Посмотреть: / });
  const href = await link.getAttribute('href');
  expect(href).toMatch(/^\/[a-z0-9-]+(\/[a-z0-9-]+)?$/);
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await expect(page.locator('canvas')).toHaveCount(1);
});
