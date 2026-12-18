import { expect, test } from '@playwright/test';
import { scrollThrough } from './helpers';
import { BOOK, COPY, FIXTURE, SECTION_IDS } from '../fixtures/expected';

test.describe('S02 hero', () => {
  test('sole H1, audience threshold, one-task positioning, hero visual, both routes', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    const hero = page.locator('#hero');
    await expect(hero.getByRole('heading', { level: 1 })).toHaveText(COPY.h1);
    await expect(hero.getByText(COPY.heroIntro, { exact: true })).toBeVisible();
    await expect(hero.getByText('$1 million or more in revenue')).toBeVisible();
    await expect(hero.getByText(COPY.heroStart, { exact: true })).toBeVisible();
    await expect(hero.getByText(COPY.heroEmail(FIXTURE.email), { exact: true })).toBeVisible();
    await expect(hero.getByRole('link', { name: BOOK })).toHaveAttribute('href', FIXTURE.booking);
    await expect(hero.getByRole('link', { name: FIXTURE.email })).toHaveAttribute('href', FIXTURE.mailto);
    // The hero visual is the animation's still final frame (the portrait moved out of the hero by request).
    const img = hero.getByRole('img', { name: COPY.heroAlt });
    await expect(img).toHaveAttribute('alt', COPY.heroAlt);
    await expect(img).toHaveAttribute('loading', 'eager');
    await expect(img).toHaveAttribute('fetchpriority', 'high');
    const box = (await img.boundingBox())!;
    expect(Math.abs(box.width / box.height - 16 / 9)).toBeLessThan(0.05);
    expect(await img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    // Responsive sources: AVIF and WebP <source> plus a JPEG fallback img.
    const types = await hero.locator('picture source').evaluateAll((s) => s.map((x) => x.getAttribute('type')));
    expect(types).toEqual(['image/avif', 'image/webp']);
    expect(await img.getAttribute('src')).toMatch(/\.jpg/);
    expect(await hero.locator('picture source').first().getAttribute('sizes')).toContain('520px');
  });

  test('hero booking CTA sits in the initial viewport', async ({ page }) => {
    await page.goto('/');
    const cta = page.locator('#hero').getByRole('link', { name: BOOK });
    const b = (await cta.boundingBox())!;
    const vh = page.viewportSize()!.height;
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.y + b.height).toBeLessThanOrEqual(vh);
  });

  test('on narrow screens copy and actions come before the portrait', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 768, 'single column only below 768');
    await page.goto('/');
    const cta = (await page.locator('#hero').getByRole('link', { name: BOOK }).boundingBox())!;
    const img = (await page.locator('#hero .hero-media').boundingBox())!;
    expect(cta.y).toBeLessThan(img.y);
  });
});

test.describe('S06 about', () => {
  test('personal copy, stage photo at about 80 px, LinkedIn link', async ({ page }) => {
    await page.goto('/');
    await page.locator('#about').scrollIntoViewIfNeeded();
    const about = page.locator('#about');
    await expect(about.getByRole('heading', { level: 2 })).toHaveText(COPY.aboutH2);
    for (const p of COPY.about) await expect(about.getByText(p, { exact: true })).toBeVisible();
    const img = about.getByRole('img', { name: COPY.aboutAlt });
    await expect(img).toHaveAttribute('loading', 'lazy');
    await expect(img).toBeVisible();
    await expect.poll(async () => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
    const box = (await img.boundingBox())!;
    expect(Math.round(box.width)).toBe(80);
    expect(Math.round(box.height)).toBe(80);
    await expect(about.getByRole('link', { name: COPY.linkedinCta })).toHaveAttribute('href', FIXTURE.linkedin);
    // Beside the introduction: photo and heading share a row.
    const h = (await about.getByRole('heading', { level: 2 }).boundingBox())!;
    expect(Math.abs(h.y + h.height / 2 - (box.y + box.height / 2))).toBeLessThan(box.height);
  });
});

test.describe('S09 structure', () => {
  test('eight sections in order, landmarks, unique ids, heading hierarchy, English', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('html').getAttribute('lang')).toBe('en');
    const ids = await page.evaluate(() =>
      Array.from(document.querySelectorAll('body > #top, body > header, main > section, body > footer')).map((e) => e.id),
    );
    expect(ids).toEqual(SECTION_IDS);

    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('navigation')).toHaveCount(1);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    await expect(page.locator('main')).toHaveAttribute('id', 'main');

    const dup = await page.evaluate(() => {
      const seen = new Set<string>();
      const dups: string[] = [];
      document.querySelectorAll('[id]').forEach((e) => (seen.has(e.id) ? dups.push(e.id) : seen.add(e.id)));
      return dups;
    });
    expect(dup).toEqual([]);

    const headings = await page.evaluate(() =>
      Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).map((h) => ({ l: Number(h.tagName[1]), t: h.textContent?.trim() })),
    );
    expect(headings.filter((h) => h.l === 1)).toHaveLength(1);
    expect(headings.filter((h) => h.l === 2).map((h) => h.t)).toEqual([
      COPY.servicesH2, COPY.pricingH2, COPY.workH2, COPY.aboutH2, COPY.videoH2,
    ]);
    for (let i = 1; i < headings.length; i++) expect(headings[i]!.l - headings[i - 1]!.l).toBeLessThanOrEqual(1);
    expect(headings.filter((h) => h.l === 3).map((h) => h.t)).toEqual([
      'Workflow automation', 'Custom AI agents', 'Ongoing support', '$500 audit', '$2,500 diagnostic',
      'Billing and support at a language school', 'Tagging product videos',
    ]);
  });

  test('no excluded features, Upwork links, emoji or em dashes', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('form, input, textarea, select, iframe, script[src], [type=submit]')).toHaveCount(0);
    await expect(page.locator('a[href*="upwork" i]')).toHaveCount(0);
    const text = await page.evaluate(() => document.documentElement.outerHTML);
    expect(text).not.toMatch(/\u2014/);
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
    const body = (await page.locator('body').innerText()).toLowerCase();
    for (const word of ['newsletter', 'blog', 'course', 'community', 'sign in', 'log in', 'checkout', 'subscribe']) {
      expect(body, `unexpected "${word}"`).not.toContain(word);
    }
    await scrollThrough(page);
  });
});
