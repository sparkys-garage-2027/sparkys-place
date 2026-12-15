import { expect, test } from '@playwright/test';

// Inspect destinations only. Never start a call or send a text in an automated test.
for (const path of ['/resources/', '/contact/']) {
  test(`Bilingual crisis directions and local help work without scripts on ${path}`, async ({
    browser,
    baseURL,
  }) => {
    const page = await browser.newPage({
      baseURL,
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    try {
      await page.goto(path);
      const help = page.getByRole('region', { name: '24-hour crisis support' });
      await expect(help).toBeVisible();
      const spanish = help.locator('[lang=es]');
      await page.getByRole('link', { name: 'Ayuda en español' }).click();
      await expect(spanish).toBeFocused();
      await expect(spanish).toContainText('llama al 988 y presiona 2');
      await expect(spanish).toContainText('envía AYUDA al 988 por mensaje de texto');
      await expect(spanish).toContainText('Si estás en peligro inmediato, llama al 911');
      await expect(help).toContainText('If you’re in immediate danger, call 911');
      for (const [name, label, target] of [
        ['Call 988', 'llama al 988', 'tel:988'],
        ['text 988', 'envía AYUDA al 988', 'sms:988'],
        ['call 911', 'llama al 911', 'tel:911'],
      ] as const) {
        await expect(help.getByRole('link', { name, exact: true })).toHaveAttribute('href', target);
        await expect(spanish.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', target);
      }
      await expect(page.getByRole('link', { name: '800-499-3008' })).toHaveAttribute(
        'href',
        'tel:+18004993008',
      );
      if (path === '/resources/')
        await expect(page.getByRole('link', { name: 'dial 211' })).toHaveAttribute('href', 'tel:211');
    } finally {
      await page.close();
    }
  });
}

test('Crisis phone and text instructions reflow on a small screen with double text size', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/contact/', '/resources/']) {
    await page.goto(path);
    await page.evaluate(async () => {
      document.documentElement.style.fontSize = '200%';
      await document.fonts.ready;
    });
    const help = page.getByRole('region', { name: '24-hour crisis support' });
    await expect(help).toBeVisible();
    const target = path === '/contact/' ? '#after-hours' : '#crisis-support';
    await page.locator(`.intro a[href="${target}"]`).press('Enter');
    await expect(page.locator(target)).toBeFocused();
    const overflows = await help.evaluate(
      (el) => el.scrollWidth > el.clientWidth || document.documentElement.scrollWidth > innerWidth,
    );
    expect(overflows).toBe(false);
    for (const link of await help.getByRole('link').all()) {
      await link.focus();
      await expect(link).toBeInViewport();
    }
  }
});
