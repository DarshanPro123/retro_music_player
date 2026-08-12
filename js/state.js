/**
 * state.js — Central State + Pub/Sub
 * Plain object + subscriber list; no framework ceremony.
 */

const state = {
  isReady: false,
  isPlaying: false,
  currentIndex: 0,
  seeking: false,
  currentTime: 0,
  duration: 0,
  volume: parseInt(localStorage.getItem('retroVolume') ?? '80', 10),
  title: 'Loading…',
  artist: '',
  error: null,
  isPlaylistOpen: false,
  isQuoteOpen: false,
  quoteIndex: 0,
};

const listeners = new Set();

export function setState(patch) {
  Object.assign(state, patch);
  listeners.forEach(fn => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  // Immediately call with current state so subscriber can initialise
  fn(state);
}

export function unsubscribe(fn) {
  listeners.delete(fn);
}

export { state };
