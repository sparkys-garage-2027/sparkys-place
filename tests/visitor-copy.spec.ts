import { test, expect } from '@playwright/test';
import { site } from '../src/data/site';

test('The after-hours number reads as part of a sentence on both help pages', async ({ page }) => {
  for (const path of ['/contact/', '/resources/']) {
    await page.goto(path);
    const help = page.locator('main p').filter({ hasText: 'Riverside County CARES Line' });
    await expect(help).toContainText('Riverside County CARES Line at 800-499-3008');
    await expect(help.getByRole('link', { name: '800-499-3008' })).toHaveAttribute(
      'href',
      'tel:+18004993008',
    );
  }
});

test('The donation link describes who receives the extra tip and how to decline it', async ({ page }) => {
  await page.goto('/donations/');
  const give = page.getByRole('main').getByRole('link', { name: 'Donate on Zeffy' });
  await expect(give).toHaveAttribute('href', site.zeffy);
  await expect(page.locator('#zeffy-note')).toBeVisible();
  await expect(give).toHaveAccessibleDescription(/optional tip goes to Zeffy.*on top of your donation.*\$0/);
  const guide = page.getByRole('complementary');
  await expect(guide).toContainText('100% of your gift goes to Sparky’s Place');
  await expect(guide).toContainText('no credit card processing fees');
  await guide.getByRole('link', { name: 'Questions about giving?' }).click();
  await expect(page).toHaveURL(/\/contact\/#write$/);
  await expect(page.locator('#write')).toBeInViewport();
});

test('The hourly pledge depends on both eligibility and a recorded Sparky’s Place referral', async ({
  page,
}) => {
  await page.goto('/jobs/');
  const pledge = page.getByRole('complementary');
  await expect(pledge.getByRole('heading', { level: 2 })).toContainText('$1 per hour for eligible hires');
  await expect(pledge).toContainText('Arena must record Sparky’s Place as your referral source.');
  await expect(page.getByRole('main')).not.toContainText('This link tells Arena');
  await expect(page.locator('main form')).toHaveCount(0);
});

test('Resource categories and CARES are readable at double text size on a tablet', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/resources/');
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  const index = page.locator('main .index');
  await expect(index).toHaveCSS('position', 'static');
  await expect(index.getByRole('link', { name: '800-499-3008' })).toBeVisible();
  expect(await index.evaluate((element) => element.clientWidth)).toBeGreaterThan(512);
  await page.getByRole('link', { name: 'Find a meeting at Sparky’s Place' }).click();
  await expect(page).toHaveURL(/\/events\/list\/#calendar$/);
});
