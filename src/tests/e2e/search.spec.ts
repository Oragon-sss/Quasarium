import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

async function openSearch(page: Page) {
  const input = page.getByRole('searchbox', { name: 'Найти объект' });
  if (!(await input.isVisible())) await page.getByRole('button', { name: 'Объекты', exact: true }).click();
  return input;
}

test('finds across the catalogue, activates with the keyboard and clears safely', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  let input = await openSearch(page);
  await input.fill('  EUROPA  ');
  const europa = page.getByRole('button', { name: 'Европа Спутник · Юпитер' });
  await expect(europa).toBeVisible();
  await europa.focus();
  await europa.press('Enter');
  await expect(page).toHaveURL(/\/jupiter\/europa$/);
  await expect(page.getByRole('main')).toBeFocused();
  await page.getByRole('button', { name: 'Назад', exact: true }).click();
  await expect(page).toHaveURL(/\/jupiter$/);
  input = await openSearch(page);
  await input.fill('неизвестное тело');
  await expect(page.getByText(/Ничего не найдено/)).toBeVisible();
  await page.getByRole('button', { name: 'Очистить поиск' }).click();
  await expect(input).toBeFocused();
  await input.fill('Земля');
  await page.getByRole('button', { name: 'Земля Планета' }).click();
  await expect(page).toHaveURL(/\/earth$/);
  input = await openSearch(page);
  await input.fill('sun');
  await page.getByRole('button', { name: 'Солнце Звезда' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('status')).toContainText('Солнце · изучение');
  await expect(page.locator('canvas')).toBeVisible();
});
