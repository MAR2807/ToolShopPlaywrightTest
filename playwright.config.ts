import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

const apiOptions = {
  baseURL: process.env.API_BASE_URL || 'http://localhost:8091',
  extraHTTPHeaders: { Accept: 'application/json' },
};

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:4200',
    testIdAttribute: 'data-test',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'preflight',
      testMatch: 'preflight/products.spec.ts',
      use: apiOptions,
      timeout: 10000,
    },
    { name: 'api', testMatch: 'api/**/*.spec.ts', use: apiOptions },
    {
      name: 'catalog',
      dependencies: ['preflight'],
      testMatch: 'catalog/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], storageState: { cookies: [], origins: [] } },
    },
    {
      name: 'checkout',
      dependencies: ['preflight'],
      testMatch: 'checkout/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], storageState: { cookies: [], origins: [] } },
    },
    { name: 'setup', testMatch: /auth\.setup\.ts/, dependencies: ['preflight'] },
    {
      name: 'admin',
      testMatch: 'admin/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], storageState: 'playwright/.auth/admin.json' },
      dependencies: ['setup'],
    },
    {
      name: 'customer',
      testMatch: 'customer/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], storageState: 'playwright/.auth/customer.json' },
      dependencies: ['setup'],
    },

    {
      name: 'auth',
      testMatch: 'auth/**/*.spec.ts',
      dependencies: ['preflight'],
      use: { ...devices['Desktop Chrome'], storageState: { cookies: [], origins: [] } },
    },
  ],
});
