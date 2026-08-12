# IMPLEMENTATION_PLAN.md
## Retro Cassette YouTube Music Player — Production Blueprint

---

## 1) Project Scope & Assumptions

**Goal:** A static, single-page retro/skeuomorphic cassette-deck music player that streams a fixed YouTube playlist via fully custom controls, styled against a supplied background artwork (`image1.png`).

### Tech Stack
| Layer | Choice | Reason |
|---|---|---|
| Markup/Styling/Logic | Vanilla HTML + CSS + JS (ES2020+) | Single embed, ~6 UI regions — no framework overhead justified |
| Playback | YouTube IFrame Player API | Only method giving control-level access (play/pause/seek/state) |
| Metadata | `getVideoData()` + no-key oEmbed | No YouTube Data API key available |
| Build tooling | None required for MVP; optional [Vite](https://vitejs.dev) for minification/dev server in Phase 2 | Keeps MVP a zero-build static artifact; Vite added only when asset pipeline grows |
| Hosting (later phase) | GitHub Pages or Vercel | Static output, no server logic needed |

### Assumptions
- Playlist ID is fixed: `PL6rdwy5VRWQM-09PBhMEY2hFYr5_ty4Zl`.
- No backend, no database, no user accounts.
- No YouTube Data API key — all metadata is public, key-free endpoints only.
- `image1.png` (the supplied poster-style background) lives in `/assets/` and is a **static image**, not a video.
- Dark, warm/maroon-gold theme derived from `image1.png`'s palette (see §3).
- Target browsers: latest Chrome, Safari, Firefox, Edge. No IE11 support.
- Audio-reactive visualizer is **not achievable** (YouTube blocks buffer access) — EQ bars are state-simulated.

### File/Folder Structure
```
retro-player/
├── index.html
├── /assets/
│   ├── image1.png            # background artwork
│   └── favicon.ico
├── /css/
│   └── styles.css
├── /js/
│   ├── app.js                # entry point, bootstraps everything
│   ├── player.js              # YT.Player wrapper + API bridge
│   ├── ui.js                  # DOM updates, render functions
│   ├── playlist.js             # playlist row build + oEmbed title fetch
│   └── state.js                # small central state object + pub/sub
├── IMPLEMENTATION_PLAN.md
└── README.md
```

---

## 2) `index.html` Requirements

- `<!DOCTYPE html>`, `lang="en"` (or `lang="hi"` if UI copy goes Hindi-first).
- Meta tags: `charset="UTF-8"`, responsive `viewport`, `theme-color` matching `#241812` (cabinet base), Open Graph tags (`og:title`, `og:image` using a cropped `image1.png`) for shareability.
- Fonts: Google Fonts `VT323` (LED digits) + a heavier slab/display face for any static heading text (e.g., `Sora` or `Bricolage Grotesque`, 600–700 weight) — preconnect + `display=swap`.
- Root element: single `<div id="app">` wrapping the whole panel; script tags at end of `<body>`, `type="module"` for `app.js`.
- YouTube IFrame API script (`https://www.youtube.com/iframe_api`) loaded **dynamically from JS**, not a static `<script src>` tag — lets us control load timing (see §5, lazy-init).
- Accessibility:
  - All buttons are real `<button>` elements with `aria-label` (e.g., `aria-label="Play"`, dynamically updated to `"Pause"` on state change).
  - Volume/scrubber `<input type="range">` include `aria-valuemin/max/now` kept in sync, or rely on native range semantics (already exposes these).
  - Visible `:focus-visible` outline styled to match the retro theme (amber glow ring), never `outline:none` without replacement.
  - `prefers-reduced-motion` media query disables reel spin, marquee scroll, ambient pulse.
  - Background image marked `role="presentation"` / `alt=""` if used as an `<img>`; if via CSS `background-image`, no markup concern.
- Responsive container: outer wrapper `min-height:100vh`, `display:flex; align-items:center; justify-content:center`, panel width `clamp(320px, 90vw, 440px)`.

---

## 3) Styling Plan

**Approach:** Plain CSS with custom properties (`:root` tokens) — no framework, no CSS Modules (single-page, no component-scoped collision risk).

### Theme Tokens (derived from `image1.png`)
```css
:root{
  --cream:        #e8dcb8;
  --maroon-deep:  #5c1f1c;
  --gold:         #d99a3f;
  --burnt-orange: #c25b2e;
  --teal-accent:  #3f6e7a;
  --charcoal:     #241812;

  --cabinet-base: var(--charcoal);
  --led-amber:    #ffb545;
  --accent:       var(--burnt-orange);
  --trim:         var(--maroon-deep);

  --radius: 22px;
  --shadow: 0 20px 60px rgba(0,0,0,0.55);
}
```

### Typography Scale
| Token | Font | Size | Use |
|---|---|---|---|
| `--font-led` | VT323 | 22px | LED marquee/title |
| `--font-time` | VT323 | 19px | Timer readout |
| `--font-label` | Sora 500 | 11px, letter-spacing 1.5px, uppercase | Vol/EQ labels |
| `--font-heading` (optional) | Sora 700 | clamp(20px,4vw,28px) | Any static page title |

### Layout
- Background: `body{ background: url('/assets/image1.png') center 30% / cover no-repeat fixed; }` — `center 30%` keeps the portrait/title area visible while cropping gracefully on narrow viewports.
- Add a bottom-weighted dark gradient overlay (`::before` pseudo-element, `linear-gradient(to top, rgba(0,0,0,0.55), transparent 60%)`) so the player panel — anchored center-bottom — stays legible over the busy artwork.
- Player panel: glass/scrim treatment increased to ~0.18 opacity fill (higher than a flat-gradient background would need) since it sits over a photographic/illustrated image.
- Components: `.window` (reels), `.led` (display), `.transport` (buttons), `.controls-row` (volume), `.playlist` (scrollable list) — each a self-contained block, BEM-lite naming (`.track`, `.track.active`, `.btn`, `.btn-play`).
- Responsive rules:
  - `≤380px`: shrink reels (64px→52px), play button (56px→48px).
  - `320–768px`: single-column stack, panel width 92vw.
  - `≥768px`: panel fixed max-width 440px, centered.

### Referencing `image1.png`
```css
body{
  background-image: url('./assets/image1.png');
  background-size: cover;
  background-position: center 30%;
  background-attachment: fixed;
}
```
On mobile, consider a cropped/re-composed variant (`image1-mobile.png`) swapped via `image-set()` or a media query if the full artwork loses too much on narrow screens.

---

## 4) JavaScript Structure

**Module bundling:** None required for MVP (native ES modules via `<script type="module">`); Vite adopted only if the project grows past ~5 JS files or needs asset hashing for cache-busting in production.

### Entry Point — `app.js`
```js
import { initPlayer } from './player.js';
import { bindControls } from './ui.js';

document.addEventListener('DOMContentLoaded', () => {
  bindControls();      // wire buttons to state actions (safe pre-API-ready)
  initPlayer();         // load YT IFrame API, construct YT.Player
});
```

### `state.js` — Central State + Pub/Sub
```js
const state = {
  isReady: false,
  isPlaying: false,
  currentIndex: 0,
  seeking: false,
};
const listeners = new Set();
export function setState(patch){
  Object.assign(state, patch);
  listeners.forEach(fn => fn(state));
}
export function subscribe(fn){ listeners.add(fn); }
export { state };
```
*Rationale: no framework reactivity needed — a plain object + subscriber list covers this app's scale without introducing Redux/Zustand-style ceremony.*

### `player.js` — YT.Player Wrapper
Responsibilities:
- Dynamically inject `iframe_api` script tag.
- Define `window.onYouTubeIframeAPIReady`, construct `YT.Player` with `playerVars:{listType:'playlist', list:PLAYLIST_ID, controls:0, disablekb:1, autoplay:0}`.
- Expose wrapped methods (`play()`, `pause()`, `next()`, `prev()`, `setVolume(v)`, `seek(sec)`) that guard on `state.isReady`.
- Register `onStateChange` → update `state` via `setState()`, which fans out to `ui.js`.

### `ui.js` — DOM Rendering
Responsibilities:
- Subscribes to `state` changes; toggles `.playing` class on `<body>`, swaps play/pause icon, drives EQ bar loop (`setTimeout`/`rAF` chain, gated to `state.isPlaying`).
- Polls `getCurrentTime()/getDuration()` on a `setInterval(250ms)`, writes formatted `mm:ss`, updates scrubber `value` (skipped while `state.seeking`).
- Updates LED marquee text from `player.getVideoData().title`.

### `playlist.js` — Track List
Responsibilities:
- On `onReady`, call `player.getPlaylist()` → array of video IDs.
- Build `.track` rows with thumbnail (`img.youtube.com/vi/{id}/mqdefault.jpg`), placeholder title.
- Resolve each title via oEmbed (`fetch` per ID, cached in a local object) — resolves independently, doesn't block initial render.
- Click handler → `player.playVideoAt(index)`.

### Data Flow
```
User click → ui.js event handler → player.js wrapped method → YT.Player API call
                                                              ↓
YT.Player onStateChange event → player.js → state.js setState() → ui.js re-render
```
No API stubs needed — all "API" here is the real YouTube IFrame API and public oEmbed endpoint, both called live even in dev.

---

## 5) Functionality Checklist

### Required Features
- [ ] Play / Pause toggle reflects real player state (not just last-clicked intent)
- [ ] Next / Previous navigate playlist correctly, wrap or stop at ends per YouTube's own playlist looping behavior
- [ ] Volume slider sets real player volume, retains position on reload (optional: `localStorage`)
- [ ] Scrubber shows live progress, allows seek on release (not on every `input` tick — avoid seek spam)
- [ ] LED marquee shows current track title, scrolls only if text overflows container
- [ ] Playlist panel lists all tracks with thumbnail + resolved title, highlights active row
- [ ] Reel spin / EQ bars animate only while actually playing; freeze (not reset) on pause
- [ ] `ENDED` state auto-advances to next track

### Edge Cases
- API script fails to load (network/ad-blocker) → show a static "Player unavailable" fallback message instead of a silently broken UI.
- oEmbed fetch fails for a given video ID → fallback to raw video ID as display text, never leave "Loading…" stuck.
- Playlist is empty/private/restricted → detect via `onError` event, surface a clear message, don't crash silently.
- User drags scrubber and releases outside the element → `pointerup`/`change` on the input itself still fires; verified via native range behavior.
- Rapid next/prev clicking → debounce not required (YouTube API queues these safely), but disable buttons briefly if `BUFFERING` state persists >3s to avoid confusing double-clicks.

### Validation & Error Handling
- Wrap all `player.*` calls in a guard checking `state.isReady`.
- Wrap `fetch()` calls (oEmbed) in `try/catch`, always resolve UI to *some* text, never leave a promise unhandled.
- Listen for `onError` on the YT.Player (invalid video ID, embedding disabled) → log + user-facing message, don't leave the LED frozen on "Loading…".

### Performance Notes
- All animations (`reel spin`, `EQ bars`, `ambient pulse`) restricted to `transform`/`opacity` — GPU-composited, no layout thrash.
- `setInterval` for time polling kept to a single 250ms tick — no additional per-frame polling elsewhere.
- Background image optimized to WebP/PNG ≤250KB, served at the actual display resolution (no 4K asset for a 440px-wide panel).
- YT.Player instantiation deferred until first user interaction (click-to-start overlay) — see §6.

### Testing Plan
- **Unit (manual or lightweight, e.g. `vitest` if Vite is later adopted):**
  - `state.js` — `setState()` correctly merges and notifies subscribers.
  - Time formatter (`mm:ss`) — edge cases: 0s, >59min, `NaN`/`Infinity` duration before metadata loads.
- **Integration (manual browser pass, documented in README):**
  - Every transport button fires correct YT API call, verified via `console.log` during dev, removed for prod.
  - Full playlist cycle: play track 1 → let it end → confirm auto-advance to track 2.
  - Resize 320px → 1920px, confirm no overflow/clipping.
  - Toggle OS-level reduced-motion, confirm animations stop but controls remain usable.
  - Throttle network (Chrome DevTools "Slow 3G"), confirm oEmbed fallback text appears correctly rather than hanging.

---

## 6) Build, Run, Deployment

### MVP (no build step)
```bash
# No install needed — pure static files.
# Run locally with any static server, e.g.:
npx serve .
# or
python3 -m http.server 8080
```

### Phase 2 (if Vite adopted for minification/dev server)
```bash
npm create vite@latest . -- --template vanilla
npm install
npm run dev       # local dev server with HMR
npm run build      # production build → /dist
npm run preview     # preview production build locally
```

### Environment Config
- No secrets/API keys required (YouTube IFrame API + oEmbed are both public, key-free).
- If a future phase adds a proxy (e.g., caching oEmbed responses), an `.env` with a proxy endpoint URL would be introduced then — not needed for MVP.

### Production Optimizations
- Minify CSS/JS (via Vite build or a simple `esbuild`/`terser` pass if staying build-free longer).
- Compress `image1.png` → WebP with PNG fallback (`<picture>` or CSS `image-set()`).
- `font-display: swap` on Google Fonts import; consider self-hosting the two fonts to cut a DNS/round-trip if performance budget is tight.
- Defer YT IFrame API script injection until first interaction — removes a large third-party script from the critical initial load path.

---

## 7) MVP & Phased Enhancements

### MVP — Feature List & Acceptance Criteria
| Feature | Acceptance Criteria |
|---|---|
| Play/Pause/Next/Prev | Each triggers correct YT API call, UI reflects real state, zero console errors |
| Volume + Seek | Volume changes audibly; seek jumps to correct timestamp within ±1s |
| LED title + timer | Title updates on track change; timer counts accurately, resets per track |
| Playlist panel | All tracks listed, correct thumbnails, click-to-play works, active row highlighted |
| Retro visual shell | Background image integrated, palette applied, responsive 320px–1920px |
| Accessibility floor | Keyboard-navigable, visible focus states, reduced-motion respected |

**MVP is "done" when:** a person can open `index.html` directly (no server needed for basic file:// testing, though a local static server is recommended for fetch/CORS reliability) and complete a full listening session using only the custom UI, with no visible bugs.

### Phased Enhancements (post-MVP, no fixed dates — paced by review cycles)
| Phase | Scope |
|---|---|
| Phase 2 | Vite build adoption, asset minification, `localStorage` for volume/last-track persistence |
| Phase 3 | Deployment (GitHub Pages/Vercel) — separate plan, only after MVP sign-off |
| Phase 4 | Optional: swap static oEmbed calls for a cached JSON manifest generated at build time (removes runtime fetch dependency entirely) |
| Phase 5 (stretch) | PWA manifest for "add to home screen" behavior; offline shell (playback itself still requires network) |

---

## 8) Deliverables

- ✅ This file — `IMPLEMENTATION_PLAN.md` — as the single source-of-truth blueprint.
- Placeholder file examples (folder structure in §1, code skeletons in §4) illustrate expected shape; actual working files (`index.html`, `styles.css`, `app.js`, etc.) to be produced in the implementation session following this plan.
- No code has been executed or finalized in this document — it is the **plan**, not the build; matches the earlier agreement that deployment (and further coding) proceeds only after this blueprint is reviewed and approved.