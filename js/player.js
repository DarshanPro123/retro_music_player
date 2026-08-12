/**
 * player.js — YouTube IFrame API wrapper + bridge
 * Dynamically injects the YT script, constructs YT.Player,
 * exposes guarded control methods, and pipes state changes.
 */

import { setState, state } from "./state.js";

const PLAYLIST_ID = "PL6rdwy5VRWQM-09PBhMEY2hFYr5_ty4Zl"; // list of songs in one video and that playslit
// const PLAYLIST_ID = "PLgCV-sHZhmPKB66J63T3oKxNulUcEIIMb";// for the whole list of small songs total=400
// const PLAYLIST_ID = "PLgCV-sHZhmPLQiEoJ1yBIWxhgjkaomMmD"; // for the whole list of small songs 200
let ytPlayer = null;
let apiLoadTimeout = null;

// ─── Public API ────────────────────────────────────────────────────────────

export function initPlayer() {
  // Inject the YT IFrame API script dynamically
  const tag = document.createElement("script");
  tag.src = "https://www.youtube.com/iframe_api";
  tag.onerror = () => {
    setState({
      error: "YouTube API failed to load. Check your connection or ad-blocker.",
    });
  };
  document.head.appendChild(tag);

  // Timeout guard if onYouTubeIframeAPIReady never fires (e.g. blocked)
  apiLoadTimeout = setTimeout(() => {
    if (!state.isReady) {
      setState({
        error: "YouTube API timed out. Check your connection or ad-blocker.",
      });
    }
  }, 10000);
}

export function play() {
  if (!state.isReady) return;
  ytPlayer.playVideo();
}

export function pause() {
  if (!state.isReady) return;
  ytPlayer.pauseVideo();
}

export function next() {
  if (!state.isReady) return;
  ytPlayer.nextVideo();
}

export function prev() {
  if (!state.isReady) return;
  ytPlayer.previousVideo();
}

export function setVolume(v) {
  if (!state.isReady) return;
  const vol = Math.max(0, Math.min(100, v));
  ytPlayer.setVolume(vol);
  localStorage.setItem("retroVolume", String(vol));
}

export function seekTo(seconds) {
  if (!state.isReady) return;
  ytPlayer.seekTo(seconds, true);
}

export function playVideoAt(index) {
  if (!state.isReady) return;
  ytPlayer.playVideoAt(index);
}

export function getPlaylist() {
  if (!state.isReady) return [];
  return ytPlayer.getPlaylist() || [];
}

export function getCurrentTime() {
  if (!state.isReady) return 0;
  return ytPlayer.getCurrentTime() || 0;
}

export function getDuration() {
  if (!state.isReady) return 0;
  return ytPlayer.getDuration() || 0;
}

export function getVideoData() {
  if (!state.isReady) return {};
  try {
    return ytPlayer.getVideoData() || {};
  } catch {
    return {};
  }
}

// ─── YT IFrame API Callback ────────────────────────────────────────────────

window.onYouTubeIframeAPIReady = function () {
  clearTimeout(apiLoadTimeout);

  ytPlayer = new YT.Player("yt-iframe", {
    height: "0",
    width: "0",
    playerVars: {
      listType: "playlist",
      list: PLAYLIST_ID,
      controls: 0,
      disablekb: 1,
      autoplay: 0,
      rel: 0,
      modestbranding: 1,
      iv_load_policy: 3,
    },
    events: {
      onReady: _onReady,
      onStateChange: _onStateChange,
      onError: _onError,
    },
  });
};

function _onReady(event) {
  // Set initial volume from persisted state
  event.target.setVolume(state.volume);
  setState({ isReady: true, error: null });
  // Import playlist module dynamically to avoid circular dependency
  import("./playlist.js").then((m) => m.buildPlaylist());
}

function _onStateChange(event) {
  const YTState = YT.PlayerState;
  const s = event.data;

  const isPlaying = s === YTState.PLAYING;
  const isBuffering = s === YTState.BUFFERING;
  const idx = ytPlayer.getPlaylistIndex();
  const videoData = _safeGetVideoData();

  setState({
    isPlaying,
    isBuffering,
    currentIndex: idx >= 0 ? idx : state.currentIndex,
    title: videoData.title || state.title,
  });

  // Auto-advance — YouTube usually handles this, but belt + braces
  if (s === YTState.ENDED) {
    ytPlayer.nextVideo();
  }
}

function _onError(event) {
  const codes = {
    2: "Bad video ID",
    5: "HTML5 error",
    100: "Video not found",
    101: "Embedding not allowed",
    150: "Embedding not allowed",
  };
  const msg = codes[event.data] || `Player error (${event.data})`;
  setState({ error: msg, isPlaying: false });
}

function _safeGetVideoData() {
  try {
    return ytPlayer.getVideoData() || {};
  } catch {
    return {};
  }
}
