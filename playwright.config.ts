import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
const baseURL = 'http://127.0.0.1:4174';
process.env.TEST_CODE ??= randomBytes(24).toString('base64url');
const chromium =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
// Keep stateful setup, full-page layout scans and axe on Chromium. The same visitor
// and staff journeys also run against the native Firefox and WebKit engines.
const shared = [
  '**/independent.spec.ts',
  '**/calendar-ui*.spec.ts',
  '**/visitor-*.spec.ts',
  '**/first-visit.spec.ts',
  '**/staff-privacy.spec.ts',
  '**/crisis-support.spec.ts',
];
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: { executablePath: chromium } } },
    { name: 'firefox', testMatch: shared, use: { browserName: 'firefox' } },
    { name: 'webkit', testMatch: shared, use: { browserName: 'webkit' } },
  ],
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
    timezoneId: 'America/Los_Angeles',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
