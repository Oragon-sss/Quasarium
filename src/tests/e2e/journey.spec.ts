import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * The gate for phase 4 (docs/12-roadmap.md): the three reference journeys must
 * work in a real browser, through the same engine facade, on placeholder
 * spheres. A beautiful planet without a working scale transition is not a pass.
 *
 * Stage 4 exposes the same navigation through a compact panel on narrow screens.
 * Only the long software-GPU stress test remains desktop-only.
 */
const desktopOnly = () =>
  test.skip(
    test.info().project.name === 'mobile',
    '20-cycle software-GPU regression runs once on desktop; mobile journeys are tested separately',
  );

async function selectObject(page: Page, name: string) {
  const button = page.getByRole('button', { name, exact: true });
  const compact = page.getByRole('button', { name: 'Объекты', exact: true });
  if (test.info().project.name === 'mobile') {
    // Route navigation and its panel-closing effect need to settle before the
    // next selection. A visibility snapshot can still see the previous panel.
    await expect(compact).toHaveAttribute('aria-expanded', 'false');
    await compact.click();
    await expect(compact).toHaveAttribute('aria-expanded', 'true');
  }
  await button.click();
  if (test.info().project.name === 'mobile') await expect(compact).toHaveAttribute('aria-expanded', 'false');
}

test('keeps WebGL alive across repeated scene navigation', async ({ page }) => {
  desktopOnly();
  // Twenty full UI journeys on CI's software GPU exceed the normal 30s budget.
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // Count actual WebGL buffers, not only Three's geometry objects. A detached
  // position attribute used to leak while geometry counts looked unchanged.
  await page.addInitScript(() => {
    const buffers = new Set<WebGLBuffer>();
    const prototype = WebGL2RenderingContext.prototype;
    const create = prototype.createBuffer;
    const remove = prototype.deleteBuffer;
    prototype.createBuffer = function () {
      const buffer = create.call(this);
      if (buffer) buffers.add(buffer);
      document.documentElement.dataset.liveBuffers = String(buffers.size);
      return buffer;
    };
    prototype.deleteBuffer = function (buffer) {
      if (buffer) buffers.delete(buffer);
      document.documentElement.dataset.liveBuffers = String(buffers.size);
      remove.call(this, buffer);
    };
  });
  await page.goto('/earth');
  await expect(page.locator('canvas')).toBeVisible();
  await page.waitForTimeout(4500);
  const initialBuffers = await page.locator('html').getAttribute('data-live-buffers');
  expect(Number(initialBuffers)).toBeGreaterThan(0);
  for (let index = 0; index < 20; index++) {
    await page.getByRole('button', { name: 'Луна', exact: true }).click();
    await expect(page).toHaveURL(/\/earth\/moon$/);
    await page.getByRole('button', { name: 'Назад' }).click();
    await expect(page).toHaveURL(/\/earth$/);
    if (index % 5 === 4) {
      await page.waitForTimeout(4500);
      await expect(page.locator('html')).toHaveAttribute('data-live-buffers', initialBuffers!);
    }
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
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('Солнечная система');

  await selectObject(page, 'Земля');
  await expect(page).toHaveURL(/\/earth$/);
  await expect(page.getByRole('status')).toContainText('Система планеты');

  await selectObject(page, 'Луна');
  await expect(page).toHaveURL(/\/earth\/moon$/);
  await expect(page.getByRole('status')).toContainText('Изучение тела');

  await page.getByRole('button', { name: 'Назад' }).click();
  await expect(page).toHaveURL(/\/earth$/);

  await page.getByRole('button', { name: 'Назад' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('status')).toContainText('Солнечная система');
});

test('reaches Europa and Titan through the same controls', async ({ page }) => {
  await page.goto('/');

  await selectObject(page, 'Юпитер');
  await selectObject(page, 'Европа');
  await expect(page).toHaveURL(/\/jupiter\/europa$/);

  await page.getByRole('button', { name: 'Ко всей системе' }).click();
  await expect(page).toHaveURL(/\/$/);

  await selectObject(page, 'Сатурн');
  await selectObject(page, 'Титан');
  await expect(page).toHaveURL(/\/saturn\/titan$/);
});

test('opens a deep link directly at the body it names', async ({ page }) => {
  await page.goto('/jupiter/europa');

  await expect(page.getByRole('status')).toContainText('Изучение тела');
  if (test.info().project.name === 'mobile')
    await page.getByRole('button', { name: 'Карточка', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Европа' })).toBeVisible();
});

test('the browser back button behaves like zooming out', async ({ page }) => {
  await page.goto('/');

  await selectObject(page, 'Марс');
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
