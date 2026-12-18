import { expect, test } from '@playwright/test';
import { BOOK, FIXTURE } from '../fixtures/expected';

test.describe('Q01 contact contract', () => {
  test('exactly 5 booking, 4 mailto and 2 LinkedIn anchors in the expected sections', async ({ page }) => {
    await page.goto('/');
    const where = (href: string) =>
      page.evaluate((h) => {
        const out: string[] = [];
        document.querySelectorAll('a').forEach((a) => {
          if (a.getAttribute('href') === h) out.push((a.closest('header, section, footer') as HTMLElement).id);
        });
        return out;
      }, href);

    expect(await where(FIXTURE.booking)).toEqual(['site-header', 'hero', 'pricing', 'work', 'video']);
    expect(await where(FIXTURE.mailto)).toEqual(['hero', 'pricing', 'video', 'footer']);
    expect(await where(FIXTURE.linkedin)).toEqual(['about', 'footer']);

    // Every booking label is exact; every mailto shows the address as its visible text.
    for (const a of await page.locator(`a[href="${FIXTURE.booking}"]`).all()) await expect(a).toHaveText(BOOK);
    for (const a of await page.locator(`a[href="${FIXTURE.mailto}"]`).all()) await expect(a).toHaveText(FIXTURE.email);
    // Booking query and fragment survive untouched; no subject or tracking was added to mailto.
    expect(FIXTURE.booking).toContain('?src=fixture&slot=a%20b#pick');
    const mailtos = await page.locator('a[href^="mailto:"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(new Set(mailtos)).toEqual(new Set([FIXTURE.mailto]));
    // Ordinary same-tab anchors.
    expect(await page.locator('a[target], a[rel~="noopener"]').count()).toBe(0);
    // Every internal fragment resolves to an element.
    const frags = await page.locator('a[href^="#"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!.slice(1)));
    for (const f of new Set(frags)) await expect(page.locator(`[id="${f}"]`)).toHaveCount(1);
  });

  test('booking CTA navigates same tab to the booking URL (intercepted, nothing is booked)', async ({ page }) => {
    await page.route('https://book.fixture-cal.test/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stub</title><h1>stub calendar</h1>' }),
    );
    await page.goto('/');
    await Promise.all([page.waitForURL(FIXTURE.booking), page.locator('#hero').getByRole('link', { name: BOOK }).click()]);
    expect(page.url()).toBe(FIXTURE.booking);
    await expect(page.getByRole('heading', { name: 'stub calendar' })).toBeVisible();
  });

  test('LinkedIn link navigates same tab to the profile URL (intercepted)', async ({ page }) => {
    await page.route('https://www.linkedin.com/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stub</title><h1>stub profile</h1>' }),
    );
    await page.goto('/');
    await Promise.all([page.waitForURL(FIXTURE.linkedin), page.locator('#about').getByRole('link', { name: /LinkedIn/ }).click()]);
    expect(page.url()).toBe(FIXTURE.linkedin);
  });
});
