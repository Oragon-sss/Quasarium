import { test, expect } from './fixtures';
import type { Page } from '@playwright/test';
import type { engine as Engine, useEngineStore as Store } from '@core/engine/engineStore';

declare global {
  interface Window {
    __quasariumQA: { engine: typeof Engine; useEngineStore: typeof Store };
  }
}
async function ready(page: Page, route: string) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(route);
  await expect(page.locator('canvas')).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.__quasariumQA.useEngineStore.getState().hasRenderer))
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => window.__quasariumQA.useEngineStore.getState().isTransitioning))
    .toBe(false);
}
async function wheelAtCentre(page: Page, delta: number, times: number, stopRoute?: string) {
  const rect = await page.locator('canvas').boundingBox();
  const footer = await page.locator('.app-scene-footer').boundingBox();
  const status = await page.getByRole('status').boundingBox();
  // Canvas extends under the overlays. Use the centre of the *visible* scene.
  const top = status!.y + status!.height;
  await page.mouse.move(rect!.x + rect!.width / 2, (top + footer!.y) / 2);
  for (let i = 0; i < times; i++) {
    if (stopRoute && new URL(page.url()).pathname === stopRoute) return;
    await page.mouse.wheel(0, delta);
    await page.waitForTimeout(40);
  }
}

async function wheelToRoute(page: Page, delta: number, route: string) {
  // Mobile emulation can scale wheel deltas; assert the result, not a device's notch count.
  // Resolve layout once per burst, not three remote layout queries per wheel event.
  await wheelAtCentre(page, delta, 30, route);
  await expect(page).toHaveURL(new RegExp(`${route.replaceAll('/', '\\/')}$`));
  // URL updates before the new camera commits. Input is intentionally blocked
  // during that transition; wait for its actual completion, not a guessed delay.
  await expect
    .poll(() => page.evaluate(() => window.__quasariumQA.useEngineStore.getState().isTransitioning))
    .toBe(false);
}

test('drags without selecting a body and resets the view without navigating', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page, '/earth/detail');
  const rect = await page.locator('canvas').boundingBox();
  const x = rect!.x + rect!.width / 2,
    y = rect!.y + rect!.height / 2;
  await expect(page.locator('canvas')).toHaveAttribute('data-camera', /position/);
  const before = await page.locator('canvas').getAttribute('data-camera');
  const bodyBefore = await page
    .locator('canvas')
    .evaluate(
      (canvas) => JSON.parse((canvas as HTMLCanvasElement).dataset.bodies!)[0] as { x: number; y: number },
    );
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y - 40, { steps: 12 });
  await page.mouse.up();
  await expect
    .poll(() => page.evaluate(() => Math.abs(window.__quasariumQA.useEngineStore.getState().view.azimuth)))
    .toBeGreaterThan(0.1);
  await expect(page).toHaveURL(/\/earth\/detail$/);
  await expect.poll(() => page.locator('canvas').getAttribute('data-camera')).not.toBe(before);
  const bodyAfter = await page
    .locator('canvas')
    .evaluate(
      (canvas) => JSON.parse((canvas as HTMLCanvasElement).dataset.bodies!)[0] as { x: number; y: number },
    );
  expect(Math.hypot(bodyAfter.x - bodyBefore.x, bodyAfter.y - bodyBefore.y)).toBeLessThan(2);
  await page.getByRole('button', { name: 'Сбросить ракурс', exact: true }).click();
  expect(await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().view.zoom)).toBe(1);
  expect(await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().view.azimuth)).toBe(0);
  await expect(page).toHaveURL(/\/earth\/detail$/);
  expect(errors).toEqual([]);
});

test('wheel picks a planet in the overview rather than entering a random body', async ({ page }) => {
  test.setTimeout(90_000);
  await ready(page, '/');
  await expect(page.locator('canvas')).toHaveAttribute('data-bodies', /earth/);
  const rect = await page.locator('canvas').boundingBox();
  const earth = await page.locator('canvas').evaluate((canvas) => {
    const bodies = JSON.parse((canvas as HTMLCanvasElement).dataset.bodies!) as Array<{
      id: string;
      x: number;
      y: number;
    }>;
    return bodies.find((body) => body.id === 'earth')!;
  });
  await page.mouse.move(rect!.x + earth.x, rect!.y + earth.y);
  for (let i = 0; i < 30 && new URL(page.url()).pathname === '/'; i++) {
    await page.mouse.wheel(0, -120);
    // A slow user/renderer must not reacquire another body as its projection moves.
    await page.waitForTimeout(450);
  }
  await expect(page).toHaveURL(/\/earth$/);
});

test('touch drag and pinch drive the camera through canvas pointer events', async ({ page }) => {
  await ready(page, '/earth/detail');
  const rect = await page.locator('canvas').boundingBox();
  const x = rect!.x + rect!.width / 2,
    y = rect!.y + rect!.height / 2;
  const session = await page.context().newCDPSession(page);
  const touch = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    points: Array<{ x: number; y: number; id: number }>,
  ) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await touch('touchStart', [{ x, y, id: 0 }]);
  await touch('touchMove', [{ x: x + 60, y: y - 20, id: 0 }]);
  await touch('touchEnd', []);
  expect(
    Math.abs(await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().view.azimuth)),
  ).toBeGreaterThan(0.1);
  await touch('touchStart', [
    { x: x - 35, y, id: 0 },
    { x: x + 35, y, id: 1 },
  ]);
  await touch('touchMove', [
    { x: x - 55, y, id: 0 },
    { x: x + 55, y, id: 1 },
  ]);
  await touch('touchEnd', []);
  expect(await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().view.zoom)).toBeLessThan(1);
  await expect(page).toHaveURL(/\/earth\/detail$/);
  await session.detach();
});

test('wheel moves from detail to its group and overview without skipping a plan', async ({ page }) => {
  // CI SwiftShader runs this multi-plan mobile interaction much slower than a GPU.
  // Keep every route assertion and event limit; only allow the full scenario to finish.
  test.setTimeout(90_000);
  await ready(page, '/earth/moon');
  await wheelToRoute(page, 120, '/earth');
  await expect(page).toHaveURL(/\/earth$/);
  await page.waitForTimeout(550);
  await wheelToRoute(page, 120, '/');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('status')).toContainText('Солнечная система');
});

test('wheel enters the focused planet and respects the safe close-up limit', async ({ page }) => {
  test.setTimeout(90_000);
  await ready(page, '/earth');
  await wheelToRoute(page, -120, '/earth/detail');
  await expect(page).toHaveURL(/\/earth\/detail$/);
  await page.waitForTimeout(550);
  await wheelAtCentre(page, -120, 12);
  await expect(page).toHaveURL(/\/earth\/detail$/);
  expect(await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().view.zoom)).toBe(0.72);
  await page.reload();
  await expect(page).toHaveURL(/\/earth\/detail$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/earth$/);
});

test('wheel over panels does not zoom the scene and Ctrl+wheel is not captured', async ({ page }) => {
  await ready(page, '/earth/detail');
  const result = await page.locator('canvas').evaluate((canvas) => {
    const event = new WheelEvent('wheel', { deltaY: 120, ctrlKey: true, cancelable: true, bubbles: true });
    canvas.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(result).toBe(false);
  await page.getByLabel('Карточка объекта').dispatchEvent('wheel', { deltaY: 120, bubbles: true });
  expect(await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().view.zoom)).toBe(1);
});
