import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT || 3100);
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  reporter: 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
  ],
  webServer: {
    command: `rm -rf .data-test && NEXT_PUBLIC_SUPABASE_URL="" NEXT_PUBLIC_SUPABASE_ANON_KEY="" NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="" SUPABASE_SERVICE_ROLE_KEY="" ASTRA_DATA_DIR=.data-test ASTRA_TEST_BOOTSTRAP=1 PORT=${PORT} npm run start`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
