import { test, expect } from '../e2e/fixtures';
import type { Page } from '@playwright/test';
const identities = (page: Page) =>
  page.locator('canvas').evaluate((c) =>
    JSON.parse((c as HTMLCanvasElement).dataset.bodies ?? '[]')
      .map((b: { id: string; uuid: string }) => `${b.id}:${b.uuid}`)
      .sort(),
  );
async function openCatalogue(page: Page) {
  const button = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await button.isVisible()) await button.click();
  await page.getByRole('button', { name: 'Каталог спутников · 465', exact: true }).click();
}
test('all29 Uranus catalogue entries have models; representative navigation retains486 persistent bodies', async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/uranus');
  await expect.poll(async () => (await identities(page)).length).toBe(486);
  const before = await identities(page);
  await openCatalogue(page);
  await page.getByRole('combobox', { name: 'Семейство', exact: true }).selectOption('uranus');
  await page.getByRole('combobox', { name: 'Доступность', exact: true }).selectOption('model');
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('Найдено: 29.');
  await expect(page.locator('.satellite-list li')).toHaveCount(25);
  await page.getByRole('button', { name: 'Следующая страница', exact: true }).click();
  await expect(page.locator('.satellite-list li')).toHaveCount(4);
  for (const [query, id] of [
    ['Корделия', 'uranus-iau-6'],
    ['Пак', 'uranus-iau-15'],
    ['Маб', 'uranus-iau-26'],
    ['S/2023U1', 'uranus-s-2023-u1'],
  ]) {
    await page.getByRole('searchbox', { name: 'Имя или обозначение', exact: true }).fill(query!);
    await page.locator('.satellite-list button').click();
    await page.getByRole('button', { name: 'Открыть модель', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/uranus/${id}$`));
    expect(await identities(page)).toEqual(before);
    const card = page.getByRole('button', { name: 'Карточка', exact: true });
    if (await card.isVisible()) await card.click();
    await expect(page.getByRole('complementary', { name: 'Карточка объекта' })).toContainText(
      'не точное положение',
    );
    if (id === 'uranus-iau-26' || id === 'uranus-s-2023-u1')
      await expect(page.getByRole('complementary', { name: 'Карточка объекта' })).toContainText(
        'Радиус в этом наборе не принят',
      );
    const close = page.getByRole('button', { name: 'Закрыть карточку', exact: true });
    if (await close.isVisible()) await close.click();
    await page.goBack();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'К списку спутников', exact: true }).click();
  }
  await page.keyboard.press('Escape');
  expect(await identities(page)).toEqual(before);
});
test('Uranus family shares at most three live surface geometries across twenty-nine models and zooms', async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto('/');
  const pool = () =>
    page.locator('canvas').evaluate((c) => {
      const surfaces = JSON.parse((c as HTMLCanvasElement).dataset.surfaces ?? '[]') as Array<{
        id: string;
        geometryUuid: string;
      }>;
      const family = surfaces.filter(
        (s) =>
          ['ariel', 'umbriel', 'miranda', 'titania', 'oberon'].includes(s.id) || s.id?.startsWith('uranus-'),
      );
      return { count: family.length, geometries: [...new Set(family.map((s) => s.geometryUuid))] };
    });
  await expect.poll(async () => (await pool()).count).toBe(29);
  expect((await pool()).geometries).toHaveLength(1);
  await page.goto('/uranus/uranus-iau-15');
  await expect.poll(async () => (await pool()).count).toBe(29);
  expect((await pool()).geometries.length).toBeLessThanOrEqual(3);
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /"id":"umbriel"/);
});
