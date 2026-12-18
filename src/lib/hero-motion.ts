/**
 * State of the hero animation. 'static' means the still final frame is showing (reduced motion, no JS yet,
 * load error). The animation plays once and holds on its last frame ('ended'); it never loops.
 */
export type MotionState = 'static' | 'loading' | 'playing' | 'paused' | 'ended' | 'blocked';
export type MotionEvent = 'start' | 'playing' | 'pause' | 'ended' | 'rejected' | 'error' | 'reduce';
export type MotionAction = 'pause' | 'play' | 'replay';

export function nextMotionState(state: MotionState, event: MotionEvent): MotionState {
  switch (event) {
    case 'reduce':
    case 'error':
      return 'static';
    case 'start':
      return state === 'static' ? 'loading' : state;
    case 'playing':
      return state === 'static' ? 'static' : 'playing';
    case 'pause':
      return state === 'playing' ? 'paused' : state;
    case 'ended':
      return state === 'playing' ? 'ended' : state;
    case 'rejected':
      return state === 'loading' ? 'blocked' : state;
  }
}

/** The single control offered in each state (WCAG 2.2.2: moving content over 5 s needs a pause mechanism). */
export function motionAction(state: MotionState): MotionAction | null {
  switch (state) {
    case 'playing':
      return 'pause';
    case 'paused':
    case 'blocked':
      return 'play';
    case 'ended':
      return 'replay';
    default:
      return null;
  }
}
