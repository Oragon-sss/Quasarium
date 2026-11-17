import { test, expect } from '../e2e/fixtures';
import type { Page } from '@playwright/test';
const dwarfs = [
  ['ceres', 'Церера'],
  ['pluto', 'Плутон'],
  ['eris', 'Эрида'],
  ['haumea', 'Хаумеа'],
  ['makemake', 'Макемаке'],
] as const;
const children = [
  ['pluto', 'pluto-iau-1', 'Харон'],
  ['pluto', 'pluto-iau-2', 'Никта'],
  ['pluto', 'pluto-iau-3', 'Гидра'],
  ['pluto', 'pluto-iau-4', 'Кербер'],
  ['pluto', 'pluto-iau-5', 'Стикс'],
  ['eris', 'eris-iau-1', 'Дисномия'],
  ['haumea', 'haumea-iau-1', 'Хииака'],
  ['haumea', 'haumea-iau-2', 'Намака'],
  ['makemake', 'makemake-s-2015-136472-1', 'S/2015 (136472) 1'],
] as const;
const identity = (page: Page) =>
  page.locator('canvas').evaluate((canvas) =>
    (
      JSON.parse((canvas as HTMLCanvasElement).dataset.bodies ?? '[]') as Array<{
        id: string;
        uuid: string;
      }>
    )
      .map(({ id, uuid }) => ({ id, uuid }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  );
async function choose(page: Page, name: string) {
  const opener = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await opener.isVisible()) await opener.click();
  const nav = page.getByRole('navigation', { name: 'Навигация по объектам' });
  const target = nav.getByRole('button', { name, exact: true });
  // Lesser moons sit behind their family's «Ещё N спутников» button.
  if (!(await target.count())) {
    const closed = nav.locator('button[aria-expanded="false"]');
    while ((await closed.count()) > 0 && !(await target.count())) await closed.first().click();
  }
  await target.click();
}
test('all five dwarfs and nine confirmed satellites keep one world, correct routes and family return', async ({
  page,
}) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect.poll(async () => (await identity(page)).length).toBe(486);
  const initial = await identity(page);
  for (const [id, name] of dwarfs) {
    await choose(page, name);
    await expect(page).toHaveURL(new RegExp(`/${id}/detail$`));
    if (id === 'ceres')
      await expect(page.getByRole('button', { name: 'Система: Церера', exact: true })).toHaveCount(0);
  }
  for (const [parent, id, name] of children) {
    await choose(page, name);
    await expect(page).toHaveURL(new RegExp(`/${parent}/${id}$`));
    if (parent !== 'pluto') {
      const card = page.getByRole('button', { name: 'Карточка', exact: true });
      if (await card.isVisible()) await card.click();
      await expect(page.getByRole('complementary', { name: 'Карточка объекта' })).toContainText(
        'Условное размещение: проверенная орбита',
      );
      const close = page.getByRole('button', { name: 'Закрыть карточку', exact: true });
      if (await close.isVisible()) await close.click();
    }
    await page
      .getByRole('button', { name: `Система: ${dwarfs.find((row) => row[0] === parent)![1]}`, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`/${parent}$`));
  }
  expect(await identity(page)).toEqual(initial);
  expect(errors).toEqual([]);
});
test('dwarf deep links, search, browser back and Haumea framing stay usable', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/haumea/detail');
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /"id":"haumea"/);
  const canvas = await page.locator('canvas').boundingBox(),
    footer = await page.locator('.app-scene-footer').boundingBox();
  await expect
    .poll(async () => {
      const bounds = await page
        .locator('canvas')
        .evaluate(
          (canvas) =>
            JSON.parse((canvas as HTMLCanvasElement).dataset.haumeaBounds ?? 'null') as number[] | null,
        );
      return (
        !!bounds &&
        bounds[0]! >= -1 &&
        bounds[1]! >= -1 &&
        bounds[2]! <= canvas!.width + 1 &&
        bounds[3]! <= footer!.y - canvas!.y + 1
      );
    })
    .toBe(true);
  const opener = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await opener.isVisible()) await opener.click();
  await page.getByRole('searchbox', { name: 'Найти объект' }).fill('Ceres');
  await page
    .getByRole('navigation', { name: 'Навигация по объектам' })
    .getByRole('button', { name: /Церера/ })
    .click();
  await expect(page).toHaveURL(/\/ceres\/detail$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/haumea\/detail$/);
  await page.reload();
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /"id":"haumea"/);
  expect(errors).toEqual([]);
});
