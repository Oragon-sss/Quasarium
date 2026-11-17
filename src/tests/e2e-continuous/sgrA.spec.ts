import { test, expect } from '../e2e/fixtures';

test('Sagittarius A* lab renders by address and stays unlinked from the site', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  // Prepared for future sections (ADR-0011): no link from the home page.
  await expect(page.locator('a[href="/lab/sgr-a"]')).toHaveCount(0);

  await page.goto('/lab/sgr-a');
  await expect(page.getByRole('heading', { level: 1, name: 'Стрелец A*' })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.getByText('Лаборатория · для будущих разделов')).toBeVisible();
  await expect(page.getByText(/23,6 млн км в поперечнике/)).toBeVisible();
  await page.getByRole('button', { name: 'Сбоку', exact: true }).click();
  await page.getByLabel('Диск газа').uncheck();
  await expect(page.getByRole('link', { name: /Источник · ESO/ }).first()).toHaveAttribute(
    'href',
    'https://www.eso.org/public/news/eso2208-eht-mw/',
  );
  expect(errors).toEqual([]);
});
