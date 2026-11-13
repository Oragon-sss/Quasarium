import { test, expect } from '../e2e/fixtures';
import type { Page } from '@playwright/test';
async function open(page: Page) {
  const objects = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await objects.isVisible()) await objects.click();
  await page.getByRole('button', { name: 'Каталог спутников · 465', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Спутники Солнечной системы' })).toBeVisible();
}
const identity = (page: Page) =>
  page.locator('canvas').evaluate((c) =>
    JSON.parse((c as HTMLCanvasElement).dataset.bodies ?? '[]')
      .map((b: { id: string; uuid: string }) => `${b.id}:${b.uuid}`)
      .sort(),
  );
test('all465 catalogue identities have bounded pages, family/status filters, source records and no fabricated models', async ({
  page,
}, testInfo) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/earth/detail');
  await expect.poll(async () => (await identity(page)).length).toBe(201);
  const before = await identity(page);
  await open(page);
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('status')).toHaveText('Найдено: 465. Страница 1 из 19.');
  await expect(dialog.locator('.satellite-list li')).toHaveCount(25);
  await dialog.getByRole('button', { name: 'Следующая страница', exact: true }).click();
  await expect(dialog.getByRole('status')).toHaveText('Найдено: 465. Страница 2 из 19.');
  await dialog.getByRole('combobox', { name: 'Семейство', exact: true }).selectOption('saturn');
  await expect(dialog.getByRole('status')).toHaveText('Найдено: 293. Страница 1 из 12.');
  await dialog.getByRole('combobox', { name: 'Доступность', exact: true }).selectOption('catalogue');
  await expect(dialog.getByRole('status')).toHaveText('Найдено: 285. Страница 1 из 12.');
  const first = dialog.locator('.satellite-list button').first();
  const label = await first.locator('.satellite-row-name').innerText();
  await first.click();
  await expect(dialog.getByRole('heading', { name: label, exact: true })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Открыть модель', exact: true })).toHaveCount(0);
  await expect(dialog.getByRole('link', { name: /NASA\/JPL/ }).first()).toHaveAttribute(
    'href',
    /^https:\/\/(ssd|ssd-api)\.jpl\.nasa\.gov\//,
  );
  await expect(dialog.getByText(/положение в сцене для этой записи не задаётся/)).toBeVisible();
  await dialog.getByRole('button', { name: 'К списку спутников', exact: true }).click();
  await expect(dialog.getByRole('status')).toContainText('Найдено: 285.');
  await dialog.getByRole('combobox', { name: 'Семейство', exact: true }).selectOption('mercury');
  await expect(dialog.getByText(/В выбранном семействе нет подтверждённых спутников/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Сбросить фильтры', exact: true }).click();
  await dialog.getByRole('searchbox', { name: 'Имя или обозначение', exact: true }).fill('S/2010J1');
  await expect(dialog.getByRole('status')).not.toContainText('Найдено: 0.');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole('button', {
      name: testInfo.project.name === 'mobile' ? 'Объекты' : 'Каталог спутников · 465',
      exact: true,
    }),
  ).toBeFocused();
  await expect(page).toHaveURL(/\/earth\/detail$/);
  expect(await identity(page)).toEqual(before);
});
test('catalogue links reload, Back/Forward and modal keyboard preserve the underlying world', async ({
  page,
}, testInfo) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/saturn/detail');
  await expect.poll(async () => (await identity(page)).length).toBe(201);
  const before = await identity(page);
  const cameraBefore = await page.locator('canvas').getAttribute('data-camera');
  await open(page);
  await page.getByRole('combobox', { name: 'Семейство', exact: true }).selectOption('uranus');
  await page.getByRole('searchbox', { name: 'Имя или обозначение', exact: true }).fill('Умбриэль');
  await page.locator('.satellite-list button').click();
  await expect(page).toHaveURL(/moons=umbriel/);
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(() => window.__quasariumQA.engine.getState().focusedId)).toBe('saturn');
  expect(await page.locator('canvas').getAttribute('data-camera')).toBe(cameraBefore);
  for (let step = 0; step < 10; step++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('dialog[open]'))).toBe(true);
  }
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/saturn\/detail$/);
  expect(await identity(page)).toEqual(before);
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Умбриэль', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Умбриэль', exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('Уран');
  if (testInfo.project.name === 'mobile')
    await page.locator('html').evaluate((el) => {
      el.style.fontSize = '200%';
    });
  await page.waitForTimeout(250); // include layout/ResizeObserver updates after text resizing
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Открыть модель', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/uranus\/umbriel$/);
  await expect(page.getByRole('main')).toBeFocused();
  await page.goBack();
  await expect(
    page.getByRole('dialog').getByRole('heading', { name: 'Умбриэль', exact: true }),
  ).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/\/uranus\/umbriel$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/?moons=not-a-real-satellite');
  await expect(page.getByRole('heading', { name: 'Запись не найдена' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Открыть модель', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Закрыть каталог', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/?moons=all&moonPage=19');
  await expect(page.locator('.satellite-list li')).toHaveCount(15);
  await page.reload();
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText('Найдено: 465. Страница 19 из 19.');
  await page.goto('/saturn/detail?moons=umbriel');
  await page.getByRole('button', { name: 'К списку спутников', exact: true }).click();
  await expect(page.getByRole('searchbox', { name: 'Имя или обозначение', exact: true })).toBeFocused();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(() => window.__quasariumQA.engine.getState().focusedId)).toBe('saturn');
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('a catalogue-only record navigates to its real parent without adding a model', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/earth/detail?moons=saturn-s-2009-s1');
  await expect.poll(async () => (await identity(page)).length).toBe(201);
  const before = await identity(page);
  await expect(page.getByRole('button', { name: 'Открыть модель', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'К системе: Сатурн', exact: true }).click();
  await expect(page).toHaveURL(/\/saturn$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('main')).toBeFocused();
  expect(await identity(page)).toEqual(before);
  await page.goBack();
  await expect(page.getByRole('dialog').getByText('S/2009 S1', { exact: true }).first()).toBeVisible();
  await expect(page).toHaveURL(/moons=saturn-s-2009-s1/);
});
test('full satellite catalogue remains usable without WebGL and opens an active fallback body', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof original>
    ) {
      return String(args[0]).startsWith('webgl') ? null : original.apply(this, args);
    } as typeof original;
  });
  await page.goto('/?moons=europa');
  await expect(page.getByRole('heading', { name: 'Европа', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Открыть модель', exact: true }).click();
  await expect(page).toHaveURL(/\/jupiter\/europa$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
