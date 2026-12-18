import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { BASE, BOOK, COPY } from '../fixtures/expected';
import { imagesDecoded, scrollThrough, tab, WEBKIT_TAB_NOTE } from './helpers';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('Q06 accessibility', () => {
  for (const [label, base] of [['empty video', BASE.empty], ['ready video', BASE.video]] as const) {
    test(`axe finds no A/AA violations (${label})`, async ({ page }) => {
      await page.goto(base + '/');
      await scrollThrough(page);
      await imagesDecoded(page);
      const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
    });
  }

  test('axe passes in the video error state', async ({ page }) => {
    await page.goto(BASE.video + '/');
    // A real 404 for the media file (WebKit media loads bypass request interception).
    await page.locator('.video-frame').evaluate((f: HTMLElement) => (f.dataset.src = '/media/does-not-exist.mp4'));
    await page.getByRole('button', { name: COPY.videoPlay }).click();
    await expect(page.getByRole('status').filter({ hasText: COPY.videoError })).toBeVisible();
    const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(r.violations).toEqual([]);
  });

  test('focus ring is 3 px with a 3 px offset on links and buttons', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', WEBKIT_TAB_NOTE);
    await page.goto('/');
    for (const loc of [page.locator('#hero').getByRole('link', { name: BOOK }), page.locator('header nav a').first()]) {
      await loc.focus();
      await tab(page, { shift: true });
      await tab(page);
      const s = await loc.evaluate((e) => {
        const c = getComputedStyle(e);
        return { w: c.outlineWidth, o: c.outlineOffset, st: c.outlineStyle };
      });
      expect(s).toEqual({ w: '3px', o: '3px', st: 'solid' });
    }
  });

  test('tab order follows reading order and reaches every action', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', WEBKIT_TAB_NOTE);
    await page.goto('/');
    const stops: string[] = [];
    for (let i = 0; i < 40; i++) {
      await tab(page);
      const t = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement | null;
        return e && e !== document.body ? (e.closest('header, section, footer') as HTMLElement | null)?.id + ':' + (e.getAttribute('href') ?? e.tagName) : 'body';
      });
      if (t === 'body') break;
      stops.push(t);
    }
    const sections = stops.map((s) => s.split(':')[0]);
    const order = ['site-header', 'hero', 'services', 'pricing', 'work', 'about', 'video', 'footer'];
    const idx = sections.map((s) => order.indexOf(s!));
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    // header 7 (skip, brand, 4 nav, CTA) + hero 3 (booking, email, Pause animation) + services 1 + pricing 2 + work 2 (booking, Play animation) + about 1 + video 2 + footer 3
    expect(stops.length).toBe(21);
  });

  test('reflows at 320 px and at 200% zoom without horizontal scroll', async ({ page }) => {
    for (const vp of [{ width: 320, height: 640 }, { width: 640, height: 450 }]) {
      await page.setViewportSize(vp);
      await page.goto('/');
      await scrollThrough(page);
      const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(o, `${vp.width}px`).toBeLessThanOrEqual(0);
      // Long email stays inside its container.
      const email = await page.locator('#hero').getByRole('link', { name: /@/ }).boundingBox();
      expect(email!.x + email!.width).toBeLessThanOrEqual(vp.width + 0.5);
    }
  });

  test('reduced motion: nothing animates and scrolling is instant', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  });

  test('images have alt text and the decorative poster is empty-alt', async ({ page }) => {
    await page.goto('/');
    const alts = await page.locator('img').evaluateAll((is) => is.map((i) => i.getAttribute('alt')));
    expect(alts.sort()).toEqual(['', COPY.aboutAlt, COPY.heroAlt, COPY.proofMediaAlt].sort());
  });
});
