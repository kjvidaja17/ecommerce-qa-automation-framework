import { defineConfig } from '@playwright/test';

const saleorApiUrl =
  process.env.SALEOR_API_URL ?? 'http://localhost:8000';

const storefrontUrl =
  process.env.SALEOR_STOREFRONT_URL ?? 'http://localhost:3000';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  timeout: 30_000,

  expect: {
    timeout: 5_000,
  },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],

  outputDir: 'test-results',

  projects: [
    {
      name: 'api',
      testMatch: '**/api/**/*.spec.ts',
      use: {
        baseURL: saleorApiUrl,
        extraHTTPHeaders: {
          accept: 'application/json',
        },
      },
    },
    {
      name: 'ui',
      testMatch: '**/ui/**/*.spec.ts',
      use: {
        baseURL: storefrontUrl,
        browserName: 'chromium',
        channel: 'msedge',
      },
    },
  ],
});
