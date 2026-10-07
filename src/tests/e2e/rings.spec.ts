import { test, expect } from '@playwright/test';

for (const [body, style] of [
  ['saturn', 1],
  ['uranus', 2],
] as const) {
  test(`lights the artistic rings of ${body} and discloses their limits`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${body}/detail`);
    await expect
      .poll(
        async () =>
          page
            .locator('canvas')
            .evaluate((canvas) => JSON.parse((canvas as HTMLCanvasElement).dataset.rings ?? '[]')[0]),
        { timeout: 15000 },
      )
      .toMatchObject({ body, style, inspectionLight: true });
    if (test.info().project.name === 'mobile')
      await page.getByRole('button', { name: 'Карточка', exact: true }).click();
    await expect(page.getByText(/Кольца: художественный профиль, не измеренная карта/)).toBeVisible();
    if (test.info().project.name === 'mobile')
      await page.getByRole('button', { name: 'Закрыть карточку', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Учебный свет' }).uncheck();
    await expect
      .poll(async () =>
        page
          .locator('canvas')
          .evaluate(
            (canvas) => JSON.parse((canvas as HTMLCanvasElement).dataset.rings ?? '[]')[0]?.inspectionLight,
          ),
      )
      .toBe(false);
    await page.getByRole('button', { name: 'Назад', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${body}$`));
    expect(errors).toEqual([]);
  });
}
