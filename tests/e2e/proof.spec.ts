import { expect, test } from '@playwright/test';
import { BOOK, COPY, FIXTURE } from '../fixtures/expected';

test.describe('S05 proof', () => {
  test('both cards match the approved text with figures intact', async ({ page }) => {
    await page.goto('/');
    const w = page.locator('#work');
    await expect(w.getByRole('heading', { level: 2 })).toHaveText(COPY.workH2);
    const cards = w.locator('article');
    await expect(cards).toHaveCount(2);
    for (const [i, [h, paras]] of COPY.cases.entries()) {
      await expect(cards.nth(i).getByRole('heading', { level: 3 })).toHaveText(h);
      await expect(cards.nth(i).locator('p')).toHaveText(paras);
    }
    const school = await cards.nth(0).innerText();
    for (const f of ['~15–20 daily billing and support inquiries', '10+ hours/week', 'running for 18+ months', 'retainer for 12+ months']) {
      expect(school).toContain(f);
    }
    const videos = await cards.nth(1).innerText();
    for (const f of ['tag 60,000 user-generated product videos', 'Each got 13 structured tags', 'unattended in 15 days']) {
      expect(videos).toContain(f);
    }
    // Source discipline: nothing the proof file forbids or does not establish.
    const all = school + videos;
    expect(all).not.toMatch(/\$12k|26%|38%|22%|\$9k|custom agent|agent/i);
  });

  test('cards precede exactly two non-link badges, then the booking CTA', async ({ page }) => {
    await page.goto('/');
    const w = page.locator('#work');
    const badges = w.locator('.badge');
    await expect(badges).toHaveText(COPY.badges);
    await expect(badges).toHaveCount(2);
    await expect(w.locator('.badge a, .badge button, a .badge, button .badge')).toHaveCount(0);
    await expect(w.locator('.badge[tabindex]')).toHaveCount(0);
    await expect(w.locator('a')).toHaveCount(1); // the consultation CTA only (the animation control is a button)
    const lastCard = (await w.locator('article').last().boundingBox())!;
    const firstBadge = (await badges.first().boundingBox())!;
    const cta = (await w.getByRole('link', { name: BOOK }).boundingBox())!;
    expect(firstBadge.y).toBeGreaterThanOrEqual(lastCard.y + lastCard.height - 1);
    expect(cta.y).toBeGreaterThan(firstBadge.y);
    await expect(w.getByRole('link', { name: BOOK })).toHaveAttribute('href', FIXTURE.booking);
  });

  test('on wide screens the two cards sit in one row', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 1024, 'row layout is for 1024 and up');
    await page.goto('/');
    const [a, b] = [await page.locator('#work article').nth(0).boundingBox(), await page.locator('#work article').nth(1).boundingBox()];
    expect(Math.abs(a!.y - b!.y)).toBeLessThan(2);
    expect(b!.x).toBeGreaterThan(a!.x);
  });
});
