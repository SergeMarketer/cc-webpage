import { defineConfig, devices } from '@playwright/test';

/** Servers: 4321 fixture build without video, 4322 fixture build with a playable video, 4323 launch-mode rehearsal build. */
export const URLS = {
  empty: 'http://127.0.0.1:4321',
  video: 'http://127.0.0.1:4322',
  launch: 'http://127.0.0.1:4323',
};

const chromium = (name: string, width: number, height: number) => ({
  name,
  testIgnore: /release\.spec\.ts/,
  use: { ...devices['Desktop Chrome'], viewport: { width, height }, baseURL: URLS.empty },
});

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: 'disabled' } },
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure', reducedMotion: 'no-preference' },
  projects: [
    chromium('chromium-360', 360, 800),
    chromium('chromium-768', 768, 1024),
    chromium('chromium-1440', 1440, 900),
    chromium('chromium-1920', 1920, 1080),
    { name: 'webkit-390', testIgnore: /release\.spec\.ts/, use: { ...devices['Desktop Safari'], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: false, baseURL: URLS.empty } },
    { name: 'release', testMatch: /release\.spec\.ts/, timeout: 240_000 },
    { name: 'firefox-1440', testIgnore: /release\.spec\.ts/, use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 }, baseURL: URLS.empty } },
  ],
  // release.spec.ts runs builds and file scans only, in its own browserless project.
  webServer: [
    { command: 'node scripts/serve-static.mjs dist-fixture 4321', url: URLS.empty, reuseExistingServer: !process.env.CI },
    { command: 'node scripts/serve-static.mjs dist-fixture-video 4322', url: URLS.video, reuseExistingServer: !process.env.CI },
    { command: 'node scripts/serve-static.mjs dist-launch-rehearsal 4323', url: URLS.launch, reuseExistingServer: !process.env.CI },
  ],
});
