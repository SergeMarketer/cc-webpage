import { describe, expect, it } from 'vitest';
import { motionAction, nextMotionState, type MotionEvent, type MotionState } from '../../src/lib/hero-motion';

const run = (start: MotionState, events: MotionEvent[]): MotionState => events.reduce(nextMotionState, start);

describe('hero motion state', () => {
  it('plays once from the start and holds at the end', () => {
    expect(run('static', ['start', 'playing'])).toBe('playing');
    expect(run('static', ['start', 'playing', 'ended'])).toBe('ended');
  });
  it('lets the visitor pause and resume', () => {
    expect(run('static', ['start', 'playing', 'pause'])).toBe('paused');
    expect(run('static', ['start', 'playing', 'pause', 'playing'])).toBe('playing');
  });
  it('can replay after the end', () => {
    expect(run('static', ['start', 'playing', 'ended', 'playing'])).toBe('playing');
  });
  it('falls back to a manual play button when autoplay is refused', () => {
    expect(run('static', ['start', 'rejected'])).toBe('blocked');
    expect(run('blocked', ['playing'])).toBe('playing');
  });
  it('falls back to the still frame on a load error', () => {
    expect(run('static', ['start', 'error'])).toBe('static');
    expect(run('static', ['start', 'playing', 'error'])).toBe('static');
  });
  it('reduced motion always returns to the still frame, from any state', () => {
    for (const s of ['static', 'loading', 'playing', 'paused', 'ended', 'blocked'] as const) {
      expect(nextMotionState(s, 'reduce')).toBe('static');
    }
  });
  it('never starts playing without a start request', () => {
    expect(nextMotionState('static', 'playing')).toBe('static');
    expect(nextMotionState('static', 'ended')).toBe('static');
  });
  it('maps each state to the one control it offers', () => {
    expect(motionAction('static')).toBeNull();
    expect(motionAction('loading')).toBeNull();
    expect(motionAction('playing')).toBe('pause');
    expect(motionAction('paused')).toBe('play');
    expect(motionAction('blocked')).toBe('play');
    expect(motionAction('ended')).toBe('replay');
  });
});
