import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { deriveCompanionPaths, detectVideo, nextPlayerState, resolveMediaFile } from '../../src/lib/video';

const pub = path.resolve('/site/public');

describe('video path handling', () => {
  it('derives caption and transcript names from the basename', () => {
    expect(deriveCompanionPaths('/media/serge.mp4')).toEqual({
      captions: '/media/serge.en.vtt',
      transcript: '/media/serge.txt',
    });
    expect(deriveCompanionPaths('/media/intro-2.mp4')).toEqual({
      captions: '/media/intro-2.en.vtt',
      transcript: '/media/intro-2.txt',
    });
  });
  it('resolves inside public/media', () => {
    expect(resolveMediaFile('/media/serge.mp4', pub)).toBe(path.join(pub, 'media', 'serge.mp4'));
  });
  it.each(['/media/../x.mp4', '/other/x.mp4', 'https://x.test/a.mp4', '/media/a.mp4?x', '//x/media/a.mp4'])(
    'refuses unsafe path %s',
    (p) => expect(() => resolveMediaFile(p, pub)).toThrow(),
  );
});

describe('detectVideo', () => {
  const has = (set: string[]) => (abs: string) => set.map((s) => path.join(pub, s)).includes(abs);
  it('is empty when the mp4 is missing (even if companions exist)', () => {
    const r = detectVideo('/media/serge.mp4', pub, has(['media/serge.en.vtt']));
    expect(r.state).toBe('empty');
  });
  it('is ready with no companions when only the mp4 exists', () => {
    expect(detectVideo('/media/serge.mp4', pub, has(['media/serge.mp4']))).toEqual({
      state: 'ready',
      src: '/media/serge.mp4',
    });
  });
  it('adds captions and transcript only when each file exists', () => {
    expect(detectVideo('/media/serge.mp4', pub, has(['media/serge.mp4', 'media/serge.en.vtt']))).toEqual({
      state: 'ready',
      src: '/media/serge.mp4',
      captions: '/media/serge.en.vtt',
    });
    expect(detectVideo('/media/serge.mp4', pub, has(['media/serge.mp4', 'media/serge.txt']))).toEqual({
      state: 'ready',
      src: '/media/serge.mp4',
      transcript: '/media/serge.txt',
    });
  });
  it('throws for an invalid configured path', () => {
    expect(() => detectVideo('/media/../a.mp4', pub, () => true)).toThrow();
  });
});

describe('nextPlayerState', () => {
  it('walks the happy path', () => {
    let s = nextPlayerState('idle', 'activate');
    expect(s).toBe('loading');
    s = nextPlayerState(s, 'playing');
    expect(s).toBe('playing');
    s = nextPlayerState(s, 'pause');
    expect(s).toBe('paused');
    s = nextPlayerState(s, 'playing');
    expect(s).toBe('playing');
    expect(nextPlayerState(s, 'ended')).toBe('paused');
  });
  it('errors from loading or playing, and rejected play()', () => {
    expect(nextPlayerState('loading', 'error')).toBe('error');
    expect(nextPlayerState('playing', 'error')).toBe('error');
    expect(nextPlayerState('loading', 'play-rejected')).toBe('error');
  });
  it('never starts playback without an activation', () => {
    expect(nextPlayerState('idle', 'playing')).toBe('idle');
    expect(nextPlayerState('idle', 'pause')).toBe('idle');
  });
  it('error is sticky except for a fresh activation', () => {
    expect(nextPlayerState('error', 'playing')).toBe('error');
    expect(nextPlayerState('error', 'activate')).toBe('loading');
  });
});
