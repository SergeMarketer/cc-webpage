# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single static landing page (Astro, strict TypeScript, plain CSS) for Serge's automation services. The brief's copy, offer structure and contact contract are fixed: page copy lives verbatim in `src/content/copy.ts` and must not be reworded casually. No server, forms, analytics, embeds or client framework; the only browser JS is the video player in `src/components/VideoSection.astro`. Node 24.x, npm.

## Commands

```bash
npm run dev:demo          # full local demo: fixture contact values + playable fixture video
npm run dev               # tracked config; unset contact values render as unavailable actions
npm run check             # astro check + tsc --noEmit (strict, includes tests)
npm run test:unit         # Vitest (tests/unit)
npx vitest run tests/unit/video.test.ts            # one unit file
npx vitest run -t "rejects traversal"              # one unit test by name
npm run test:e2e          # builds the 3 test builds (pretest:e2e), then runs all Playwright projects
npx playwright test --project=chromium-1440 tests/e2e/offers.spec.ts   # one spec, one project
npm run lhci              # Lighthouse CI, 3 runs mobile + desktop, against the launch-rehearsal build
npm run build:launch      # strict launch build; fails until the 4 values in src/config/site.ts are real
```

Playwright's `webServer` serves three prebuilt directories on fixed ports (`scripts/serve-static.mjs`, a Range-capable static server): `dist-fixture` (4321, no video), `dist-fixture-video` (4322, playable video), `dist-launch-rehearsal` (4323). Specs read `baseURL` from the project (4321) and switch to `BASE.video`/`BASE.launch` from `tests/fixtures/expected.ts` where needed. **If you change `src/`, rebuild before running a single spec directly** (`npm run build:fixture && npm run build:fixture:video && npm run build:launch-rehearsal`); `pretest:e2e` only runs for `npm run test:e2e`.

Screenshot baselines (`tests/e2e/visual.spec.ts-snapshots/`, Chromium only, captured on Windows) change only on purpose: look at the new image, then `npx playwright test visual --update-snapshots`.

## Architecture

**Build modes are the central idea.** `src/lib/mode.ts` resolves `SITE_MODE` (`launch | fixture | local`; `VERCEL_ENV=production` implies launch, preview implies local). `src/config/resolve.ts#loadSiteRuntime` is the single build-time entry point: it picks the settings source, validates it (`src/lib/config.ts`), resolves links (`src/lib/hrefs.ts`) and detects the video (`src/lib/video.ts`). It is called from `astro.config.mjs`, `pages/index.astro` and `pages/robots.txt.ts`, so a bad launch config fails the whole build with every offending field named.

- `launch`: values from `src/config/site.ts` (the only place public contact values live; currently `TO FILL BEFORE LAUNCH`). Indexable, robots.txt lists the sitemap. `SITE_VALUES_FILE` (a JSON file) is a rehearsal-only escape hatch, refused on Vercel, still fully validated.
- `local`: same file, placeholders allowed; unset actions render as unavailable (no `href`, no dummy link). `noindex`.
- `fixture`: values from `tests/fixtures/site.fixture.json` and a throwaway public dir under `.fixtures/` (made by `scripts/prepare-fixtures.mjs`) so a real `public/media/serge.mp4` can never change fixture results and fixture media can never reach a launch build. Refused on Vercel production. `noindex`.

**Pure logic lives in `src/lib/`** with no Astro imports so Vitest can test it directly. `player-state.ts` is deliberately separate from `video.ts` because the browser bundle imports the former and `video.ts` uses `node:path`.

**Video has three build-time/runtime states** (empty / ready / error). Empty vs ready is decided at build time by file existence under `public/media/` (companion `.en.vtt` and `.txt` are derived from the basename and only rendered when present). The `<video>` gets its `src` only after the Play click; nothing is requested before that.

**Copy vs. tests.** `tests/fixtures/expected.ts` holds an independent copy of the approved text and fixture hrefs. It is intentionally not imported from `src/` so editing app copy cannot silently rewrite both sides of an assertion. When copy legitimately changes, update both. The contact contract (5 booking anchors, 4 mailto, 2 LinkedIn, in specific sections) is asserted in `links.spec.ts`.

**Private proof source.** `positioning/proof-points.md` is the sole authority for proof claims and contains private notes (other clients, dollar figures). `tests/unit/proof.test.ts` checks published figures against named sections of it, and `release.spec.ts` fails if its content or fixture data appears in `dist-launch-rehearsal/`. Never copy it into `public/` or `src/`. Keep page copy free of em dashes, emoji and anything the source forbids (e.g. no dollar figure or revenue claim for the language-school case).

## Gotchas

- Images are generated at build time from `src/assets/{style.png,me1.jpg,me2.jpg}` (the brief said WebP; originals are PNG/JPG). `public/og.jpg` is committed output of `node scripts/make-og.mjs`.
- Playwright WebKit on Windows does not Tab to links, so keyboard-focus specs skip WebKit (`WEBKIT_TAB_NOTE` in `tests/e2e/helpers.ts`); WebKit also bypasses request interception for media, so the failed-video test points `data-src` at a real 404.
- `release.spec.ts` shells out to `astro build` with scrubbed env to prove the production guards; it has its own Playwright project and is excluded from the browser projects.
- The Vercel production build is plain `npm run build` (launch mode is implied by `VERCEL_ENV`). See `README.md` for the full launch checklist and the credit-window assumption (30 days from the audit date) that Serge still has to confirm.
- The header is `position: sticky` (owner's decision, overriding the brief's "normal flow"). `#top` is a separate zero-height, non-sticky `<div>` before the header, because an anchor link to an already-stuck header does not scroll. `html { scroll-padding-top }` (136px phones, 88px from 768) keeps section headings and focused elements out from under it; adjust it if the header height changes.
- The hero visual is `HeroMotion.astro`: a still final frame (`hero-final-frame.png`) is always in the HTML; JS swaps in `where-the-work-gets-stuck.mp4` (muted, plays once, holds its last frame, no loop) only when `prefers-reduced-motion` is not `reduce`. A Pause/Play/Replay button is required (WCAG 2.2.2, the clip is over 5 s); its logic is `src/lib/hero-motion.ts`. This is separate from the video *section* at the bottom, whose `/media/` file is optional. Visual-regression specs force `reducedMotion: 'reduce'` so baselines use the still; motion is tested in `hero-motion.spec.ts`. The brief's hero portrait (`me1.jpg`) was removed from the page by request and now only feeds `public/og.jpg`.
- `MotionFrame.astro` serves both animations: the hero (`autoplay`) and the My work product-videos card (press-to-play, loads nothing until pressed). Each has a committed still of its last frame in `src/assets/`; re-extract it if a video changes.
