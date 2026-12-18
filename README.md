# Serge: automation services landing page

One static page (Astro, strict TypeScript, plain CSS). Browser JavaScript is limited to the optional video player.
No server, database, forms, analytics or third-party embeds.

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install from the lockfile (Node 24.x). |
| `npm run dev` | Dev server with the tracked config. Unset contact values render as unavailable actions. |
| `npm run dev:demo` | **Full local demo.** Fixture contact values and a playable fixture video, so every CTA, the SEO tags and the player work. |
| `npm run build` | Production build. Mode comes from the environment (see below). **This is the Vercel build command.** |
| `npm run build:launch` | Strict launch build locally. Fails until the four launch values are filled in. |
| `npm run build:launch-rehearsal` | Strict launch build using `tests/fixtures/launch-ready.json` (valid, clearly fake values). Proves the production path works. Refused on Vercel. |
| `npm run build:fixture` / `build:fixture:video` | Fixture builds without / with a playable video (output in `dist-fixture*`). |
| `npm run serve` | Serve the last `dist/` build. |
| `npm run check` | `astro check` plus `tsc --noEmit` (strict). |
| `npm run test:unit` | Vitest: config validation, hrefs, video logic, proof checks. |
| `npm run test:e2e` | Builds the three test builds, then runs Playwright (Chromium 360/768/1440/1920, WebKit 390, Firefox 1440, plus the release guards). |
| `npm run lhci` | Lighthouse CI, 3 runs each for mobile and desktop, against the launch-mode static output. |

Update screenshot baselines only after looking at them: `npx playwright test visual --update-snapshots`.

## Build modes

| Mode | When | Contact values | Indexing |
| --- | --- | --- | --- |
| `launch` | `SITE_MODE=launch`, or `VERCEL_ENV=production` | `src/config/site.ts`. **Must all be valid or the build fails**, naming each field. | Indexable. robots.txt lists the sitemap. |
| `local` | default, Vercel preview | `src/config/site.ts`. Placeholders are allowed and render as unavailable actions (no dummy links). | `noindex` |
| `fixture` | `SITE_MODE=fixture` (tests, `dev:demo`) | `tests/fixtures/site.fixture.json`. Refused on Vercel production. | `noindex` |

Fixture data and fixture media are never read by a launch build and are not in `dist/` (checked by `release.spec.ts`).

## Launch values (`src/config/site.ts`, the only place)

| Key | Value |
| --- | --- |
| `CONTACT_EMAIL` | One plain address. No scheme, spaces or query. Becomes `mailto:<address>`. |
| `BOOKING_URL` | Absolute HTTPS consultation calendar URL. Query and fragment are kept exactly as given. |
| `LINKEDIN_URL` | `https://www.linkedin.com/in/<name>` (or `linkedin.com`). |
| `SITE_URL` | HTTPS origin, for example `https://www.example.com`. Used for canonical, Open Graph, sitemap and robots. |
| `VIDEO_PATH` | `/media/serge.mp4` by default. Must stay inside `public/media/`. |

## Vercel handoff

1. Import the Git repository. Root directory is the folder with `package.json`. Preset **Astro**, Node **24.x**, install `npm ci`, build `npm run build`, output `dist`. (`vercel.json` already says so.) No adapter is needed.
2. Fill the four launch values in `src/config/site.ts`. **Confirm the credit window**: the page says the $500 is credited if the diagnostic is booked within 30 days of the audit, and the build assumes the clock starts on the audit date.
3. Open a pull request. Check the preview deployment (it is `noindex`): click the real booking, email and LinkedIn destinations, review mobile screenshots, and require the CI checks before merging.
4. When you are ready to publish: attach the production domain, set DNS, confirm HTTPS, release from `main`. A production deployment builds in launch mode automatically, so it fails rather than ship placeholders. Then repeat the SEO checks (`tests/e2e/seo.spec.ts` logic) and a manual smoke test on the live URL. If a key path fails, promote the previous deployment in Vercel and retest.

## Adding the video

1. Put the file at `public/media/serge.mp4` (H.264 video, AAC audio).
2. For a spoken video also add reviewed English captions `public/media/serge.en.vtt` and a transcript `public/media/serge.txt` (same basename). The caption track and the "Read the transcript" link only render when those files exist.
3. Redeploy. The build detects the file and switches the page from "Video coming soon" to the Play button. Nothing is requested until a visitor presses Play.
4. To use another filename, change `VIDEO_PATH` in `src/config/site.ts` (it must stay under `/media/` and end in `.mp4`).

Check the video with real captions on a phone before launch (native controls, inline playback).

## Content rules

Approved copy is in `src/content/copy.ts`; proof figures are checked against `positioning/proof-points.md` by `tests/unit/proof.test.ts`. That file is a private source: it is not part of the build and `release.spec.ts` fails if its content reaches `dist/`. Keep copy free of em dashes, emoji and hype.

## Assets

`src/assets/style.png` (reference art, 7680 x 4320, used for the video section poster), `me1.jpg` (used only for the share image), `me2.jpg` (stage photo), `where-the-work-gets-stuck.mp4` (hero animation) and `hero-final-frame.png` (its last frame, the reduced-motion and no-JavaScript fallback). `60000-videos-tagged.mp4` and `60000-videos-final-frame.png` do the same for the product-videos card in My work, except it never autoplays: the still shows with a Play animation button and nothing loads until it is pressed. If the hero video is replaced, re-extract the frame: `ffmpeg -i <video> -vf "select=eq(n\,<last frame number>)" -frames:v 1 src/assets/hero-final-frame.png`. Responsive AVIF/WebP/JPEG variants are generated at build time. The share image `public/og.jpg` is generated with `node scripts/make-og.mjs`. Inter variable (SIL Open Font License, see `src/assets/fonts/Inter-OFL-LICENSE.txt`) is self-hosted.
