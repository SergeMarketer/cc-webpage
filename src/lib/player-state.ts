export type PlayerState = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
export type PlayerEvent = 'activate' | 'playing' | 'pause' | 'ended' | 'error' | 'play-rejected';

export function nextPlayerState(state: PlayerState, event: PlayerEvent): PlayerState {
  switch (event) {
    case 'activate':
      return state === 'idle' || state === 'error' ? 'loading' : state;
    case 'playing':
      return state === 'loading' || state === 'paused' || state === 'playing' ? 'playing' : state;
    case 'pause':
    case 'ended':
      return state === 'playing' ? 'paused' : state;
    case 'error':
    case 'play-rejected':
      return state === 'loading' || state === 'playing' || state === 'paused' ? 'error' : state;
  }
}
