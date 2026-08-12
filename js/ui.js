/**
 * ui.js — DOM Rendering, Animations, State-Driven Updates
 * Subscribes to state changes; drives all visual output.
 */

import { subscribe, state, setState } from './state.js';
import * as player from './player.js';
import { QUOTES } from './quotes.js';

// ─── DOM References ────────────────────────────────────────────────────────
const btnPlay           = document.getElementById('btn-play');
const btnPrev           = document.getElementById('btn-prev');
const btnNext           = document.getElementById('btn-next');
const scrubber          = document.getElementById('scrubber');
const volSlider         = document.getElementById('vol-slider');
const ledTitle          = document.getElementById('led-title');
const miniArtist        = document.getElementById('mini-artist');
const ledTime           = document.getElementById('led-time');
const ledDuration       = document.getElementById('led-duration');
const eqBars            = document.querySelectorAll('.eq-bar');
const errorBanner       = document.getElementById('error-banner');
const overlay           = document.getElementById('click-overlay');
const playIcon          = document.getElementById('play-icon');
const pauseIcon         = document.getElementById('pause-icon');
const coverThumb        = document.getElementById('cover-thumb');
const playlistOverlay   = document.getElementById('playlistOverlay');
const playlistBackdrop  = document.getElementById('playlistBackdrop');
const btnPlaylistToggle = document.getElementById('btn-playlist-toggle');
const btnPlaylistClose  = document.getElementById('closePlaylist');
const quoteTriggerBtn   = document.getElementById('quoteTriggerBtn');
const quoteOverlay      = document.getElementById('quoteOverlay');
const quoteBackdrop     = document.getElementById('quoteBackdrop');
const quoteText         = document.getElementById('quoteText');
const quoteLoopBtn      = document.getElementById('quoteLoopBtn');

// ─── Local State ───────────────────────────────────────────────────────────
let pollInterval     = null;
let eqAnimFrame      = null;
let isReducedMotion  = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let overlayDismissed = false;

window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => {
  isReducedMotion = e.matches;
  if (isReducedMotion) {
    coverThumb?.classList.remove('spinning');
    cancelAnimationFrame(eqAnimFrame);
  }
});

// ─── Bind Controls ─────────────────────────────────────────────────────────
export function bindControls() {
  // Play / Pause
  btnPlay?.addEventListener('click', () => {
    if (!state.isReady) return;
    state.isPlaying ? player.pause() : player.play();
  });

  // Next / Prev
  btnNext?.addEventListener('click', () => player.next());
  btnPrev?.addEventListener('click', () => player.prev());

  // Volume
  volSlider?.addEventListener('input', () => {
    const v = parseInt(volSlider.value, 10);
    player.setVolume(v);
    setState({ volume: v });
    localStorage.setItem('retroVolume', String(v));
  });

  // Scrubber — only seek on release to avoid seek spam
  scrubber?.addEventListener('mousedown',  () => setState({ seeking: true }));
  scrubber?.addEventListener('touchstart', () => setState({ seeking: true }), { passive: true });
  scrubber?.addEventListener('change', () => {
    const sec = parseFloat(scrubber.value);
    player.seekTo(sec);
    setState({ seeking: false });
  });

  // Click-to-start overlay
  overlay?.addEventListener('click', () => {
    if (!state.isReady) return;
    overlayDismissed = true;
    overlay.classList.add('hidden');
    player.play();
  }, { once: true });

  overlay?.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && state.isReady) {
      e.preventDefault();
      overlayDismissed = true;
      overlay.classList.add('hidden');
      player.play();
    }
  }, { once: true });

  // Playlist toggle
  btnPlaylistToggle?.addEventListener('click', () => {
    setState({ isPlaylistOpen: !state.isPlaylistOpen, isQuoteOpen: false });
  });

  btnPlaylistClose?.addEventListener('click', () => {
    setState({ isPlaylistOpen: false });
  });

  // Close playlist on backdrop click
  playlistBackdrop?.addEventListener('click', () => {
    setState({ isPlaylistOpen: false });
  });

  // Quote toggle
  quoteTriggerBtn?.addEventListener('click', () => {
    setState({ 
      isQuoteOpen: true, 
      isPlaylistOpen: false,
      quoteIndex: Math.floor(Math.random() * QUOTES.length) 
    });
  });

  quoteLoopBtn?.addEventListener('click', () => {
    setState({ quoteIndex: (state.quoteIndex + 1) % QUOTES.length });
  });

  quoteBackdrop?.addEventListener('click', () => {
    setState({ isQuoteOpen: false });
  });

  // Subscribe: overlays
  subscribe(s => {
    // Playlist
    const pOpen = s.isPlaylistOpen;
    playlistOverlay?.classList.toggle('open', pOpen);
    if (playlistOverlay) playlistOverlay.setAttribute('aria-hidden', String(!pOpen));
    if (btnPlaylistToggle) {
      btnPlaylistToggle.setAttribute('aria-label', pOpen ? 'Close playlist' : 'Open playlist');
      btnPlaylistToggle.setAttribute('aria-expanded', String(pOpen));
    }
    
    // Quote
    const qOpen = s.isQuoteOpen;
    quoteOverlay?.classList.toggle('open', qOpen);
    if (quoteOverlay) quoteOverlay.setAttribute('aria-hidden', String(!qOpen));
    if (quoteText) quoteText.textContent = QUOTES[s.quoteIndex];
  });

  // Subscribe: full render
  subscribe(render);
}

// ─── Main Render ───────────────────────────────────────────────────────────
function render(s) {
  // Error state
  if (s.error) {
    if (errorBanner) {
      errorBanner.textContent = `⚠ ${s.error}`;
      errorBanner.hidden = false;
    }
    return;
  } else if (errorBanner) {
    errorBanner.hidden = true;
  }

  // Overlay — show once API is ready
  if (s.isReady && overlay && !overlayDismissed) {
    overlay.classList.add('api-ready');
  }

  // Play/Pause icon swap
  if (btnPlay) {
    btnPlay.setAttribute('aria-label', s.isPlaying ? 'Pause' : 'Play');
    playIcon?.classList.toggle('hidden', s.isPlaying);
    pauseIcon?.classList.toggle('hidden', !s.isPlaying);
  }

  // Album art spin
  if (!isReducedMotion) {
    coverThumb?.classList.toggle('spinning', s.isPlaying);
  }
  document.body.classList.toggle('playing', s.isPlaying);

  // Update cover + artist on track change
  if (s.isReady) {
    const vd = player.getVideoData();
    if (vd?.video_id) _updateCoverThumb(vd.video_id);
  }

  // LED title marquee
  if (ledTitle) {
    const title = s.title || '…';
    if (ledTitle.textContent !== title) {
      ledTitle.textContent = title;
    }
  }

  // Artist display
  if (miniArtist && s.artist !== undefined) {
    miniArtist.textContent = s.artist || '';
  }

  // Volume slider sync
  if (volSlider) volSlider.value = s.volume;

  // EQ bars
  if (s.isPlaying && !isReducedMotion) {
    startEQ();
  } else {
    stopEQ();
  }

  // Time polling
  if (s.isPlaying) {
    startPoll();
  } else {
    stopPoll();
    _updateScrubber();
  }
}

// ─── Time Polling ──────────────────────────────────────────────────────────
function startPoll() {
  if (pollInterval) return;
  pollInterval = setInterval(_updateScrubber, 250);
}

function stopPoll() {
  if (pollInterval) { clearInterval(pollInterval); pollInterval = null; }
}

function _updateScrubber() {
  if (state.seeking) return;
  const cur = player.getCurrentTime();
  const dur = player.getDuration();

  if (ledTime)     ledTime.textContent     = _fmt(cur);
  if (ledDuration) ledDuration.textContent = _fmt(dur);

  if (scrubber && isFinite(dur) && dur > 0) {
    scrubber.max   = dur;
    scrubber.value = cur;
    scrubber.setAttribute('aria-valuenow', Math.round(cur));
    scrubber.setAttribute('aria-valuemax', Math.round(dur));
    // Fill gradient on inline progress
    const pct = (cur / dur) * 100;
    scrubber.style.background =
      `linear-gradient(90deg, var(--burnt-orange) ${pct}%, rgba(255,255,255,0.1) ${pct}%)`;
  }

  // Continuously catch late-loading metadata
  const vd = player.getVideoData();
  if (vd?.title && vd.title !== state.title) {
    setState({ title: vd.title });
  }
  if (vd?.video_id) {
    _updateCoverThumb(vd.video_id);
  }
}

function _updateCoverThumb(videoId) {
  if (coverThumb && videoId) {
    const newSrc = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
    if (coverThumb.dataset.videoId !== videoId) {
      coverThumb.dataset.videoId = videoId;
      coverThumb.src = newSrc;
      coverThumb.alt = state.title;
    }
  }
}


// ─── EQ Bars ───────────────────────────────────────────────────────────────
let eqRunning = false;

function startEQ() {
  if (eqRunning || isReducedMotion) return;
  eqRunning = true;
  _animateEQ();
}

function stopEQ() {
  eqRunning = false;
  cancelAnimationFrame(eqAnimFrame);
}

function _animateEQ() {
  if (!eqRunning) return;
  eqBars.forEach(bar => {
    const h = Math.random() * 0.65 + 0.15;
    bar.style.transform = `scaleY(${h})`;
  });
  eqAnimFrame = requestAnimationFrame(() => {
    setTimeout(_animateEQ, 110 + Math.random() * 90);
  });
}

// ─── Helpers ───────────────────────────────────────────────────────────────
function _fmt(sec) {
  if (!isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
