import { expect, test } from '@playwright/test';
import { BOOK, COPY, FIXTURE } from '../fixtures/expected';

test.describe('S03 services', () => {
  test('workflow automation, then custom agents, then support (no price); CTA goes to pricing', async ({ page }) => {
    await page.goto('/');
    const s = page.locator('#services');
    await expect(s.getByRole('heading', { level: 2 })).toHaveText(COPY.servicesH2);
    const cards = s.locator('article');
    await expect(cards).toHaveCount(3);
    for (const [i, [h, body]] of COPY.services.entries()) {
      await expect(cards.nth(i).getByRole('heading', { level: 3 })).toHaveText(h!);
      await expect(cards.nth(i).locator('p')).toHaveText(body!);
    }
    const support = await cards.nth(2).innerText();
    expect(support).toContain('Retainer pricing is quoted on request.');
    expect(support).not.toMatch(/[$€£]\s?\d/);
    await s.getByRole('link', { name: COPY.auditLink }).click();
    await expect(page).toHaveURL(/#pricing$/);
    await expect(page.locator('#pricing')).toBeInViewport();
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('pricing');
  });
});

test.describe('S04 pricing', () => {
  test('audit leads the diagnostic; terms visible; consultation CTA is separate; no checkout', async ({ page }) => {
    await page.goto('/');
    const p = page.locator('#pricing');
    await expect(p.getByRole('heading', { level: 2 })).toHaveText(COPY.pricingH2);
    const audit = p.locator('article').nth(0);
    const diag = p.locator('article').nth(1);
    await expect(audit.getByRole('heading', { level: 3 })).toHaveText(COPY.audit[0]!);
    await expect(audit.locator('p')).toHaveText(COPY.audit[1]!);
    await expect(diag.getByRole('heading', { level: 3 })).toHaveText(COPY.diagnostic[0]!);
    await expect(diag.locator('p')).toHaveText(COPY.diagnostic[1]!);
    await expect(audit).toBeVisible();
    await expect(diag.getByText('within 30 days of the audit')).toBeVisible();
    await expect(diag.getByText('credit the full $500')).toBeVisible();
    // Reading order and visual order: audit first.
    const a = (await audit.boundingBox())!;
    const d = (await diag.boundingBox())!;
    expect(a.y < d.y || a.x < d.x).toBe(true);
    // Audit leads visually: its heading is larger.
    const sizes = await p.locator('h3').evaluateAll((hs) => hs.map((h) => parseFloat(getComputedStyle(h).fontSize)));
    expect(sizes[0]!).toBeGreaterThan(sizes[1]!);
    // CTA is outside the price headings and cards.
    await expect(p.locator('h3 a, article a')).toHaveCount(0);
    await expect(p.getByRole('link', { name: BOOK })).toHaveAttribute('href', FIXTURE.booking);
    await expect(p.getByText(COPY.pricingEmail(FIXTURE.email), { exact: true })).toBeVisible();
    await expect(p.getByRole('link', { name: FIXTURE.email })).toHaveAttribute('href', FIXTURE.mailto);
    // No checkout.
    await expect(p.locator('form, button, [type=submit]')).toHaveCount(0);
    const hrefs = await page.locator('a[href]').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    expect(hrefs.filter((h) => /checkout|stripe|paypal|cart/i.test(h))).toEqual([]);
    // Consultation fee and duration stay unspecified.
    const text = await p.innerText();
    expect(text).not.toMatch(/\bfree\b|minutes?\b|\bhour\b/i);
  });
});
