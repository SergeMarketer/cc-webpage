import { expect, test, type Page } from '@playwright/test';
import { COPY } from '../fixtures/expected';

const FILE = /60000-videos-tagged\..*\.mp4/;
const ALT =
  'Grid of product videos being tagged by AI, ending on three figures: 60,000 product videos, 13 tags per video, 15 days processing time';
const card = (page: Page) => page.locator('#work article').nth(1);
const video = (page: Page) => card(page).locator('video');
const toggle = (page: Page) => card(page).locator('[data-motion-toggle]');
const still = (page: Page) => card(page).locator('picture img');

function requests(page: Page): string[] {
  const seen: string[] = [];
  page.on('request', (r) => FILE.test(r.url()) && seen.push(r.url()));
  return seen;
}

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test.describe(`proof animation (reducedMotion: ${reducedMotion})`, () => {
    test.use({ reducedMotion });

    test('sits in the product-videos card, shows the still with its figures, and loads nothing until Play', async ({ page }) => {
      const reqs = requests(page);
      await page.goto('/');
      await card(page).scrollIntoViewIfNeeded();
      await expect(card(page).getByRole('heading', { level: 3 })).toHaveText('Tagging product videos');
      await expect(still(page)).toHaveAttribute('alt', ALT);
      await expect(still(page)).toHaveAttribute('loading', 'lazy');
      await expect(still(page)).toBeVisible();
      await expect(video(page)).toBeHidden();
      await expect(toggle(page)).toHaveText(COPY.motionPlay);
      await page.waitForTimeout(600);
      expect(reqs).toEqual([]); // never autoplays, never preloads
      // The language-school card has no animation.
      await expect(page.locator('#work article').nth(0).locator('video, button')).toHaveCount(0);
    });

    test('Play runs it once, holds the last frame, then offers Replay; it matches the still', async ({ page }) => {
      await page.goto('/');
      await toggle(page).scrollIntoViewIfNeeded();
      await toggle(page).click();
      await expect(video(page)).toBeVisible();
      await expect(video(page)).toHaveJSProperty('loop', false);
      await expect(toggle(page)).toHaveText(COPY.motionPause);
      await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.ended), { timeout: 20_000 }).toBe(true);
      await expect(toggle(page)).toHaveText(COPY.motionReplay);
      await expect(video(page)).toBeVisible();

      await still(page).evaluate((i: HTMLImageElement) => i.decode());
      const diff = await page.evaluate(() => {
        const v = document.querySelectorAll<HTMLVideoElement>('#work video')[0]!;
        const img = document.querySelectorAll<HTMLImageElement>('#work picture img')[0]!;
        const grab = (src: CanvasImageSource) => {
          const c = document.createElement('canvas');
          c.width = 320;
          c.height = 180;
          const x = c.getContext('2d', { willReadFrequently: true })!;
          x.drawImage(src, 0, 0, 320, 180);
          return x.getImageData(0, 0, 320, 180).data;
        };
        const a = grab(v);
        const b = grab(img);
        let sum = 0;
        for (let i = 0; i < a.length; i += 4) sum += Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!);
        return sum / (a.length / 4) / 3;
      });
      expect(diff).toBeLessThan(10); // codec noise on sharp text; the grid frame would differ by several times more

      await toggle(page).click();
      await expect(toggle(page)).toHaveText(COPY.motionPause);
      await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime < 7 && !v.paused)).toBe(true);
    });

    test('keyboard: the control is reachable and can pause', async ({ page }) => {
      await page.goto('/');
      await toggle(page).scrollIntoViewIfNeeded();
      await toggle(page).focus();
      await page.keyboard.press('Enter');
      await expect(toggle(page)).toHaveText(COPY.motionPause);
      await page.keyboard.press('Enter');
      await expect(toggle(page)).toHaveText(COPY.motionPlay);
    });
  });
}

test.describe('proof animation without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('shows the still figures and no dead control', async ({ page }) => {
    const reqs = requests(page);
    await page.goto('/');
    await expect(still(page)).toHaveAttribute('alt', ALT);
    await expect(toggle(page)).toBeHidden();
    expect(reqs).toEqual([]);
  });
});

test('the card stays inside its column on every viewport', async ({ page }) => {
  await page.goto('/');
  const c = (await card(page).boundingBox())!;
  const f = (await card(page).locator('.motion-frame').boundingBox())!;
  expect(f.x).toBeGreaterThanOrEqual(c.x);
  expect(f.x + f.width).toBeLessThanOrEqual(c.x + c.width + 0.5);
  expect(Math.abs(f.width / f.height - 16 / 9)).toBeLessThan(0.05);
});
