import { chromium, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const directory = 'docs/reports/codex/stage-04-search';
mkdirSync(directory, { recursive: true });
const browser = await chromium.connectOverCDP('http://127.0.0.1:9335');
const errors = [];
const measurements = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 960 }, reducedMotion: 'reduce' });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    const openSearch = async () => {
      const input = page.getByRole('searchbox', { name: 'Найти объект' });
      if (!(await input.isVisible())) await page.getByRole('button', { name: 'Объекты', exact: true }).click();
      return input;
    };
    await page.goto('http://127.0.0.1:5173/');
    let input = await openSearch();
    await input.fill('  EUROPA  ');
    const europa = page.getByRole('button', { name: 'Европа Спутник · Юпитер' });
    await expect(europa).toBeVisible();
    await page.screenshot({ path: `${directory}/search-${width}.png` });
    await europa.focus();
    // A scene hover must not intercept native button activation.
    await page.evaluate(() => window.__quasariumQA.useEngineStore.getState().setHovered('saturn'));
    await europa.press('Enter');
    await expect(page).toHaveURL(/\/jupiter\/europa$/);
    await expect(page.getByRole('main')).toBeFocused();
    await page.reload();
    await expect(page.getByRole('status')).toContainText('Изучение тела');
    await page.getByRole('button', { name: 'Назад', exact: true }).click();
    await expect(page).toHaveURL(/\/jupiter$/);
    input = await openSearch();
    await input.fill('нет такого тела');
    await expect(page.getByText(/Ничего не найдено/)).toBeVisible();
    await page.getByRole('button', { name: 'Очистить поиск' }).click();
    await expect(input).toBeFocused();
    await input.fill('Земля');
    await page.getByRole('button', { name: 'Земля Планета' }).click();
    await expect(page).toHaveURL(/\/earth$/);
    await page.getByRole('button', { name: 'Рассмотреть планету', exact: true }).click();
    input = await openSearch();
    await input.fill('sun');
    await page.getByRole('button', { name: 'Солнце Звезда' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('status')).toContainText('Солнце · изучение');
    await page.getByRole('button', { name: 'Ко всей системе', exact: true }).click();
    await page.waitForTimeout(1500);
    const state = await page.locator('canvas').evaluate(canvas => ({
      healthy: !!canvas.getContext('webgl2') && !canvas.getContext('webgl2').isContextLost(),
      overflow: document.documentElement.scrollWidth > innerWidth,
      renderer: canvas.dataset.renderer,
    }));
    if (!state.healthy || state.overflow) throw new Error(`Unhealthy scene at ${width}`);
    measurements.push({ width, ...state });
    await page.close();
  }
} finally { await browser.close(); }
writeFileSync(`${directory}/measurements.json`, JSON.stringify({ measurements, errors }, null, 2) + '\n');
if (errors.length) throw new Error(errors.join('\n'));
console.log(JSON.stringify({ measurements, errors }, null, 2));
