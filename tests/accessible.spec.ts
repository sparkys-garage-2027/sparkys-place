import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Wait for the real schedule and forms so axe never scans a loading placeholder.
const routes: [path: string, ready?: string][] = [
  ['/', '#upcoming article, #upcoming .empty'],
  ['/about/'],
  ['/events/month/?date=2026-12-15', '#calendar-content .day-link'],
  ['/events/list/?date=2026-12-15', '#calendar-content article, #calendar-content .empty'],
  ['/past-events/', '#past-events summary'],
  ['/event/bingo-night/'],
  ['/resources/'],
  ['/jobs/'],
  ['/donations/'],
  ['/contact/'],
  ['/privacy/'],
  ['/admin/', '#credentials input[name="password"]'],
];

async function checkWidth(page: Page, width: number) {
  await page.setViewportSize({ width, height: 850 });
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready;
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(overflow, `Horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
}

async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const problems = violations.map(({ id, help, nodes }) => ({
    id,
    help,
    targets: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }));
  expect(problems, `axe findings at ${page.viewportSize()?.width}px`).toEqual([]);
}

for (const [path, ready] of routes) {
  test(`Accessible and responsive layout on ${path}`, async ({ page }) => {
    if (path === '/admin/') {
      // Test sign-in independently of whether the shared fixture still needs first-time setup.
      await page.route('**/api/site/?action=session', (route) =>
        route.fulfill({ json: { signedIn: false, setup: false, provider: 'owner' } }),
      );
    }
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    if (ready) await expect(page.locator(ready).first()).toBeVisible();
    const heading = page.getByRole('main').getByRole('heading', { level: 1 });
    await expect(heading).toBeVisible();
    await expect(heading).not.toContainText('&amp;');

    for (const width of [320, 1366]) {
      await checkWidth(page, width);
      await checkAccessibility(page);
    }
  });
}

test('The skip link moves keyboard navigation into the main content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: /skip to content/i })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('main').getByRole('link').first()).toBeFocused();
});

test('The mobile menu supports keyboard traversal, Escape and focus return', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: /navigation/i });
  const menu = page.getByRole('navigation', { name: 'Main' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(menu.getByRole('link').first()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('link').nth(1)).toBeFocused();
  await checkAccessibility(page);
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
});

test('Navigation fits with WCAG 1.4.12 text spacing overrides', async ({ page }) => {
  await page.goto('/');
  // Serve a test-only stylesheet from this origin so production CSP stays in force.
  await page.route('**/text-spacing.css', (route) =>
    route.fulfill({
      contentType: 'text/css',
      body: `* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }
              p { margin-bottom: 2em !important }`,
    }),
  );
  await page.addStyleTag({ url: '/text-spacing.css' });
  expect(
    await page
      .locator('h1')
      .first()
      .evaluate((el) => getComputedStyle(el).letterSpacing),
  ).not.toBe('normal');
  for (const width of [320, 390, 1101, 1366]) {
    await checkWidth(page, width);
    await expect(page.getByRole('banner').getByRole('link', { name: /donate/i })).toBeInViewport({
      ratio: 1,
    });
  }
});

test('The phone glyph follows the visitor’s system link color in high contrast', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ forcedColors: 'active', colorScheme });
    await page.goto('/');
    const glyph = page.locator('.nav-phone svg');
    await expect(glyph).toBeInViewport();
    const [stroke, link] = await glyph.evaluate((svg) => [
      getComputedStyle(svg).stroke,
      getComputedStyle(svg.closest('a')!).color,
    ]);
    expect(stroke).toBe(link);
  }
});
