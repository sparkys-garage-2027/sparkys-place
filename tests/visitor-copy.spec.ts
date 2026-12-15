import { test, expect } from '@playwright/test';
import { site } from '../src/data/site';
import { arena, partnerReferral } from '../src/lib/arena';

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

test('Arena referrals are optional and a recorded referral cannot guarantee a donation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto('/jobs/');
  const main = page.getByRole('main');
  const pledge = page.getByRole('complementary');
  await expect(pledge.getByRole('heading', { level: 2 })).toContainText('$1 donation per eligible hour');
  await expect(pledge).toContainText('Sparky’s Place reports that Arena has offered to donate $1');
  await expect(pledge).toContainText(
    'Arena must record the referral and decides which hires and hours qualify.',
  );
  await expect(pledge).toContainText('A referral doesn’t guarantee a job or a donation.');
  await expect(main).not.toContainText(/This link tells Arena|This application identifies/);
  await expect(main.locator('form')).toHaveCount(0);
  const privacy = main.locator('#referral-privacy');
  await expect(privacy).toBeVisible();
  await expect(privacy).toContainText('Naming Sparky’s Place is optional.');
  await expect(privacy).toContainText('connection to a recovery center');
  const phone = main.getByRole('link', { name: /Call Arena/ });
  await expect(phone).toBeVisible();
  await expect(phone).toHaveAttribute('href', arena.phoneLink);
  const office = main.getByRole('link', { name: 'Inland Empire office' });
  await expect(office).toBeVisible();
  await expect(office).toHaveAttribute('href', arena.locations);
  await expect(office).toHaveAttribute('rel', 'noreferrer');
  await expect(main.getByText(/Monday–Friday, 8 AM–5 PM Pacific/)).toBeVisible();

  const referral = partnerReferral(process.env.PUBLIC_ARENA_REFERRAL_URL);
  const apply = main.getByRole('link', { name: 'Apply through Arena' });
  if (referral) {
    await expect(apply).toBeVisible();
    await expect(apply).toHaveAttribute('href', referral);
    await expect(apply).toHaveAttribute('rel', 'noreferrer');
    await expect(apply).toHaveAccessibleDescription(/referral link may share that connection/);
    await expect(main).not.toContainText('coming soon');
  } else {
    await expect(apply).toHaveCount(0);
    await expect(main).toContainText('dedicated referral link is coming soon');
  }
  await main.locator('summary').click();
  const general = main.getByRole('link', { name: /Open Arena/ });
  await expect(general).toBeVisible();
  await expect(general).toHaveAttribute('href', arena.registration);
  await expect(general).toHaveAttribute('rel', 'noreferrer');
  await expect(main).toContainText('general application doesn’t automatically credit Sparky’s Place');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('First visitors can check who can attend and ask about registration and fees', async ({ page }) => {
  await page.goto('/#first-visit');
  const faq = page.locator('#first-visit');
  await faq.getByText('Can I bring a friend or family member?').click();
  await expect(faq.getByText(/“Open” means anyone interested in recovery can attend/)).toBeVisible();
  await expect(faq).toContainText('We also have support resources for families.');
  await expect(faq.getByRole('link', { name: 'support resources for families' })).toHaveAttribute(
    'href',
    '/resources/#group-2',
  );
  await faq.getByText('Do I need to register or pay?').click();
  const guidance = faq.locator('details').filter({ hasText: 'registration or fees' });
  await expect(guidance.getByRole('link', { name: site.phone })).toHaveAttribute('href', site.phoneLink);
  await expect(guidance.getByRole('link', { name: site.phone })).toBeVisible();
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
