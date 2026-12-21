import { expect, test } from '@playwright/test';
import { BOOK, COPY, FIXTURE } from '../fixtures/expected';
import { tab, WEBKIT_TAB_NOTE } from './helpers';

test.describe('S01 header and navigation', () => {
  test('header has brand, skip link, four section links and the booking CTA', async ({ page }) => {
    await page.goto('/');
    const header = page.locator('header');
    await expect(header.getByRole('link', { name: 'Serge AI', exact: true })).toHaveAttribute('href', '#top');
    await expect(header.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
    const nav = header.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link')).toHaveText(['Services', 'Pricing', 'My work', 'About me']);
    const hrefs = await nav.getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual(['#services', '#pricing', '#work', '#about']);
    await expect(header.getByRole('link', { name: BOOK })).toHaveAttribute('href', FIXTURE.booking);
    // No menu toggle: every nav link is visible.
    await expect(nav.getByRole('link')).toHaveCount(4);
    for (const l of await nav.getByRole('link').all()) await expect(l).toBeVisible();
    await expect(header.getByRole('button')).toHaveCount(0);
  });

  test('header stays pinned to the top while scrolling, and the logo returns to the page top', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const top = await page.locator('header').evaluate((h) => h.getBoundingClientRect().top);
    expect(top).toBe(0);
    await expect(page.locator('header').getByRole('link', { name: 'Serge AI', exact: true })).toBeInViewport();
    await page.locator('header').getByRole('link', { name: 'Serge AI', exact: true }).click();
    await expect(page).toHaveURL(/#top$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('section links land with their heading visible below the pinned header', async ({ page }) => {
    await page.goto('/');
    const links: Array<[string, string]> = [['Services', 'services'], ['Pricing', 'pricing'], ['My work', 'work'], ['About me', 'about']];
    for (const [name, id] of links) {
      await page.locator('header nav').getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      const headerBottom = await page.locator('header').evaluate((h) => h.getBoundingClientRect().bottom);
      const h2 = await page.locator(`#${id} h2`).evaluate((h) => h.getBoundingClientRect().top);
      expect(h2, id).toBeGreaterThan(headerBottom);
    }
  });

  test('skip link is the first tab stop, appears on focus and moves focus to main', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', WEBKIT_TAB_NOTE);
    await page.goto('/');
    await tab(page);
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('main');
  });

  test('skip link activates and moves focus to main (focus set programmatically)', async ({ page }) => {
    await page.goto('/');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await skip.focus();
    await expect(skip).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('main');
  });

  test('every header fragment link works by keyboard and lands on its target', async ({ page }) => {
    await page.goto('/');
    const targets: Array<[string, string]> = [
      ['Serge AI', 'top'],
      ['Services', 'services'],
      ['Pricing', 'pricing'],
      ['My work', 'work'],
      ['About me', 'about'],
    ];
    for (const [name, id] of targets) {
      const link = page.locator('header').getByRole('link', { name, exact: true });
      await link.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      const target = page.locator(`#${id}`);
      await expect(target).toHaveAttribute('tabindex', '-1');
      await expect(target).toBeInViewport();
      expect(await page.evaluate(() => document.activeElement?.id)).toBe(id);
    }
  });
});

test.describe('S08 footer', () => {
  test('footer exposes email and LinkedIn; Back to top returns to #top', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer');
    await expect(footer.getByText('Serge AI', { exact: true })).toBeVisible();
    await expect(footer.getByRole('link', { name: FIXTURE.email })).toHaveAttribute('href', FIXTURE.mailto);
    await expect(footer.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', FIXTURE.linkedin);
    const top = footer.getByRole('link', { name: 'Back to top' });
    await top.scrollIntoViewIfNeeded();
    await top.click();
    await expect(page).toHaveURL(/#top$/);
    await expect(page.locator('#top')).toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(5);
    expect(COPY.title.length).toBeGreaterThan(0);
  });
});
