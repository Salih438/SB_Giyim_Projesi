import { defineConfig, devices } from '@playwright/test';

const localDatabase = process.env.E2E_LOCAL_DB === '1';

/**
 * Playwright e2e test configuration.
 * Tests live in tests/e2e and run against the Next.js dev server.
 * The webServer block auto-starts `npm run dev` before tests begin.
 */
export default defineConfig({
  testDir: './tests/e2e',
  testIgnore: localDatabase ? undefined : '**/*.local.spec.ts',
  fullyParallel: true,
  workers: process.env['CI'] ? 1 : 2,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  reporter: [['html', { outputFolder: 'playwright-report' }]],

  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !localDatabase && !process.env['CI'],
    timeout: 120 * 1000,
  },
});
