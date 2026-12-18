import { expect, test, type Page } from '@playwright/test';
import { BOOK, BASE, COPY, FIXTURE } from '../fixtures/expected';
import { scrollThrough } from './helpers';

// The hero animation (an imported asset) is separate from the video section's /media/ file.
const isHeroAnimation = (url: string) => /where-the-work-gets-stuck|60000-videos-tagged/.test(url);
const isVideoRequest = (url: string) => !isHeroAnimation(url) && (/\/media\//.test(url) || /\.(mp4|vtt)(\?|$)/.test(url));

function trackMedia(page: Page): string[] {
  const seen: string[] = [];
  page.on('request', (r) => {
    if (isVideoRequest(r.url()) || (r.resourceType() === 'media' && !isHeroAnimation(r.url()))) seen.push(r.url());
  });
  return seen;
}

async function contactRoutesWork(page: Page): Promise<void> {
  const v = page.locator('#video');
  await expect(v.getByRole('heading', { level: 2 })).toHaveText(COPY.videoH2);
  await expect(v.getByText(COPY.videoBody, { exact: true })).toBeVisible();
  await expect(v.getByRole('link', { name: BOOK })).toHaveAttribute('href', FIXTURE.booking);
  await expect(v.getByRole('link', { name: FIXTURE.email })).toHaveAttribute('href', FIXTURE.mailto);
  await expect(v.getByText(COPY.videoEmail(FIXTURE.email), { exact: true })).toBeVisible();
}

test.describe('S07 video, empty state', () => {
  test('starts below the initial viewport, shows poster and status, no player, zero video requests', async ({ page }) => {
    const media = trackMedia(page);
    await page.goto('/');
    const frame = page.locator('#video .video-frame');
    const vh = page.viewportSize()!.height;
    expect((await frame.boundingBox())!.y).toBeGreaterThanOrEqual(vh);
    await expect(frame).toHaveAttribute('data-video-state', 'empty');

    await frame.scrollIntoViewIfNeeded();
    await expect(frame).toBeInViewport();
    const poster = frame.locator('img.poster, .poster img').first();
    await expect(poster).toHaveAttribute('alt', '');
    await expect(poster).toHaveAttribute('loading', 'lazy');
    await expect.poll(() => poster.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
    await expect(frame.getByRole('status')).toHaveText(COPY.videoEmpty);
    await expect(frame.getByRole('status')).toBeVisible();

    await expect(page.locator('#video video')).toHaveCount(0);
    await expect(page.getByRole('button', { name: COPY.videoPlay })).toHaveCount(0);
    await expect(page.getByRole('link', { name: COPY.videoTranscript })).toHaveCount(0);
    await scrollThrough(page);
    expect(media).toEqual([]);
    await contactRoutesWork(page);
  });

  test('frame is 16:9 and keeps its box when the page finishes loading', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const before = (await page.locator('#video .video-frame').boundingBox())!;
    await page.waitForLoadState('load');
    await scrollThrough(page);
    const after = (await page.locator('#video .video-frame').boundingBox())!;
    expect(Math.abs(after.width - before.width)).toBeLessThan(0.5);
    expect(Math.abs(after.height - before.height)).toBeLessThan(0.5);
    expect(Math.abs(after.width / after.height - 16 / 9)).toBeLessThan(0.03);
  });

  test('layout: beside the invitation on desktop, above it on phones', async ({ page }) => {
    await page.goto('/');
    const frame = (await page.locator('#video .video-frame').boundingBox())!;
    const h2 = (await page.locator('#video h2').boundingBox())!;
    const w = page.viewportSize()!.width;
    if (w >= 1024) {
      expect(h2.x).toBeGreaterThan(frame.x + frame.width - 2);
    } else {
      expect(h2.y).toBeGreaterThan(frame.y + frame.height - 2);
    }
  });
});

test.describe('Q03 video, ready state', () => {
  test.use({ baseURL: BASE.video });

  test('no video requests before Play, even after scrolling the whole page', async ({ page }) => {
    const media = trackMedia(page);
    await page.goto('/');
    await scrollThrough(page);
    await page.locator('#video').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    expect(media).toEqual([]);
    const v = page.locator('video.player');
    await expect(v).toBeHidden();
    expect(await v.getAttribute('src')).toBeNull();
    await expect(v).toHaveAttribute('controls', '');
    await expect(v).toHaveAttribute('playsinline', '');
    await expect(v).toHaveAttribute('preload', 'none');
    await expect(v).toHaveAttribute('aria-label', COPY.videoPlayer);
    await expect(page.locator('#video .video-frame')).toHaveAttribute('data-video-state', 'ready');
    await expect(page.getByRole('button', { name: COPY.videoPlay })).toBeVisible();
    await expect(page.locator('video.player track')).toHaveCount(0);
  });

  test('keyboard activation plays inline with native controls, then pauses; captions and transcript are available', async ({ page, browserName }) => {
    const media = trackMedia(page);
    await page.goto('/');
    const play = page.getByRole('button', { name: COPY.videoPlay });
    await play.scrollIntoViewIfNeeded();
    await play.focus();
    await page.keyboard.press('Enter');

    const v = page.locator('video.player');
    await expect(v).toBeVisible();
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('VIDEO');
    await expect.poll(() => v.evaluate((e: HTMLVideoElement) => !e.paused && e.currentTime > 0), { timeout: 15_000 }).toBe(true);
    expect(await v.evaluate((e: HTMLVideoElement) => e.controls && e.hasAttribute('playsinline'))).toBe(true);
    // WebKit loads media outside Playwright's request events; playback above already proves the file loaded.
    if (browserName !== 'webkit') expect(media.some((u) => u.endsWith('/media/serge.mp4'))).toBe(true);
    await v.evaluate((e: HTMLVideoElement) => e.pause());
    expect(await v.evaluate((e: HTMLVideoElement) => e.paused)).toBe(true);

    const track = v.locator('track');
    await expect(track).toHaveAttribute('kind', 'captions');
    await expect(track).toHaveAttribute('srclang', 'en');
    expect(await track.getAttribute('src')).toBe('/media/serge.en.vtt');
    const transcript = page.getByRole('link', { name: COPY.videoTranscript });
    await expect(transcript).toHaveAttribute('href', '/media/serge.txt');
    const res = await page.request.get(BASE.video + '/media/serge.txt');
    expect(res.status()).toBe(200);
    const vtt = await page.request.get(BASE.video + '/media/serge.en.vtt');
    expect(await vtt.text()).toContain('WEBVTT');
  });

  test('mouse activation also works', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: COPY.videoPlay }).click();
    await expect.poll(() => page.locator('video.player').evaluate((e: HTMLVideoElement) => !e.paused), { timeout: 15_000 }).toBe(true);
  });

  test('failed load shows the fallback, announces it, and contact actions still work', async ({ page }) => {
    await page.goto('/');
    // A real 404 for the media file (WebKit media loads bypass request interception).
    await page.locator('.video-frame').evaluate((f: HTMLElement) => (f.dataset.src = '/media/does-not-exist.mp4'));
    const frame = page.locator('#video .video-frame');
    const before = (await frame.boundingBox())!;
    await page.getByRole('button', { name: COPY.videoPlay }).click();
    const status = frame.getByRole('status');
    await expect(status).toHaveText(COPY.videoError);
    await expect(status).toBeVisible();
    await expect(status).toHaveAttribute('aria-live', 'polite');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('role'))).toBe('status');
    await expect(page.locator('video.player')).toBeHidden();
    const after = (await frame.boundingBox())!;
    expect(after.width).toBeCloseTo(before.width, 0);
    expect(after.height).toBeCloseTo(before.height, 0);
    await contactRoutesWork(page);
  });

  test('without JavaScript the native player is available with preload none', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: BASE.video });
    const page = await ctx.newPage();
    const media: string[] = [];
    page.on('request', (r) => isVideoRequest(r.url()) && media.push(r.url()));
    await page.goto('/');
    const v = page.locator('video.player-static');
    await expect(v).toHaveAttribute('controls', '');
    await expect(v).toHaveAttribute('preload', 'none');
    await expect(v).toBeVisible();
    await expect(page.getByRole('button', { name: COPY.videoPlay })).toBeHidden();
    // Contact routes need no JavaScript.
    await expect(page.locator('#video').getByRole('link', { name: BOOK })).toHaveAttribute('href', FIXTURE.booking);
    await ctx.close();
  });
});
