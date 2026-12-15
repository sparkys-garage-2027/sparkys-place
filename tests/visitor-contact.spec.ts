import { expect, test, type Page } from '@playwright/test';
import { site } from '../src/data/site';

const contactEndpoint = /\/api\/site\/?\?action=contact$/;
const draft = 'Can I visit on Saturday?';

async function prepareMessage(page: Page) {
  await page.goto('/contact/');
  const form = page.locator('#contact');
  const email = form.getByLabel('Email');
  const message = form.getByLabel('Message');
  const send = form.getByRole('button', { name: 'Send message' });
  await form.getByLabel('Name').fill('Test visitor');
  await email.fill('guest@example.org');
  await message.fill(draft);
  return { form, email, message, send, status: page.locator('#response') };
}

test('On a phone, visitors can call, get after-hours help or reach the form directly by keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/contact/');
  const intro = page.locator('.intro');
  const call = intro.getByRole('link', { name: site.phone });
  await expect(call).toBeInViewport();
  await expect(call).toHaveAttribute('href', site.phoneLink);
  await intro.getByRole('link', { name: 'Need help after hours?' }).click();
  await expect(page.locator('#after-hours')).toBeFocused();
  await expect(page.getByRole('link', { name: '800-499-3008' })).toBeInViewport();
  await intro.getByRole('link', { name: 'Send us a message' }).press('Enter');
  await expect(page.locator('#write')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#contact').getByLabel('Name')).toBeFocused();
  await page.setViewportSize({ width: 1366, height: 850 });
  await expect(call).toBeHidden();
});

test('Contact errors stay beside each invalid field until corrected and focus the first problem', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let attempts = 0;
  await page.route(contactEndpoint, (route) => {
    attempts++;
    return route.abort();
  });
  const { form, email, message, send, status } = await prepareMessage(page);
  const name = form.getByLabel('Name', { exact: true });
  const phone = form.getByLabel(/Phone/);
  await name.fill('   ');
  await phone.fill('555-0100');
  await email.fill('guest@example');
  await message.fill('   ');
  await expect(form.locator('[aria-invalid=true]')).toHaveCount(0);
  await send.click();
  await expect(name).toBeFocused();
  await expect(form.locator('[aria-invalid=true]')).toHaveCount(3);
  await expect(name).toHaveAccessibleDescription('Enter your name.');
  await expect(email).toHaveAccessibleDescription(/complete email address/);
  await expect(message).toHaveAccessibleDescription('Enter a message before sending.');
  await expect(form.locator('[role=alert], [aria-live]')).toHaveCount(0);
  await expect(status).toBeEmpty();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  await expect(form.getByText('Enter your name.')).toBeVisible();
  expect(await form.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await name.fill('Test visitor');
  await expect(name).not.toHaveAttribute('aria-invalid', 'true');
  await expect(name).not.toHaveAttribute('aria-describedby');
  await expect(form.getByText('Enter your name.')).toBeHidden();
  await expect(form.getByText(/complete email address/)).toBeVisible();
  await expect(form.getByText('Enter a message before sending.')).toBeVisible();
  await send.click();
  await expect(email).toBeFocused();
  await email.fill('still-incomplete');
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await email.fill('guest@example.org');
  await expect(form.getByText(/complete email address/)).toBeHidden();
  await send.click();
  await expect(message).toBeFocused();
  await message.fill(draft);
  await expect(form.locator('[aria-invalid=true], [aria-describedby]')).toHaveCount(0);
  await expect(form.getByText('Enter a message before sending.')).toBeHidden();
  await expect(phone).toHaveValue('555-0100');
  await expect(name).toHaveValue('Test visitor');
  await expect(email).toHaveValue('guest@example.org');
  expect(attempts).toBe(0);
  await page.route(contactEndpoint, (route) => route.fulfill({ status: 201, json: { ok: true } }));
  await email.press('Enter');
  await expect(status).toContainText('has reached');
  await expect(form).toBeHidden();
});

test('A slow send protects the submitted draft and allows editing and retry after rate limiting', async ({
  page,
}) => {
  const hold = Promise.withResolvers<void>();
  await page.route(
    contactEndpoint,
    async (route) => {
      await hold.promise;
      await route.fulfill({ status: 429, json: { ok: false } });
    },
    { times: 1 },
  );
  const { form, message, send, status } = await prepareMessage(page);
  await send.click();
  try {
    await expect(form).toHaveAttribute('aria-busy', 'true');
    await expect(send).toBeDisabled();
    await expect(message).not.toBeEditable();
  } finally {
    hold.resolve();
  }
  await expect(status).toContainText('one minute');
  await expect(status).toBeFocused();
  await expect(message).toBeEditable();
  await expect(message).toHaveValue(draft);
  await message.fill('Can I visit on Sunday?');
  await page.route(contactEndpoint, (route) => route.fulfill({ status: 201, json: { ok: true } }));
  await send.click();
  await expect(status).toContainText('has reached');
  await expect(form).toBeHidden();
  await expect(page.locator('#contact-options')).toBeHidden();
});

test('A rejected or disconnected send preserves the draft and offers phone and email options', async ({
  page,
}) => {
  await page.route(contactEndpoint, (route) => route.fulfill({ status: 400, json: { ok: false } }), {
    times: 1,
  });
  const { message, send, status } = await prepareMessage(page);
  await send.click();
  await expect(status).toContainText('check your name, email address and message');
  await page.route(contactEndpoint, (route) => route.abort('timedout'));
  await send.click();
  await expect(status).toContainText('couldn’t confirm delivery');
  await expect(message).toHaveValue(draft);
  await expect(message).toBeEditable();
  const options = page.locator('#contact-options');
  await expect(options).toHaveText(`You can also call ${site.phone} or email ${site.email}.`);
  await expect(options.getByRole('link', { name: /call/i })).toHaveAttribute('href', site.phoneLink);
  await expect(options.getByRole('link', { name: /email/i })).toHaveAttribute('href', 'mailto:' + site.email);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('native constraints stop an incomplete address without losing the draft', async ({ page }) => {
    const { form, email, message, send } = await prepareMessage(page);
    await expect(form).not.toHaveAttribute('novalidate');
    await email.fill('guest@example');
    await send.click();
    await expect(email).toBeFocused();
    await expect(message).toHaveValue(draft);
    await expect(page).toHaveURL(/\/contact\/$/);
  });
  test('native contact errors offer a phone link and retry without exposing a draft in the URL', async ({
    page,
  }) => {
    const { message, send } = await prepareMessage(page);
    const help = page.locator('#delivery-help');
    await expect(help).toBeHidden();
    await message.fill('   ');
    await send.click();
    await expect(page).toHaveURL(/\/contact\/#delivery-help$/);
    await expect(help.getByRole('link', { name: new RegExp(site.phone) })).toHaveAttribute(
      'href',
      site.phoneLink,
    );
    await expect(help).toBeInViewport();
    await expect(send).toBeEnabled();
  });
});
