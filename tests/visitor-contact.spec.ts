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

test('An incomplete email or blank message is corrected before a request leaves the page', async ({
  page,
}) => {
  let attempts = 0;
  await page.route(contactEndpoint, (route) => {
    attempts++;
    return route.abort();
  });
  const { email, message, send } = await prepareMessage(page);
  await email.fill('guest@example');
  await send.click();
  await expect(email).toBeFocused();
  await email.fill('guest@example.org');
  await message.fill('   ');
  await send.click();
  await expect(message).toBeFocused();
  expect(attempts).toBe(0);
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
