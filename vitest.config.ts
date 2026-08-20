import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const resolvePath = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const alias = {
  '@core': resolvePath('./src/core'),
  '@data': resolvePath('./src/data'),
  '@visual': resolvePath('./src/visual'),
  '@components': resolvePath('./src/components'),
  '@app': resolvePath('./src/app'),
  '@styles': resolvePath('./src/styles'),
  '@tests': resolvePath('./src/tests'),
};

/**
 * Two projects, deliberately separated:
 *
 *   unit        pure logic, node environment, no DOM, fast
 *   integration components against a DOM, jsdom, testing-library matchers
 *
 * Keeping them apart means a broken DOM setup can never silently disable the
 * pure-logic tests, which are the ones guarding the engine invariants.
 */
export default defineConfig({
  test: {
    globals: true,
    projects: [
      {
        plugins: [react()],
        resolve: { alias },
        test: {
          name: 'unit',
          globals: true,
          environment: 'node',
          include: ['src/tests/unit/**/*.test.ts'],
        },
      },
      {
        plugins: [react()],
        resolve: { alias },
        test: {
          name: 'integration',
          globals: true,
          environment: 'jsdom',
          setupFiles: ['./src/tests/setup.ts'],
          include: ['src/tests/integration/**/*.test.{ts,tsx}'],
        },
      },
    ],
  },
});
