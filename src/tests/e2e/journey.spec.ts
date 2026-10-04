import { expect, test } from '@playwright/test';

/**
 * The gate for phase 4 (docs/12-roadmap.md): the three reference journeys must
 * work in a real browser, through the same engine facade, on placeholder
 * spheres. A beautiful planet without a working scale transition is not a pass.
 *
 * The panel-driven journeys are desktop-only for now, and deliberately so: the
 * mobile shell — a bottom sheet instead of side panels — is phase 9 and belongs
 * to Kimi. Below 768px the panels are hidden and there is nothing to tap yet.
 * Skipping keeps that gap visible instead of papering over it with a half-built
 * mobile navigation that would have to be thrown away.
 */
const desktopOnly = () =>
  test.skip(
    test.info().project.name === 'mobile',
    'mobile navigation is phase 9 (Kimi); only deep links work below 768px today',
  );

test('keeps WebGL alive across repeated scene navigation', async ({ page }) => {
  desktopOnly();
  // Twenty full UI journeys on CI's software GPU exceed the normal 30s budget.
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/earth');
  await expect(page.locator('canvas')).toBeVisible();
  for (let index = 0; index < 20; index++) {
    await page.getByRole('button', { name: 'Луна', exact: true }).click();
    await expect(page).toHaveURL(/\/earth\/moon$/);
    await page.getByRole('button', { name: 'Назад' }).click();
    await expect(page).toHaveURL(/\/earth$/);
  }
  await page.waitForTimeout(1200);
  const healthy = await page.locator('canvas').evaluate((canvas) => {
    const context = (canvas as HTMLCanvasElement).getContext('webgl2');
    return context !== null && !context.isContextLost();
  });
  expect(healthy).toBe(true);
  expect(errors).toEqual([]);
});

test('descends from the system to the Moon and climbs back out', async ({ page }) => {
  desktopOnly();
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('Солнечная система');

  await page.getByRole('button', { name: 'Земля', exact: true }).click();
  await expect(page).toHaveURL(/\/earth$/);
  await expect(page.getByRole('status')).toContainText('Система планеты');

  await page.getByRole('button', { name: 'Луна', exact: true }).click();
  await expect(page).toHaveURL(/\/earth\/moon$/);
  await expect(page.getByRole('status')).toContainText('Изучение тела');

  await page.getByRole('button', { name: 'Назад' }).click();
  await expect(page).toHaveURL(/\/earth$/);

  await page.getByRole('button', { name: 'Назад' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('status')).toContainText('Солнечная система');
});

test('reaches Europa and Titan through the same controls', async ({ page }) => {
  desktopOnly();
  await page.goto('/');

  await page.getByRole('button', { name: 'Юпитер', exact: true }).click();
  await page.getByRole('button', { name: 'Европа', exact: true }).click();
  await expect(page).toHaveURL(/\/jupiter\/europa$/);

  await page.getByRole('button', { name: 'Ко всей системе' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole('button', { name: 'Сатурн', exact: true }).click();
  await page.getByRole('button', { name: 'Титан', exact: true }).click();
  await expect(page).toHaveURL(/\/saturn\/titan$/);
});

test('opens a deep link directly at the body it names', async ({ page }) => {
  desktopOnly();
  await page.goto('/jupiter/europa');

  await expect(page.getByRole('status')).toContainText('Изучение тела');
  await expect(page.getByRole('heading', { name: 'Европа' })).toBeVisible();
});

test('the browser back button behaves like zooming out', async ({ page }) => {
  desktopOnly();
  await page.goto('/');

  await page.getByRole('button', { name: 'Марс', exact: true }).click();
  await expect(page).toHaveURL(/\/mars$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('status')).toContainText('Солнечная система');
});

test('the whole journey works from the keyboard alone @a11y', async ({ page }) => {
  await page.goto('/jupiter');
  await expect(page.getByRole('status')).toContainText('Система планеты');

  // Escape is the documented binding for zoom out.
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/$/);
});

test('shows real data with its source, and no invented numbers', async ({ page }) => {
  await page.goto('/earth/moon');

  const inspector = page.getByLabel('Карточка объекта');
  await expect(inspector).toContainText('1 737');
  await expect(inspector).toContainText('384 400');
  await expect(inspector).toContainText('NASA/JPL');
});

test('admits when the view is not to scale @visual', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/Расстояния сжаты/)).toBeVisible();

  // One body on screen has nothing to be out of scale against.
  await page.goto('/earth/moon');
  await expect(page.getByText(/Расстояния сжаты/)).toHaveCount(0);
});

test('on a narrow screen the scene loads and links still navigate @mobile', async ({ page }) => {
  // What mobile genuinely supports today. When Kimi delivers the bottom sheet
  // in phase 9, this grows into the full journey.
  await page.goto('/saturn/titan');

  await expect(page.getByRole('status')).toContainText('Изучение тела');

  await page.getByRole('button', { name: 'Ко всей системе' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('status')).toContainText('Солнечная система');
});
