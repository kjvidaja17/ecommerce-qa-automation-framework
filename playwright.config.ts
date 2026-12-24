import { defineConfig } from '@playwright/test';

const saleorApiUrl =
  process.env.SALEOR_API_URL ?? 'http://localhost:8000';

const storefrontUrl =
  process.env.SALEOR_STOREFRONT_URL ?? 'http://localhost:3000';

const uiTestMatch = '**/ui/**/*.spec.ts';

const uiProjectOptions = {
  testMatch: uiTestMatch,
  use: {
    baseURL: storefrontUrl,
    browserName: 'chromium' as const,
  },
};

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,

  timeout: 30_000,

  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  expect: {
    timeout: 5_000,
  },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-report.json' }],
  ],

  outputDir: 'test-results',

  projects: [
    {
      name: 'integration',
      testMatch: '**/integration/**/*.spec.ts',
      use: {
        baseURL: storefrontUrl,
        browserName: 'chromium',
      },
    },
    {
      name: 'db',
      testMatch: '**/db/**/*.spec.ts',
      use: {
        browserName: 'chromium',
      },
    },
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
      ...uiProjectOptions,
      use: {
        ...uiProjectOptions.use,
        channel: 'msedge',
      },
    },
    {
      name: 'ui-chromium',
      ...uiProjectOptions,
    },
    {
      name: 'ui-firefox',
      ...uiProjectOptions,
      use: {
        ...uiProjectOptions.use,
        browserName: 'firefox',
      },
    },
    {
      name: 'ui-webkit',
      ...uiProjectOptions,
      use: {
        ...uiProjectOptions.use,
        browserName: 'webkit',
      },
    },
  ],
});
