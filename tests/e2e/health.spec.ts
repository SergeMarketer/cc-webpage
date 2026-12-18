import { expect, test, type Page } from '@playwright/test';
import { BASE } from '../fixtures/expected';
import { imagesDecoded, scrollThrough } from './helpers';

function attachListeners(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`console.error: ${m.text()}`));
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`http ${r.status()}: ${r.url()}`));
  return problems;
}

for (const [label, base] of [['no video', BASE.empty], ['playable video', BASE.video]] as const) {
  test(`Q04 page health (${label})`, async ({ page }) => {
    const problems = attachListeners(page); // before navigation
    await page.goto(base + '/');
    await scrollThrough(page);
    await imagesDecoded(page);
    const dims = await page.evaluate(() =>
      Array.from(document.images).map((i) => ({ src: i.currentSrc, w: i.naturalWidth, h: i.naturalHeight, complete: i.complete })),
    );
    expect(dims.length).toBeGreaterThanOrEqual(3);
    for (const d of dims) {
      expect(d.complete, d.src).toBe(true);
      expect(d.w, d.src).toBeGreaterThan(0);
      expect(d.h, d.src).toBeGreaterThan(0);
    }
    // No remote image requests.
    for (const d of dims) expect(new URL(d.src).origin).toBe(new URL(base).origin);
    expect(problems).toEqual([]);
  });
}
