import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
const baseURL = 'http://127.0.0.1:4174';
process.env.TEST_CODE ??= randomBytes(24).toString('base64url');
const chromium =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  forbidOnly: true,
  reporter: 'line',
  timeout: 60000,
  expect: { timeout: 8000 },
  webServer: {
    command:
      'VERCEL_ENV=production VERCEL_PROJECT_ID= NETLIFY=false npm run build && SPARKYS_TEST=1 PORT=4174 npm run preview',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120000,
  },
  use: {
    baseURL,
    locale: 'en-US',
    browserName: 'chromium',
    launchOptions: { executablePath: chromium },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
