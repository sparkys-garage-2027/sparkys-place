import { expect, test } from '@playwright/test';

test('A first-time visitor can identify the next group and go straight to meetings', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-15T19:45:00-08:00'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const next = page.locator('.soonest');
  await expect(next).toContainText('Full Throttle Recovery Group');
  await expect(next).toContainText('Suite 10-E');
  await expect(next).toHaveAccessibleName(/Suite 10-E\s*Full Throttle Recovery Group.*Pacific time/);
  await expect(next).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.hero .btn').first()).toHaveText('Find a meeting');
  const entries = page.locator('#upcoming article');
  await expect(entries).toHaveCount(4);
  await expect(entries.filter({ hasText: 'NA Book Study' })).toHaveCount(1);
  await expect(entries.filter({ hasText: 'Riverside Fireside Chat' })).toContainText('Suite 10-E');
  const first = await entries.first().boundingBox();
  expect(first!.y).toBeLessThan(1.25 * page.viewportSize()!.height);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(entries.first().locator('.meeting-action')).toBeVisible();
    const suites = await entries.locator('.meeting-where').evaluateAll((lines) =>
      lines.map((line) => {
        const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
        for (let piece = walker.nextNode(); piece; piece = walker.nextNode()) {
          const match = piece.textContent?.match(/Suite 10-[CE]/);
          if (match?.index === undefined) continue;
          const r = document.createRange();
          r.setStart(piece, match.index);
          r.setEnd(piece, match.index + match[0].length);
          return r.getClientRects().length;
        }
        return 0;
      }),
    );
    expect(suites, 'Keep each room number on one line').toEqual([1, 1, 1, 1]);
    expect(
      await entries.evaluateAll((rows) =>
        rows.some((row) =>
          [...row.querySelectorAll('p')].some((text) => text.scrollHeight > text.clientHeight + 2),
        ),
      ),
      'No meeting information is clipped',
    ).toBe(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.locator('#next-date').click();
  await expect(page.locator('#event-description a[href="tel:+19513241032"]')).toHaveText('951-324-1032');
});

test('A meeting rolls off an open homepage at its local end time', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-20T04:59:50Z') });
  await page.goto('/');
  await expect(page.locator('#next-date')).toContainText('Sat, Dec 19');
  await page.locator('#upcoming h3 a').first().focus();
  await page.clock.fastForward(15000);
  await expect(page.locator('#meetings-title')).toBeFocused();
  await expect(page.locator('#upcoming-status')).toHaveText('Upcoming meetings updated.');
  await expect(page.locator('#next-date')).toContainText('Mon, Dec 21');
  await expect(page.locator('.soonest')).toContainText('Suite 10-E');
  await expect(page.locator('#upcoming h3').first()).toContainText('Riverside Fireside Chat');
});

test('The small-screen menu opens even if the JavaScript bundle fails to load', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.route('**/*.js', (route) => route.abort());
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  if (!(await nav.isVisible())) await page.getByRole('button', { name: 'Open navigation' }).click();
  await expect(nav).toBeVisible();
  await nav.getByRole('link', { name: 'Meetings & events' }).click();
  await expect(page).toHaveURL(/events\/list\/#calendar$/);
  await expect(page.locator('.server-event').first()).toBeVisible();
});

test('Visitors can tell the two NA groups, AA and open recovery apart before opening a flyer', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-15T10:00:00-08:00'));
  await page.goto('/');
  const meetings = page.locator('#upcoming article');
  for (const [name, type] of [
    ['Full Throttle Recovery Group', 'Open NA'],
    ['NA Book Study', 'Open NA'],
    ['Riverside Fireside Chat', 'Open AA'],
    ['Share Your Disease', 'All recovery'],
  ] as const) {
    await expect(meetings.filter({ hasText: name })).toContainText(type);
  }
});

test('The full row leads to details and the separate flyer opens the correct document', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-15T10:00:00-08:00'));
  await page.goto('/');
  const row = page.locator('#upcoming article').first();
  await row.scrollIntoViewIfNeeded();
  const box = await row.locator('.meeting-action').boundingBox();
  await page.mouse.click(box!.x + 20, box!.y + 15);
  await expect(page.locator('#event-title')).toHaveText('Full Throttle Recovery Group');
  await page.goBack();
  await expect(row.locator('.flyer-link')).toHaveAttribute('href', '/flyers/tuesday.pdf');
  await expect(row.locator('.flyer-link')).toHaveAttribute('target', '_blank');
  await row.locator('.flyer-link').click({ trial: true });
});

test('An open list removes an ended meeting while a specific date keeps it as past', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-20T04:59:50Z') });
  await page.goto('/events/list/');
  const first = page.locator('.meeting').first();
  await expect(first).toContainText('Share Your Disease');
  await page.clock.fastForward(15000);
  await expect(first).toContainText('Riverside Fireside Chat');
  await page.goto('/events/day/?date=2026-12-19');
  await expect(first).toContainText('Past');
  await expect(first).toContainText('Share Your Disease');
});

test('Skip to content lands on main and the next Tab reaches Find a meeting', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('a.skip[href="#content"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Find a meeting', exact: true }).first()).toBeFocused();
});

test('The mobile calendar menu leads with upcoming dates and still offers Month', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-15T19:45:00-08:00'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Meetings & events' })
    .click();
  await expect(page).toHaveURL(/events\/list\/#calendar$/);
  const first = page.locator('#calendar-content article.meeting').first();
  await expect(first).toContainText('Full Throttle Recovery Group');
  await expect(first).toBeInViewport();
  await expect(page.locator('#calendar-content .past')).toHaveCount(0);
  await expect(page.locator('#main-menu [aria-current]')).toHaveText('Meetings & events');
  await page.locator('a[data-switch="month"]').click();
  await expect(page.locator('#calendar')).toHaveAttribute('data-view', 'month');
});

test('Returning to the same meetings keeps focus and avoids a repeated live announcement', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-15T10:00:00-08:00'));
  await page.goto('/');
  const first = page.locator('#upcoming h3 a').first();
  await first.focus();
  await expect(page.locator('#upcoming')).not.toHaveAttribute('aria-live');
  const status = page.locator('#upcoming-status[role=status]');
  await expect(status).toBeEmpty();
  const refresh = async () => {
    const refreshed = page.waitForResponse((r) => r.url().includes('action=calendar'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const response = await refreshed;
    // Only successful schedule responses are read by the page.
    if (response.ok()) await response.finished();
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    );
  };
  await refresh();
  await expect(first).toBeFocused();
  await expect(status).toBeEmpty();
  await page.route('**/*action=calendar', (route) => route.fulfill({ status: 503, body: '' }));
  await refresh();
  await expect(status).toContainText('Could not refresh');
  await expect(page.locator('#meetings-title')).toBeFocused();
  await page.unroute('**/*action=calendar');
  await refresh();
  await expect(status).toHaveText('Upcoming meetings updated.');
  await expect(first).toContainText('Full Throttle Recovery Group');
});
