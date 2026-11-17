import { test, expect } from '../e2e/fixtures';
import type { Page } from '@playwright/test';
const identities = (page: Page) =>
  page.locator('canvas').evaluate((c) =>
    JSON.parse((c as HTMLCanvasElement).dataset.bodies ?? '[]')
      .map((b: { id: string; uuid: string }) => `${b.id}:${b.uuid}`)
      .sort(),
  );
test('Jupiter115 models paginate, navigate via aliases/designations and preserve486 identities', async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/jupiter');
  await expect.poll(async () => (await identities(page)).length).toBe(486);
  const before = await identities(page);
  const button = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await button.isVisible()) await button.click();
  await page.getByRole('button', { name: 'Каталог спутников · 465', exact: true }).click();
  await page.getByRole('combobox', { name: 'Семейство', exact: true }).selectOption('jupiter');
  await page.getByRole('combobox', { name: 'Доступность', exact: true }).selectOption('model');
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText('Найдено: 115. Страница 1 из 5.');
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('.satellite-list li')).toHaveCount(25);
    await page.getByRole('button', { name: 'Следующая страница', exact: true }).click();
  }
  await expect(page.locator('.satellite-list li')).toHaveCount(15);
  for (const [query, id] of [
    ['Амальтея', 'jupiter-iau-5'],
    ['Гималия', 'jupiter-iau-6'],
    ['Пасифе', 'jupiter-iau-8'],
    ['S/2024J1', 'jupiter-s-2024-j1'],
  ]) {
    await page.getByRole('searchbox', { name: 'Имя или обозначение', exact: true }).fill(query!);
    await page.locator('.satellite-list button').click();
    await page.getByRole('button', { name: 'Открыть модель', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/jupiter/${id}$`));
    expect(await identities(page)).toEqual(before);
    const card = page.getByRole('button', { name: 'Карточка', exact: true });
    if (await card.isVisible()) await card.click();
    await expect(page.getByRole('complementary', { name: 'Карточка объекта' })).toContainText(
      'не точное положение',
    );
    if (id === 'jupiter-iau-8' || id === 'jupiter-s-2024-j1')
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
test('Jupiter far points and bounded spheres share persistent geometry and survive direct link/reload', async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && /shader|webgl|compile/i.test(m.text())) errors.push(m.text());
  });
  const read = () =>
    page.locator('canvas').evaluate((c) => {
      const data = (c as HTMLCanvasElement).dataset;
      const surfaces = (
        JSON.parse(data.surfaces ?? '[]') as Array<{ id: string; visible: boolean; geometryUuid: string }>
      ).filter(
        (s) => ['io', 'europa', 'ganymede', 'callisto'].includes(s.id) || s.id?.startsWith('jupiter-'),
      );
      return {
        surfaces,
        points: JSON.parse(data.distantJupiter ?? '{}') as {
          count: number;
          active: number;
          geometry: string;
        },
      };
    });
  await page.goto('/');
  await expect.poll(async () => (await read()).surfaces.length).toBe(115);
  const points = (await read()).points;
  expect(points.count).toBe(115);
  expect(points.active).toBeGreaterThanOrEqual(103);
  const before = await identities(page);
  // Engine navigation retains the same scene; reload is a separate deep-link contract.
  await page.evaluate(() => window.__quasariumQA.engine.selectBody('jupiter-iau-5'));
  await expect
    .poll(async () => (await read()).surfaces.find((s) => s.id === 'jupiter-iau-5')?.visible)
    .toBe(true);
  let state = await read();
  expect(state.surfaces.filter((s) => s.visible).length).toBeLessThanOrEqual(12);
  expect(new Set(state.surfaces.map((s) => s.geometryUuid)).size).toBeLessThanOrEqual(3);
  expect(state.points.geometry).toBe(points.geometry);
  expect(await identities(page)).toEqual(before);
  await page.goto('/jupiter/jupiter-s-2024-j1');
  await page.reload();
  await expect
    .poll(async () => (await read()).surfaces.find((s) => s.id === 'jupiter-s-2024-j1')?.visible)
    .toBe(true);
  state = await read();
  expect(state.surfaces.filter((s) => s.visible).length).toBeLessThanOrEqual(12);
  expect(state.points.count).toBe(115);
  expect(errors).toEqual([]);
});
