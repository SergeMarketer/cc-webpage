import type { Locator, Page } from '@playwright/test';

/** Scrolls the page in steps so lazy images load, then returns to the top. */
export async function scrollThrough(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((r) => setTimeout(r, 80));
    window.scrollTo(0, 0);
  });
}

export async function imagesDecoded(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map(async (img) => {
        await img.decode().catch(() => undefined);
      }),
    );
  });
}

export async function boxOf(l: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const b = await l.boundingBox();
  if (!b) throw new Error('no bounding box');
  return b;
}

/** Presses Tab. (Alt+Tab is tried on WebKit, as Safari needs Option to tab to links, but see WEBKIT_TAB_NOTE.) */
export const WEBKIT_TAB_NOTE =
  'Playwright WebKit on Windows does not move focus to links with Tab or Alt+Tab. Verified in Chromium and Firefox; a real Safari check is manual.';

export async function tab(page: Page, opts: { shift?: boolean } = {}): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit';
  const mod = [webkit ? 'Alt' : '', opts.shift ? 'Shift' : ''].filter(Boolean).join('+');
  await page.keyboard.press(mod ? `${mod}+Tab` : 'Tab');
}
