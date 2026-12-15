import { expect, test, type Page } from '@playwright/test';
import { initialSchedule } from '../src/lib/schedule';

// Wait for the browser to paint both the initial HTML and the live result.
// An instantly mocked request can skip the loading frame and mask the shift.
async function painted(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
}

for (const [path, ready, unavailable] of [
  ['/events/month/', '.month'],
  ['/events/month/?date=2026-12-21#calendar', '.month'],
  ['/events/month/?date=2026-12-22#calendar', '.calendar-recovery', true],
  ['/event/?id=riverside-fireside-chat&date=2026-12-21', '#event-info'],
  ['/event/?id=open-na&date=2026-12-22', '#event-info'],
] as const) {
  test('A delayed schedule keeps the page stable on ' + path, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-20T06:00:00Z'));
    await page.addInitScript(() => {
      const values: number[] = [];
      const collect = (entries: PerformanceEntry[]) => {
        for (const entry of entries) {
          const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
          if (!shift.hadRecentInput) values.push(shift.value);
        }
      };
      const observer = new PerformanceObserver((list) => collect(list.getEntries()));
      observer.observe({ type: 'layout-shift', buffered: true });
      Object.assign(window, {
        initialShift: () => {
          collect(observer.takeRecords());
          return values.reduce((sum, value) => sum + value, 0);
        },
      });
    });
    for (const [width, height] of [
      [390, 844],
      [768, 1024],
      [1440, 900],
    ] as const) {
      // Reopening the same #calendar fragment otherwise reuses the previous document.
      await page.goto('about:blank');
      await page.setViewportSize({ width, height });
      const pending = Promise.withResolvers<void>();
      await page.route(
        '**/api/site/?action=calendar',
        async (route) => {
          await pending.promise;
          if (unavailable) await route.fulfill({ status: 502, json: {} });
          else await route.fulfill({ json: { series: initialSchedule } });
        },
        { times: 1 },
      );
      try {
        await page.goto(path);
        await expect(page.locator('.loading-label')).toBeVisible();
        await painted(page);
      } finally {
        pending.resolve();
      }
      await expect(page.locator(ready)).toBeVisible();
      if (unavailable) {
        await expect(page.locator('.calendar-recovery a[href^="tel:"]')).toBeInViewport();
        await expect(page.locator('.calendar-recovery a[href="/events/list/#calendar"]')).toBeVisible();
      }
      await expect(page.locator('.loading-label')).toHaveCount(0);
      await painted(page);
      const shift = await page.evaluate(() =>
        (window as typeof window & { initialShift(): number }).initialShift(),
      );
      expect(shift, 'Load shifts at ' + width + 'px').toBeLessThan(0.1);
    }
  });
}

test('Without scripts, the monthly page and meeting details offer real alternatives immediately', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  for (const path of ['/events/month/', '/event/?id=open-na&date=2026-12-22']) {
    await page.goto(path);
    await expect(page.locator('.loading-label')).toBeHidden();
    const note = page.locator('main .note').first();
    await expect(note.locator('a[href="/events/list/#calendar"]')).toBeVisible();
    await expect(note.locator('a[href="tel:+19513241032"]')).toBeVisible();
  }
  await page.close();
});
