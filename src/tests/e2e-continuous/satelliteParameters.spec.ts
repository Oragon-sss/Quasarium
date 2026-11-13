import { test, expect } from '../e2e/fixtures';

test('catalogue parameters preserve alternate frames, missing data and upper limits on desktop/mobile', async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto('/?moons=uranus-iau-15');
  const dialog = page.getByRole('dialog');
  const params = page.getByRole('region', { name: 'Научные параметры спутника' });
  await expect(params.getByRole('heading', { name: /URA182/ })).toBeVisible();
  await expect(params.getByRole('heading', { name: /URA184/ })).toBeVisible();
  await expect(params.getByText('2025-01-01.0')).toBeVisible();
  await expect(params.getByText(/для модели Пака принят URA184/)).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Открыть модель', exact: true })).toHaveCount(1);
  const bodyCount = async () =>
    JSON.parse((await page.locator('canvas').getAttribute('data-bodies')) ?? '[]').length as number;
  await expect.poll(bodyCount).toBe(201);
  await page.goto('/?moons=pluto-iau-4');
  await expect(params.getByText('< 0,0002', { exact: true })).toBeVisible();
  await page.goto('/?moons=saturn-s-2009-s1');
  await expect(params.getByText(/орбитальные элементы не опубликованы/)).toBeVisible();
  await expect(params.getByText(/физические параметры не опубликованы/)).toBeVisible();
  await expect.poll(bodyCount).toBe(201);
  await page.addStyleTag({ content: 'html {font-size: 200% !important}' });
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});
