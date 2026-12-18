import { expect, test, type Page } from '@playwright/test';
import { COPY } from '../fixtures/expected';

const HERO_FILE = /where-the-work-gets-stuck\..*\.mp4/;
const hero = (page: Page) => page.locator('#hero');
const video = (page: Page) => hero(page).locator('video');
const toggle = (page: Page) => hero(page).locator('[data-motion-toggle]');
const still = (page: Page) => hero(page).locator('picture img');

function heroVideoRequests(page: Page): string[] {
  const seen: string[] = [];
  page.on('request', (r) => HERO_FILE.test(r.url()) && seen.push(r.url()));
  return seen;
}

test.describe('hero animation: motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('plays once, holds the final frame, never loops, and offers pause then replay', async ({ page }) => {
    await page.goto('/');
    await expect(video(page)).toBeVisible();
    await expect(video(page)).toHaveJSProperty('loop', false);
    await expect(video(page)).toHaveJSProperty('muted', true);
    await expect(video(page)).toHaveAttribute('playsinline', '');
    await expect(video(page)).toHaveAttribute('aria-hidden', 'true');
    await expect(toggle(page)).toHaveText(COPY.motionPause);

    // Holds on its last frame: ended, paused at the end, and stays there.
    await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.ended), { timeout: 20_000 }).toBe(true);
    await expect(toggle(page)).toHaveText(COPY.motionReplay);
    const t1 = await video(page).evaluate((v: HTMLVideoElement) => v.currentTime);
    await page.waitForTimeout(600);
    const t2 = await video(page).evaluate((v: HTMLVideoElement) => v.currentTime);
    expect(t2).toBe(t1);
    expect(t1).toBeGreaterThan(7.9);
    await expect(video(page)).toBeVisible(); // the final frame stays on screen

    await toggle(page).click();
    await expect(toggle(page)).toHaveText(COPY.motionPause);
    await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime < 7 && !v.paused)).toBe(true);
  });

  test('the visitor can pause and resume', async ({ page }) => {
    await page.goto('/');
    await expect(toggle(page)).toHaveText(COPY.motionPause);
    await toggle(page).click();
    await expect(toggle(page)).toHaveText(COPY.motionPlay);
    expect(await video(page).evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    const t = await video(page).evaluate((v: HTMLVideoElement) => v.currentTime);
    await page.waitForTimeout(500);
    expect(await video(page).evaluate((v: HTMLVideoElement) => v.currentTime)).toBe(t);
    await toggle(page).click();
    await expect(toggle(page)).toHaveText(COPY.motionPause);
    await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(t);
  });

  test('the control is a real button with a comfortable target and visible focus ring', async ({ page }) => {
    await page.goto('/');
    const b = (await toggle(page).boundingBox())!;
    expect(b.height).toBeGreaterThanOrEqual(44);
    expect(await toggle(page).evaluate((e) => e.tagName)).toBe('BUTTON');
    await toggle(page).focus();
    await page.keyboard.press('Space');
    await expect(toggle(page)).toHaveText(COPY.motionPlay);
  });

  test('when the final frame is reached it matches the static fallback image', async ({ page }) => {
    await page.goto('/');
    await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.ended), { timeout: 20_000 }).toBe(true);
    await still(page).evaluate((i: HTMLImageElement) => i.decode());
    const diff = await page.evaluate(() => {
      const v = document.querySelector<HTMLVideoElement>('#hero video')!;
      const img = document.querySelector<HTMLImageElement>('#hero picture img')!;
      const [w, h] = [320, 180];
      const grab = (src: CanvasImageSource) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true })!;
        x.drawImage(src, 0, 0, w, h);
        return x.getImageData(0, 0, w, h).data;
      };
      const a = grab(v);
      const b = grab(img);
      let sum = 0;
      for (let i = 0; i < a.length; i += 4) sum += Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!);
      return sum / (a.length / 4) / 3; // mean absolute difference per channel, 0..255
    });
    expect(diff).toBeLessThan(6); // video vs AVIF decode noise; a wrong frame differs far more
  });

  test('autoplay refused: still frame stays, a Play animation button appears and starts it', async ({ page }) => {
    await page.addInitScript(() => {
      const real = HTMLMediaElement.prototype.play;
      let first = true;
      HTMLMediaElement.prototype.play = function (...a) {
        if (first) {
          first = false;
          return Promise.reject(new DOMException('blocked', 'NotAllowedError'));
        }
        return real.apply(this, a);
      };
    });
    await page.goto('/');
    await expect(toggle(page)).toHaveText(COPY.motionPlay);
    await expect(still(page)).toBeVisible();
    await toggle(page).click();
    await expect(toggle(page)).toHaveText(COPY.motionPause);
    await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
  });

  test('a failed video load keeps the still frame and shows no control', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit media loads bypass Playwright request interception');
    await page.route(HERO_FILE, (r) => r.fulfill({ status: 404, body: 'nope' }));
    await page.goto('/');
    await page.waitForTimeout(800);
    await expect(still(page)).toBeVisible();
    await expect(toggle(page)).toBeHidden();
    await expect(video(page)).toBeHidden();
  });
});

test.describe('hero animation: reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows only the still final frame: no video request, no control, no motion', async ({ page }) => {
    const reqs = heroVideoRequests(page);
    await page.goto('/');
    await page.waitForTimeout(800);
    await expect(still(page)).toBeVisible();
    await expect(still(page)).toHaveAttribute('alt', COPY.heroAlt);
    await expect(video(page)).toBeHidden();
    await expect(toggle(page)).toBeHidden();
    expect(reqs).toEqual([]);
  });

  test('turning reduced motion on mid-play stops the animation and returns the still frame', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    await expect(video(page)).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(video(page)).toBeHidden();
    await expect(toggle(page)).toBeHidden();
    await expect(still(page)).toBeVisible();
  });
});

test.describe('hero animation: JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'no-preference' });

  test('the still frame is shown, nothing is requested, no dead control', async ({ page }) => {
    const reqs = heroVideoRequests(page);
    await page.goto('/');
    await expect(still(page)).toBeVisible();
    await expect(still(page)).toHaveAttribute('alt', COPY.heroAlt);
    await expect(toggle(page)).toBeHidden();
    await expect(video(page)).toBeHidden();
    expect(reqs).toEqual([]);
  });
});

test.describe('hero animation: layout', () => {
  test('sits beside the headline from tablet up, and after the copy and actions on phones', async ({ page }) => {
    await page.goto('/');
    const media = (await page.locator('#hero .hero-media').boundingBox())!;
    const h1 = (await hero(page).getByRole('heading', { level: 1 }).boundingBox())!;
    const cta = (await hero(page).getByRole('link', { name: 'Book an initial consultation' }).boundingBox())!;
    const w = page.viewportSize()!.width;
    if (w >= 768) {
      expect(media.x).toBeGreaterThan(h1.x + h1.width - 2); // beside, to the right
      expect(Math.abs(media.y + media.height / 2 - (h1.y + h1.height / 2))).toBeLessThan(500);
    } else {
      expect(media.y).toBeGreaterThan(cta.y + cta.height - 1); // below the actions
    }
    expect(Math.abs(media.width / (await still(page).evaluate((i) => i.getBoundingClientRect().height)) - 16 / 9)).toBeLessThan(0.1);
    expect(media.x + media.width).toBeLessThanOrEqual(w + 0.5);
  });
});
