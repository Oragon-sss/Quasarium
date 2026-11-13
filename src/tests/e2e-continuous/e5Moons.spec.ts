import { test, expect } from '../e2e/fixtures';
test('E5 satellites search, deep links, reload and family return preserve all201 models', async ({
  page,
}) => {
  test.setTimeout(150000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  const identity = () =>
    page.locator('canvas').evaluate((c) =>
      JSON.parse((c as HTMLCanvasElement).dataset.bodies ?? '[]')
        .map((b: { id: string; uuid: string }) => `${b.id}:${b.uuid}`)
        .sort(),
    );
  await expect.poll(async () => (await identity()).length).toBe(201);
  const before = await identity();
  for (const [id, name, parent, parentName] of [
    ['mimas', 'Мимас', 'saturn', 'Сатурн'],
    ['tethys', 'Тефия', 'saturn', 'Сатурн'],
    ['hyperion', 'Гиперион', 'saturn', 'Сатурн'],
    ['umbriel', 'Умбриэль', 'uranus', 'Уран'],
  ]) {
    const open = page.getByRole('button', { name: 'Объекты', exact: true });
    if (await open.isVisible()) await open.click();
    await page.getByRole('searchbox', { name: 'Найти объект' }).fill(name!);
    await page
      .getByRole('navigation', { name: 'Навигация по объектам' })
      .getByRole('button', { name: new RegExp(`^${name}`) })
      .click();
    await expect(page).toHaveURL(new RegExp(`/${parent}/${id}$`));
    await page.getByRole('button', { name: `Система: ${parentName}`, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${parent}$`));
  }
  expect(await identity()).toEqual(before);
  await page.goto('/uranus/umbriel');
  await page.reload();
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /"id":"umbriel"/);
  await expect(page).toHaveURL(/\/uranus\/umbriel$/);
  expect(errors).toEqual([]);
});
