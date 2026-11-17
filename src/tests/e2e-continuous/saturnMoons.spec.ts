import { test, expect } from '../e2e/fixtures';
import type { Page } from '@playwright/test';
const identities = (page: Page) =>
  page.locator('canvas').evaluate((c) =>
    JSON.parse((c as HTMLCanvasElement).dataset.bodies ?? '[]')
      .map((b: { id: string; uuid: string }) => `${b.id}:${b.uuid}`)
      .sort(),
  );
test('Saturn293 models paginate, navigate via aliases/designations and preserve486 identities', async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/saturn');
  await expect.poll(async () => (await identities(page)).length).toBe(486);
  const before = await identities(page);
  const button = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await button.isVisible()) await button.click();
  await page.getByRole('button', { name: 'Каталог спутников · 465', exact: true }).click();
  await page.getByRole('combobox', { name: 'Семейство', exact: true }).selectOption('saturn');
  await page.getByRole('combobox', { name: 'Доступность', exact: true }).selectOption('model');
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText('Найдено: 293. Страница 1 из 12.');
  for (let i = 0; i < 11; i++) {
    await expect(page.locator('.satellite-list li')).toHaveCount(25);
    await page.getByRole('button', { name: 'Следующая страница', exact: true }).click();
  }
  await expect(page.locator('.satellite-list li')).toHaveCount(18);
  for (const [query, id] of [
    ['Янус', 'saturn-iau-10'],
    ['Феба', 'saturn-iau-9'],
    ['S/2009S2', 'saturn-s-2009-s2'],
    ['S/2009S1', 'saturn-s-2009-s1'],
  ]) {
    await page.getByRole('searchbox', { name: 'Имя или обозначение', exact: true }).fill(query!);
    await page.locator('.satellite-list button').click();
    await page.getByRole('button', { name: 'Открыть модель', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/saturn/${id}$`));
    expect(await identities(page)).toEqual(before);
    const card = page.getByRole('button', { name: 'Карточка', exact: true });
    if (await card.isVisible()) await card.click();
    await expect(page.getByRole('complementary', { name: 'Карточка объекта' })).toContainText(
      id === 'saturn-s-2009-s1' ? 'Условное размещение' : 'не точное положение',
    );
    if (id === 'saturn-s-2009-s2')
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
test('Saturn far points and bounded spheres share persistent geometry and survive direct link/reload', async ({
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
        (s) =>
          ['titan', 'enceladus', 'rhea', 'dione', 'iapetus', 'mimas', 'tethys', 'hyperion'].includes(s.id) ||
          s.id?.startsWith('saturn-'),
      );
      return {
        surfaces,
        points: JSON.parse(data.distantSaturn ?? '{}') as {
          count: number;
          active: number;
          geometry: string;
        },
      };
    });
  await page.goto('/');
  await expect.poll(async () => (await read()).surfaces.length).toBe(293);
  const points = (await read()).points;
  expect(points.count).toBe(293);
  expect(points.active).toBeGreaterThanOrEqual(281);
  const before = await identities(page);
  // Engine navigation retains the same scene; reload is a separate deep-link contract.
  await page.evaluate(() => window.__quasariumQA.engine.selectBody('saturn-iau-10'));
  await expect
    .poll(async () => (await read()).surfaces.find((s) => s.id === 'saturn-iau-10')?.visible)
    .toBe(true);
  let state = await read();
  expect(state.surfaces.filter((s) => s.visible).length).toBeLessThanOrEqual(12);
  expect(new Set(state.surfaces.map((s) => s.geometryUuid)).size).toBeLessThanOrEqual(3);
  expect(state.points.geometry).toBe(points.geometry);
  expect(await identities(page)).toEqual(before);
  await page.goto('/saturn/saturn-s-2009-s1');
  await page.reload();
  await expect
    .poll(async () => (await read()).surfaces.find((s) => s.id === 'saturn-s-2009-s1')?.visible)
    .toBe(true);
  state = await read();
  expect(state.surfaces.filter((s) => s.visible).length).toBeLessThanOrEqual(12);
  expect(state.points.count).toBe(293);
  expect(errors).toEqual([]);
});
