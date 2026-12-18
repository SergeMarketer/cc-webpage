import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { BASE, COPY, LAUNCH_REHEARSAL as L } from '../fixtures/expected';

test.describe('Q07 SEO and sharing (launch-mode build over HTTP)', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'chromium-1440', 'HTTP-level checks run once');
  });
  test.use({ baseURL: BASE.launch });

  const meta = (page: import('@playwright/test').Page, sel: string) => page.locator(sel).getAttribute('content');

  test('title, description, canonical and Open Graph', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(COPY.title);
    expect(await meta(page, 'meta[name=description]')).toBe(COPY.description);
    await expect(page.locator('link[rel=canonical]')).toHaveCount(1);
    expect(await page.locator('link[rel=canonical]').getAttribute('href')).toBe(L.canonical);
    expect(await meta(page, 'meta[property="og:title"]')).toBe(COPY.title);
    expect(await meta(page, 'meta[property="og:description"]')).toBe(COPY.description);
    expect(await meta(page, 'meta[property="og:type"]')).toBe('website');
    expect(await meta(page, 'meta[property="og:url"]')).toBe(L.canonical);
    expect(await meta(page, 'meta[property="og:image"]')).toBe(`${L.origin}/og.jpg`);
    expect(await meta(page, 'meta[property="og:image:alt"]')).toBe(COPY.ogAlt);
    await expect(page.locator('meta[name=robots]')).toHaveCount(0);
    expect(await page.locator('html').getAttribute('lang')).toBe('en');
    await expect(page.locator('meta[charset]')).toHaveCount(1);
    await expect(page.locator('meta[name=viewport]')).toHaveCount(1);
  });

  test('share image responds with a 1200 x 630 JPEG', async ({ request }) => {
    const r = await request.get('/og.jpg');
    expect(r.status()).toBe(200);
    expect(r.headers()['content-type']).toBe('image/jpeg');
    const m = await sharp(await r.body()).metadata();
    expect([m.width, m.height, m.format]).toEqual([1200, 630, 'jpeg']);
  });

  test('robots.txt allows crawling and points to the absolute sitemap index', async ({ request }) => {
    const r = await request.get('/robots.txt');
    expect(r.status()).toBe(200);
    const body = await r.text();
    expect(body).toContain('User-agent: *');
    expect(body).toContain('Allow: /');
    expect(body).not.toMatch(/Disallow:\s*\//);
    expect(body).toContain(`Sitemap: ${L.origin}/sitemap-index.xml`);
  });

  test('sitemap index and child list only the canonical home page', async ({ request }) => {
    const idx = await (await request.get('/sitemap-index.xml')).text();
    const children = [...idx.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
    expect(children).toEqual([`${L.origin}/sitemap-0.xml`]);
    const child = await request.get(new URL(children[0]!).pathname);
    expect(child.status()).toBe(200);
    const urls = [...(await child.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
    expect(urls).toEqual([L.canonical]);
  });
});

test.describe('Q07 preview output is noindex', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'chromium-1440', 'HTTP-level checks run once');
  });
  test('preview HTML carries a noindex directive and robots.txt has no sitemap line', async ({ page, request }) => {
    await page.goto('/');
    expect(await page.locator('meta[name=robots]').getAttribute('content')).toMatch(/noindex/);
    const body = await (await request.get('/robots.txt')).text();
    expect(body).not.toContain('Sitemap:');
  });
});
