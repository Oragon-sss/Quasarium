import { chromium, test as base, expect } from '@playwright/test';

type NoAdditionalFixtures = Record<never, never>;

// Optional local transport for Edge versions that terminate the legacy pipe
// launcher. CI retains normal bundled Chromium and every test assertion.
export const test: typeof base = process.env.PLAYWRIGHT_CDP_URL
  ? base.extend<NoAdditionalFixtures, NoAdditionalFixtures>({
      browser: [
        async ({ browserName: _browserName }, use) => {
          const browser = await chromium.connectOverCDP(process.env.PLAYWRIGHT_CDP_URL!);
          try {
            await use(browser);
          } finally {
            await browser.close(); // Disconnect from the externally owned browser.
          }
        },
        { scope: 'worker' },
      ],
    })
  : base;

export { expect };
