import { expect, test } from '@playwright/test';
import { BASE, BOOK } from '../fixtures/expected';
import { boxOf, imagesDecoded, scrollThrough, tab } from './helpers';

test.describe('Q05 visual and layout stability', () => {
  // Baselines use the still final frame; the animation itself is covered in hero-motion.spec.ts.
  test.use({ reducedMotion: 'reduce' });

  test.beforeEach(({}, info) => {
    test.skip(!info.project.name.startsWith('chromium'), 'screenshot baselines are Chromium only');
  });

  async function ready(page: import('@playwright/test').Page) {
    await page.goto('/');
    await scrollThrough(page);
    await imagesDecoded(page);
  }

  test('full page, hero, focused action and video frame match reviewed baselines', async ({ page }) => {
    await ready(page);
    await expect(page).toHaveScreenshot('full-page.png', { fullPage: true });
    await expect(page.locator('#hero')).toHaveScreenshot('hero.png');
    const cta = page.locator('#hero').getByRole('link', { name: BOOK });
    await cta.focus();
    await tab(page, { shift: true });
    await tab(page);
    await expect(cta).toBeFocused();
    await expect(page.locator('#hero')).toHaveScreenshot('hero-focused-action.png');
    await expect(page.locator('#video .video-frame')).toHaveScreenshot('video-frame-empty.png');
  });

  test('ready-state video frame matches its baseline', async ({ page }) => {
    await page.goto(BASE.video + '/');
    await scrollThrough(page);
    await imagesDecoded(page);
    await expect(page.locator('#video .video-frame')).toHaveScreenshot('video-frame-ready.png');
  });

  test('no horizontal overflow or clipped copy', async ({ page }) => {
    await ready(page);
    const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(o.sw).toBeLessThanOrEqual(o.cw);
    const clipped = await page.evaluate(() =>
      Array.from(document.querySelectorAll('h1,h2,h3,p,a,li')).filter((e) => {
        const r = e.getBoundingClientRect();
        return r.right > document.documentElement.clientWidth + 0.5 || r.left < -0.5;
      }).map((e) => e.textContent?.slice(0, 40)),
    );
    expect(clipped).toEqual([]);
  });

  test('image and video frames keep their dimensions through load', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const sel = ['#hero .motion-frame', '#about picture img', '#video .video-frame'];
    const measure = async () => {
      const out: Array<{ w: number; h: number }> = [];
      for (const s of sel) {
        const b = await boxOf(page.locator(s).first());
        out.push({ w: b.width, h: b.height });
      }
      return out;
    };
    const early = await measure();
    await page.waitForLoadState('load');
    await scrollThrough(page);
    await imagesDecoded(page);
    const late = await measure();
    late.forEach((l, i) => {
      expect(Math.abs(l.w - early[i]!.w), sel[i]).toBeLessThan(0.5);
      expect(Math.abs(l.h - early[i]!.h), sel[i]).toBeLessThan(0.5);
    });
  });
});
