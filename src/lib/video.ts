import path from 'node:path';
import { validateMediaPath, validateVideoPath } from './config';

export type VideoAssets =
  | { state: 'empty'; src: string }
  | { state: 'ready'; src: string; captions?: string; transcript?: string };

function assertSafe(p: string, check: (v: string) => string | null): void {
  const msg = check(p);
  if (msg) throw new Error(msg);
}

export function deriveCompanionPaths(videoPath: string): { captions: string; transcript: string } {
  assertSafe(videoPath, validateVideoPath);
  const base = videoPath.replace(/\.mp4$/i, '');
  return { captions: `${base}.en.vtt`, transcript: `${base}.txt` };
}

/** Maps a /media/... URL path to an absolute file inside <publicDir>/media. Throws on anything else. */
export function resolveMediaFile(videoPath: string, publicDir: string): string {
  assertSafe(videoPath, validateMediaPath);
  const mediaRoot = path.resolve(publicDir, 'media');
  const abs = path.resolve(publicDir, `.${decodeURIComponent(videoPath)}`);
  if (!abs.startsWith(mediaRoot + path.sep)) throw new Error('VIDEO_PATH escapes public/media');
  return abs;
}

export function detectVideo(videoPath: string, publicDir: string, exists: (abs: string) => boolean): VideoAssets {
  const file = resolveMediaFile(videoPath, publicDir);
  if (!exists(file)) return { state: 'empty', src: videoPath };
  const companions = deriveCompanionPaths(videoPath);
  const out: VideoAssets = { state: 'ready', src: videoPath };
  if (exists(resolveMediaFile(companions.captions, publicDir))) out.captions = companions.captions;
  if (exists(resolveMediaFile(companions.transcript, publicDir))) out.transcript = companions.transcript;
  return out;
}

export { nextPlayerState } from './player-state';
export type { PlayerEvent, PlayerState } from './player-state';
