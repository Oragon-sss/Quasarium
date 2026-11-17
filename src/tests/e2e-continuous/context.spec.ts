import { test, expect } from '../e2e/fixtures';
import type { Page } from '@playwright/test';

async function choose(page: Page, name: string) {
  const opener = page.getByRole('button', { name: 'Объекты', exact: true });
  if (await opener.isVisible()) await opener.click();
  await page
    .getByRole('navigation', { name: 'Навигация по объектам' })
    .getByRole('button', { name, exact: true })
    .click();
}

test('real context loss keeps the atlas usable and restores the same world twice', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/earth/detail');
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /"id":"earth"/);
  await page.getByRole('button', { name: 'Пауза орбит', exact: true }).click();
  const canvas = await page.locator('canvas').elementHandle();
  const identity = () =>
    page
      .locator('canvas')
      .evaluate((element) =>
        (JSON.parse((element as HTMLCanvasElement).dataset.bodies!) as Array<{ id: string; uuid: string }>)
          .map(({ id, uuid }) => ({ id, uuid }))
          .sort((a, b) => a.id.localeCompare(b.id)),
      );
  const first = await identity();
  expect(first).toHaveLength(41);
  for (const [name, route] of [
    ['Европа', '/jupiter/europa'],
    ['Титан', '/saturn/titan'],
  ]) {
    await page.locator('canvas').evaluate((element) => {
      const gl = (element as HTMLCanvasElement).getContext('webgl2')!;
      const extension = gl.getExtension('WEBGL_lose_context');
      if (!extension) throw new Error('Actual context-loss extension is required');
      Object.assign(element, { __testRestore: () => extension.restoreContext() });
      extension.loseContext();
    });
    await expect(page.getByRole('alert')).toContainText('Графический контекст потерян');
    await expect(page.getByRole('button', { name: 'Перезагрузить страницу' })).toBeVisible();
    await choose(page, name!);
    await expect(page).toHaveURL(new RegExp(route! + '$'));
    await expect
      .poll(() => page.evaluate(() => window.__quasariumQA.useEngineStore.getState().isTransitioning))
      .toBe(false);
    const card = page.getByRole('button', { name: 'Карточка', exact: true });
    if (await card.isVisible()) await card.click();
    await expect(page.getByRole('complementary', { name: 'Карточка объекта' })).toContainText('Источники');
    if (await card.isVisible())
      await page.getByRole('button', { name: 'Закрыть карточку', exact: true }).click();
    await page
      .locator('canvas')
      .evaluate((element) => (element as HTMLCanvasElement & { __testRestore: () => void }).__testRestore());
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect
      .poll(() =>
        page
          .locator('canvas')
          .evaluate((element) => (element as HTMLCanvasElement).getContext('webgl2')!.isContextLost()),
      )
      .toBe(false);
    await page.waitForTimeout(1500);
    expect(await identity()).toEqual(first);
    expect(await canvas!.evaluate((element) => element === document.querySelector('canvas'))).toBe(true);
    await expect(page.getByRole('button', { name: 'Продолжить орбиты', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  }
  expect(errors).toEqual([]);
});

test('the recovery reload button is clickable above the actual footer and keeps the route', async ({
  page,
}) => {
  await page.goto('/saturn/titan');
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /"id":"titan"/);
  await page.locator('canvas').evaluate((element) => {
    const extension = (element as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context');
    if (!extension) throw new Error('Actual context-loss extension is required');
    extension.loseContext();
  });
  await expect(page.getByRole('alert')).toContainText('Графический контекст потерян');
  await page.getByRole('button', { name: 'Перезагрузить страницу' }).click();
  await expect(page).toHaveURL(/\/saturn\/titan$/);
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /"id":"titan"/);
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('all families remain reachable when WebGL cannot be created', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof original>
    ) {
      return String(args[0]).startsWith('webgl') ? null : original.apply(this, args);
    } as typeof original;
  });
  await page.goto('/atlas');
  await expect(page.getByRole('alert')).toContainText('браузер не поддерживает WebGL');
  for (const [name, route] of [
    ['Фобос', '/mars/phobos'],
    ['Европа', '/jupiter/europa'],
    ['Титан', '/saturn/titan'],
    ['Оберон', '/uranus/oberon'],
    ['Тритон', '/neptune/triton'],
  ]) {
    await choose(page, name!);
    await expect(page).toHaveURL(new RegExp(route! + '$'));
  }
  await expect(page.locator('canvas')).toHaveCount(0);
});
