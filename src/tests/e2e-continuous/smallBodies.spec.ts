import { test, expect } from '../e2e/fixtures';
const choices = [
  ['vesta', 'Веста'],
  ['eros', 'Эрос'],
  ['bennu', 'Бенну'],
  ['achilles', 'Ахиллес'],
  ['priamus', 'Приам'],
  ['chiron', 'Хирон'],
  ['chariklo', 'Харикло'],
] as const;
test('small-body routes, number search and truthful size/ring cards keep one world', async ({ page }) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const identities = () =>
    page.locator('canvas').evaluate((c) =>
      JSON.parse((c as HTMLCanvasElement).dataset.bodies ?? '[]')
        .map((b: { id: string; uuid: string }) => `${b.id}:${b.uuid}`)
        .sort(),
    );
  await expect.poll(async () => (await identities()).length).toBe(486);
  const before = await identities();
  for (const [id, name] of choices) {
    const open = page.getByRole('button', { name: 'Объекты', exact: true });
    if (await open.isVisible()) await open.click();
    await page
      .getByRole('navigation', { name: 'Навигация по объектам' })
      .getByRole('button', { name, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`/${id}/detail$`));
    await expect(page.getByRole('button', { name: `Система: ${name}`, exact: true })).toHaveCount(0);
  }
  const card = page.getByRole('button', { name: 'Карточка', exact: true });
  if (await card.isVisible()) await card.click();
  await expect(page.getByRole('complementary', { name: 'Карточка объекта' })).toContainText(
    'У Харикло есть кольца; их визуализация ещё не добавлена.',
  );
  const close = page.getByRole('button', { name: 'Закрыть карточку', exact: true });
  if (await close.isVisible()) await close.click();
  const open = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await open.isVisible()) await open.click();
  await page.getByRole('searchbox', { name: 'Найти объект' }).fill('101955');
  await page
    .getByRole('navigation', { name: 'Навигация по объектам' })
    .getByRole('button', { name: /Бенну/ })
    .click();
  await expect(page).toHaveURL(/\/bennu\/detail$/);
  if (await card.isVisible()) await card.click();
  await expect(page.locator('.app-friendly dd').filter({ hasText: /242,22 м/ })).toBeVisible();
  if (await close.isVisible()) await close.click();
  expect(await identities()).toEqual(before);
  await page.reload();
  await expect(page).toHaveURL(/\/bennu\/detail$/);
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /"id":"bennu"/);
  expect(errors).toEqual([]);
});
test('three bounded population layers pause, resume and toggle without replacing geometries', async ({
  page,
}, testInfo) => {
  test.setTimeout(90000);
  if (testInfo.project.name === 'desktop') await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto('/');
  const snapshot = () =>
    page.locator('canvas').evaluate(
      (c) =>
        JSON.parse((c as HTMLCanvasElement).dataset.populations ?? '[]') as Array<{
          group: string;
          visible: boolean;
          geometry: string;
          count: number;
          positions: number[];
        }>,
    );
  await expect.poll(async () => (await snapshot()).length).toBe(3);
  await page.getByRole('button', { name: 'Пауза орбит', exact: true }).click();
  const first = await snapshot();
  await expect.poll(async () => JSON.stringify((await snapshot()).map((s) => s.positions))).not.toBe('[]');
  await page.waitForTimeout(1200);
  const paused = await snapshot();
  await page.waitForTimeout(1200);
  expect((await snapshot()).map((s) => s.positions)).toEqual(paused.map((s) => s.positions));
  expect(first.map((s) => s.count).sort()).toEqual(
    testInfo.project.name === 'mobile' ? [64, 64, 64] : [126, 126, 127],
  );
  await page.locator('.app-layers > summary').click();
  await expect
    .poll(async () => {
      const panel = await page.locator('.app-layer-panel').boundingBox();
      const footer = await page.locator('.app-scene-footer').boundingBox();
      return !!panel && !!footer && panel.y + panel.height <= footer.y;
    })
    .toBe(true);
  for (const name of ['Троянцы Юпитера', 'Околоземные астероиды', 'Кентавры'])
    await page.getByRole('checkbox', { name, exact: true }).uncheck();
  await expect.poll(async () => (await snapshot()).every((s) => !s.visible)).toBe(true);
  for (const name of ['Троянцы Юпитера', 'Околоземные астероиды', 'Кентавры'])
    await page.getByRole('checkbox', { name, exact: true }).check();
  await expect.poll(async () => (await snapshot()).every((s) => s.visible)).toBe(true);
  expect((await snapshot()).map((s) => s.geometry)).toEqual(first.map((s) => s.geometry));
  await page.locator('.app-layers > summary').click();
  await page.getByRole('button', { name: 'Продолжить орбиты', exact: true }).click();
  await expect
    .poll(async () => JSON.stringify((await snapshot()).map((s) => s.positions)))
    .not.toBe(JSON.stringify(paused.map((s) => s.positions)));
});
