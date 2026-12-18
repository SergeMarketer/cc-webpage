import fs from 'node:fs';
import path from 'node:path';
import { formatIssues, validateConfig, type ConfigInput } from '../lib/config';
import { resolveLinks, type ResolvedLinks } from '../lib/hrefs';
import { isIndexable, resolveSiteMode, type SiteMode } from '../lib/mode';
import { detectVideo, type VideoAssets } from '../lib/video';
import { SITE_SETTINGS } from './site';

export type SiteRuntime = {
  mode: SiteMode;
  indexable: boolean;
  settings: ConfigInput;
  links: ResolvedLinks;
  publicDir: string;
  video: VideoAssets;
};

type Env = Record<string, string | undefined>;

function readJson(file: string): ConfigInput {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  const { __fixture: _ignored, ...rest } = raw;
  return rest as ConfigInput;
}

/**
 * Build-time only. Resolves the mode, the settings for that mode, validates them and detects the video.
 * - launch: values come from src/config/site.ts. Fails with the names of unresolved or invalid fields.
 *   CI-only exception: SITE_VALUES_FILE may point at a JSON file of values for a strict-build rehearsal.
 *   It goes through the same validation and is refused on Vercel.
 * - fixture: values come from tests/fixtures/site.fixture.json. Never usable for a launch.
 * - local: values come from site.ts; placeholders are allowed and render as unavailable actions.
 */
export function loadSiteRuntime(env: Env = process.env, cwd: string = process.cwd()): SiteRuntime {
  const mode = resolveSiteMode(env);
  let settings: ConfigInput = SITE_SETTINGS;
  let publicDir = path.join(cwd, 'public');

  if (mode === 'fixture') {
    settings = readJson(path.join(cwd, 'tests/fixtures/site.fixture.json'));
    const which = env.FIXTURE_VIDEO === 'ready' ? 'ready' : 'none';
    publicDir = path.join(cwd, '.fixtures', `public-${which}`);
    if (!fs.existsSync(publicDir)) {
      throw new Error(`Fixture public dir missing: ${publicDir}. Run "node scripts/prepare-fixtures.mjs" first.`);
    }
  } else if (mode === 'launch' && env.SITE_VALUES_FILE) {
    if (env.VERCEL) throw new Error('SITE_VALUES_FILE is not allowed on Vercel. Fill src/config/site.ts instead.');
    settings = readJson(path.resolve(cwd, env.SITE_VALUES_FILE));
  }

  const result = validateConfig(settings, mode === 'launch' ? 'launch' : 'lenient');
  if (!result.ok) {
    throw new Error(`Site configuration is not ready for ${mode}:\n${formatIssues(result.issues)}`);
  }

  const video = detectVideo(settings.VIDEO_PATH, publicDir, (abs) => fs.existsSync(abs) && fs.statSync(abs).isFile());
  return { mode, indexable: isIndexable(mode), settings, links: resolveLinks(settings), publicDir, video };
}
