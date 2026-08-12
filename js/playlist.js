/**
 * playlist.js — Track list builder + oEmbed resolver
 * Row format: # | Track Title | Artist (author_name from oEmbed)
 * No thumbnail images — text-forward layout.
 */

import * as player from './player.js';
import { setState, state } from './state.js';

const playlistEl = document.getElementById('playlist-items');
const oEmbedCache = {};  // { videoId: { title, artist } }
let trackElements = [];

export async function buildPlaylist() {
  const ids = player.getPlaylist();
  if (!ids || ids.length === 0) {
    if (playlistEl) playlistEl.innerHTML = '<li class="track-empty">Playlist unavailable.</li>';
    return;
  }

  if (playlistEl) {
    playlistEl.innerHTML = '';

    trackElements = ids.map((id, idx) => {
      const li = document.createElement('li');
      li.className = 'track';
      li.dataset.index = idx;
      li.dataset.videoId = id;
      li.setAttribute('role', 'listitem');
      li.setAttribute('aria-label', `Track ${idx + 1}`);

      li.innerHTML = `
        <img src="https://img.youtube.com/vi/${id}/mqdefault.jpg" alt="">
        <div class="track-text">
          <span class="track-title" id="track-title-${idx}">Loading…</span>
          <span class="track-artist" id="track-artist-${idx}"></span>
        </div>
      `;

      li.addEventListener('click', () => player.playVideoAt(idx));
      playlistEl.appendChild(li);
      return li;
    });

    // Subscribe to state for active highlight
    import('./state.js').then(({ subscribe }) => {
      subscribe(s => highlightActiveTrack(s.currentIndex));
    });
    highlightActiveTrack(state.currentIndex);
  }

  // Resolve titles + artists asynchronously — doesn't block render
  ids.forEach((id, idx) => resolveMetadata(id, idx));
}

async function resolveMetadata(videoId, idx) {
  if (oEmbedCache[videoId]) {
    _applyMetadata(idx, oEmbedCache[videoId]);
    return;
  }

  try {
    const url = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`oEmbed ${res.status}`);
    const data = await res.json();
    oEmbedCache[videoId] = {
      title:  data.title       || videoId,
      artist: data.author_name || '',
    };
  } catch {
    // Fallback — never leave "Loading…" stuck
    oEmbedCache[videoId] = { title: videoId, artist: '' };
  }

  _applyMetadata(idx, oEmbedCache[videoId]);
}

function _applyMetadata(idx, { title, artist }) {
  const titleEl  = document.getElementById(`track-title-${idx}`);
  const artistEl = document.getElementById(`track-artist-${idx}`);
  if (titleEl)  titleEl.textContent  = title;
  if (artistEl) artistEl.textContent = artist;
}

function highlightActiveTrack(activeIdx) {
  trackElements.forEach((li, idx) => {
    const isActive = idx === activeIdx;
    li.classList.toggle('active', isActive);
    if (isActive) {
      li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      // Also push artist into state for the mini-bar display
      const meta = oEmbedCache[li.dataset.videoId];
      if (meta && meta.artist !== state.artist) {
        setState({ artist: meta.artist });
      }
    }
  });
}
