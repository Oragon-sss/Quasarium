import { test, expect } from '../e2e/fixtures';

test('eclipse lesson shows total, annular and missed eclipses from the real geometry', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('link', { name: /Солнечное затмение/ }).click();
  await expect(page).toHaveURL(/\/eclipse$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Как бывает солнечное затмение' })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(1);

  // The page opens with the guided tour; the free controls come after it.
  const tour = page.getByRole('region', { name: 'Рассказ по шагам' });
  await expect(tour).toContainText('Шаг 1 из 7');
  await expect(page.getByLabel('Где Луна на своей орбите')).toHaveCount(0);
  for (let step = 2; step <= 7; step++) {
    await tour.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(tour).toContainText(`Шаг ${step} из 7`);
    if (step === 4)
      await expect(page.getByRole('status')).toContainText('Полное солнечное затмение', { timeout: 20000 });
  }
  await tour.getByRole('button', { name: 'Попробовать самому', exact: true }).click();
  await expect(tour).toHaveCount(0);

  const status = page.getByRole('status');
  await page.getByRole('button', { name: 'Тень попадает на Землю', exact: true }).click();
  await page.getByLabel('Ближе всего').check();
  await page.getByRole('button', { name: 'Новолуние', exact: true }).click();
  await expect(status).toContainText('Полное солнечное затмение');
  await expect(status).toContainText('Видно Солнца: 0%');

  await page.getByLabel('Дальше всего').check();
  await expect(status).toContainText('Кольцеобразное затмение');

  await page.getByRole('button', { name: 'Тень проходит мимо', exact: true }).click();
  await expect(status).toContainText('Затмения нет');

  await page.getByRole('button', { name: 'Тень попадает на Землю', exact: true }).click();
  await page.getByRole('button', { name: 'Полнолуние', exact: true }).click();
  await expect(status).toContainText('Затмения нет');
  expect(errors).toEqual([]);
});

test('Sun and Moon cards lead to the eclipse lesson', async ({ page }) => {
  await page.goto('/sun');
  // On phones the card sits behind the «Карточка» button.
  const card = page.getByRole('button', { name: 'Карточка', exact: true });
  const lesson = page.getByRole('link', { name: 'Как бывает солнечное затмение →' });
  await expect(card.or(lesson).first()).toBeVisible();
  if (await card.isVisible()) await card.click();
  await lesson.click();
  await expect(page).toHaveURL(/\/eclipse$/);
});
