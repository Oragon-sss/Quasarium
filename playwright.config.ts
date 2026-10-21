import { defineConfig, devices, type ReporterDescription } from '@playwright/test';

const reporter: ReporterDescription[] = process.env.CI
  ? [['github'], ['html', { open: 'never' }]]
  : [['list']];

/**
 * Visual regression needs a fixed environment, otherwise golden screenshots
 * drift for reasons that have nothing to do with the code. Viewport, scale
 * factor and animation handling are pinned here on purpose.
 */
export default defineConfig({
  // Continuous atlas: all eight planets and the current featured-moon catalogue.
  // Historical scene-switching journeys are not silently reported as coverage.
  testDir: './src/tests/e2e-continuous',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Spread rather than `undefined`: exactOptionalPropertyTypes rejects an
  // explicit undefined where the option means "let Playwright decide".
  ...(process.env.CI ? { workers: 1 } : {}),
  reporter,

  use: {
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.01,
      animations: 'disabled',
    },
  },

  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 5'] },
    },
  ],

  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
