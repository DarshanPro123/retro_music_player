# UPDATE_PLAN_v2.md
## Playlist → Centered Transparent Overlay (with thumbnails) + New Quote/Shayari Feature

**Context:** Current mini-bar + side-drawer playlist logic all works correctly. This pass changes *where and how* the playlist displays, brings thumbnails back, and replaces the left-side "Like" chip concept with a new feature: a centered quote/shayari overlay shown above the player, cycling through short Hindi lines with a loop icon — based on the reference screenshot provided.

---

## Part A — Playlist: Side Drawer → Centered Transparent Overlay

### What's changing
| Aspect | Current | Updated |
|---|---|---|
| Position | Slides in from the right side | Opens centered, floating **above** the player (modal-style, not docked to an edge) |
| Background | Solid dark panel | Fully transparent/glassmorphic — matches reference Image 2's translucent look (`rgba(20,12,8,0.6–0.7)` + heavier `backdrop-filter:blur`) so background artwork stays faintly visible through it |
| Row content | Text-only (title left, artist right) | **Add back song thumbnail** on the left of each row — title + artist stacked or inline to the right of the thumbnail |
| Trigger | Toggle button opens side drawer | Same toggle button, now opens a **centered overlay with backdrop dim**, closes on outside-click or the existing close (×) button |

### Why centered-overlay instead of side drawer
- Matches the reference screenshot's actual layout — that panel floats centered-ish over the background, not docked to a screen edge.
- A dimmed backdrop behind a centered panel reads more like "opening a list to browse," which fits a modal interaction better than a side-drawer, which usually implies persistent/ambient content.

### Markup change (`index.html`)
```html
<div class="playlist-overlay" id="playlistOverlay">
  <div class="playlist-backdrop"></div>
  <div class="playlist-modal">
    <div class="playlist-header">
      <span>PLAYLIST</span>
      <button class="close-btn" id="closePlaylist">×</button>
    </div>
    <div class="playlist-rows" id="playlistRows"></div>
  </div>
</div>
```

### CSS direction (`styles.css`)
```css
.playlist-overlay{
  position:fixed; inset:0;
  display:flex; align-items:center; justify-content:center;
  opacity:0; pointer-events:none;
  transition:opacity .25s ease;
  z-index:50;
}
.playlist-overlay.open{
  opacity:1; pointer-events:auto;
}
.playlist-backdrop{
  position:absolute; inset:0;
  background:rgba(0,0,0,0.45);
}
.playlist-modal{
  position:relative;
  width:min(480px, 90vw);
  max-height:70vh;
  overflow-y:auto;
  background:rgba(28,16,10,0.62);
  backdrop-filter:blur(14px);
  border-radius:16px;
  padding:16px;
  box-shadow:0 20px 60px rgba(0,0,0,0.5);
}
.track-row{
  display:flex; align-items:center; gap:10px;
  padding:8px 6px;
}
.track-row img{
  width:44px; height:44px;
  border-radius:8px;
  object-fit:cover;
  flex-shrink:0;
}
```

### Logic change (`ui.js` / `state.js`)
- Reuse existing `isPlaylistOpen` flag — no new state needed, just retarget which element the `.open` class applies to (`.playlist-overlay` instead of `.playlist-drawer`).
- Close behavior: add a backdrop click listener that also sets `isPlaylistOpen: false`, in addition to the existing close button.

### Playlist row template (`playlist.js`)
```js
row.innerHTML = `
  <img src="https://img.youtube.com/vi/${id}/mqdefault.jpg" alt="">
  <div class="track-text">
    <span class="tname">Loading…</span>
    <span class="tartist"></span>
  </div>`;
```
Artist text still pulled from oEmbed `author_name`, as already planned in the previous UI update.

---

## Part B — New Feature: Quote/Shayari Overlay (replaces "Like" chip idea)

### What it is
Based on the reference screenshot: a centered, dark-gradient card floating **above the player**, showing a short witty/poetic Hindi line, with a small loop icon (↺) to cycle to the next line. This replaces the earlier "Like" chip concept — same *position* (left-side trigger button), different *function*.

### Behavior
1. A left-side button (icon: quote mark or the loop symbol itself) sits where the favorite chip was planned.
2. Clicking it opens a **centered overlay above the player** — a card with a warm dark-red/black gradient background and centered white serif-style Hindi text.
3. A loop icon inside the card cycles to a new random line from a fixed local list — doesn't close the overlay, just swaps text.
4. Clicking outside the card, or a small close action, dismisses it.

### Content source
- A small static array of short Hindi lines/shayari — stored locally in a new file, **not fetched from any API** (keeps this fully offline/free, no new dependency):
```js
// js/quotes.js
export const QUOTES = [
  "बुरी नजर वाले, तेरे बच्चे जियें; बड़े होकर, तेरा ही खून पियें!",
  "वो दौर था कुछ और, ये दौर है कुछ और...",
  "पुराने नग़्मे, पुरानी यादें...",
  // add more lines here
];
```

### State Addition (`state.js`)
```js
isQuoteOpen: false,
quoteIndex: 0,
```

### Logic (`ui.js`)
```js
import { QUOTES } from './quotes.js';

quoteTriggerBtn.addEventListener('click', () => {
  setState({ isQuoteOpen: true, quoteIndex: Math.floor(Math.random() * QUOTES.length) });
});

quoteLoopBtn.addEventListener('click', () => {
  setState({ quoteIndex: (state.quoteIndex + 1) % QUOTES.length });
});

quoteBackdrop.addEventListener('click', () => {
  setState({ isQuoteOpen: false });
});

subscribe(s => {
  quoteOverlay.classList.toggle('open', s.isQuoteOpen);
  quoteText.textContent = QUOTES[s.quoteIndex];
});
```

### Markup (`index.html`)
```html
<button class="side-chip" id="quoteTriggerBtn" aria-label="Show quote">❝</button>

<div class="quote-overlay" id="quoteOverlay">
  <div class="quote-backdrop"></div>
  <div class="quote-card">
    <p id="quoteText"></p>
    <button class="loop-btn" id="quoteLoopBtn">↺</button>
  </div>
</div>
```

### CSS direction
```css
.quote-overlay{
  position:fixed; inset:0;
  display:flex; align-items:center; justify-content:center;
  opacity:0; pointer-events:none;
  transition:opacity .25s ease;
  z-index:60;
}
.quote-overlay.open{ opacity:1; pointer-events:auto; }
.quote-card{
  position:relative;
  width:min(520px, 88vw);
  padding:36px 28px;
  border-radius:14px;
  background:linear-gradient(160deg, rgba(60,10,10,0.55), rgba(20,5,5,0.75));
  text-align:center;
  font-family:'Noto Serif Devanagari', serif; /* or existing display font if it supports Devanagari */
  color:#f3e9d8;
  font-size:clamp(18px, 3vw, 26px);
  line-height:1.5;
}
.loop-btn{
  margin-top:14px;
  background:none; border:none;
  color:#f3e9d8; font-size:20px;
  cursor:pointer;
}
```

**Note on font:** current type stack (VT323 + Sora) has no Devanagari glyph support. Add `Noto Serif Devanagari` (Google Fonts, free) specifically for this quote card so Hindi text renders correctly with proper serif styling — this is a new font addition, flagged explicitly.

---

## Files/Modules Touched (full list, this pass)

| File | Change |
|---|---|
| `index.html` | Restructure playlist markup into centered overlay+backdrop; add quote overlay markup; replace side-chip button target (like → quote trigger) |
| `css/styles.css` | New `.playlist-overlay`/`.playlist-modal`/`.playlist-backdrop` styles (centered, transparent); new `.quote-overlay`/`.quote-card` styles; thumbnail sizing in `.track-row` |
| `js/state.js` | Add `isQuoteOpen: false`, `quoteIndex: 0` (keep existing `isPlaylistOpen`, drop `favorites` plan from previous pass — superseded by this feature) |
| `js/quotes.js` (new file) | Static array of Hindi lines |
| `js/ui.js` | Retarget playlist toggle to overlay/backdrop; add quote trigger, loop, and backdrop-close handlers |
| `js/playlist.js` | Row template updated to include thumbnail `<img>` + artist line |
| `js/player.js` | **No change** — playback logic untouched |
| Font import | Add `Noto Serif Devanagari` from Google Fonts in `index.html` `<head>` |

---

## Acceptance Criteria

- [ ] Playlist opens centered above the player (not from a side edge), with a dimmed but see-through backdrop.
- [ ] Each playlist row shows a song thumbnail alongside title + artist.
- [ ] Playlist closes on backdrop click or close button, same toggle logic as before (regression check).
- [ ] New left-side button opens the quote overlay, centered above the player, styled per the reference (dark gradient card, centered Hindi text).
- [ ] Loop icon cycles to a different quote without closing the card.
- [ ] Hindi text renders correctly (no missing-glyph boxes) — confirms new font loaded correctly.
- [ ] Quote overlay and playlist overlay don't visually conflict if both somehow triggered — recommend: opening one auto-closes the other (add this guard: `setState({isPlaylistOpen:false, isQuoteOpen:true})` on quote trigger, and vice versa).
- [ ] All existing playback functionality (play/pause/next/prev/volume/seek/track click) unchanged.
- [ ] Responsive check 320px–1920px for both new overlays.

---

## Out of Scope / Notes

- Favorites/`localStorage` feature from the previous plan is **superseded** by this quote feature per your request — not built unless you ask for both.
- No API calls added — quotes are fully static/local, zero cost, zero network dependency.
- No deployment steps — still gated behind full sign-off on the running site.