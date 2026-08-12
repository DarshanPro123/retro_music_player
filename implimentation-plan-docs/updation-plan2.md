# FIX_PLAN.md
## Retro Cassette Player — Playlist Flash, Centered Panel & Cropped Thumbnail Fixes

**Context:** Three issues observed on page load from the latest screenshots:
1. Playlist drawer appears open/stuck on initial load instead of staying closed until toggled.
2. Player panel is centered, still covering most of the background artwork.
3. The album-art thumbnail renders cropped/cut in half while loading.

This plan diagnoses each root cause and defines the exact fix — no playback logic changes.

---

## Issue 1 — Playlist Appears Open on Load

### What's happening
The screenshot shows the playlist drawer fully visible immediately on page load, before any toggle click. This is a **state/render-order bug**, not a CSS-only issue.

### Likely root cause(s)
- `state.isPlaylistOpen` is either missing an explicit `false` default, or the drawer's `.open` class is present in the raw HTML markup (e.g., left there during development/testing) rather than being controlled purely by JS.
- The drawer's **closed** position relies on a CSS class toggle (`.open`), but if the JS that applies/removes this class runs *after* first paint, there's a flash of the "open" state (FOUC — flash of unstyled/un-toggled content) before JavaScript finishes initializing.
- Possible: the drawer element has no default `transform`/`display` value in CSS itself — it currently only gets positioned correctly *when* `.open` is toggled off, meaning its true default (no class at all) is undefined/visible.

### Fix
1. In `state.js`, confirm initial state explicitly declares `isPlaylistOpen: false` (not left undefined).
2. In `index.html`, remove any hardcoded `open`/visible class from the drawer element in markup — it must start with **zero** playlist-related classes.
3. In `styles.css`, define the **closed** state as the drawer's default/base rule (not something only applied via `.open` toggle):
   ```css
   .playlist-drawer{
     transform:translateX(100%); /* default = hidden, no class needed */
   }
   .playlist-drawer.open{
     transform:translateX(0);
   }
   ```
   This guarantees the drawer is hidden by default from CSS alone, even before JS runs — removing the flash entirely.
4. In `ui.js`, call the state-subscriber render function **once immediately on init** (not just on future changes), so JS state and DOM are in sync from the first frame.

---

## Issue 2 — Player Panel Centered, Hides Background

### What's happening
Confirms the same issue flagged in `UPDATE_PLAN.md` — the compact-size and bottom-anchor changes described there don't appear to be applied yet in this build; panel is still using the centered layout.

### Fix (restated from UPDATE_PLAN.md — apply now)
```css
body{
  display:flex;
  align-items:flex-end;      /* was: center */
  justify-content:flex-end;   /* was: center */
  padding:24px;
}
.unit{
  width:clamp(300px, 34vw, 380px); /* was: ~720px fixed */
}
```
Confirm this CSS is actually deployed in the live file — screenshot suggests it was planned but not yet built/merged.

---

## Issue 3 — Album Art Thumbnail Shows Cropped/Cut in Half

### What's happening
Image 2 shows the "now playing" art panel rendering with the YouTube thumbnail cut off — only half the person's face/image visible, squeezed into a narrow strip alongside the gradient/title-list panel.

### Likely root cause(s)
- The now-playing art block is built as **two side-by-side halves** (a gradient/track-list panel + a thumbnail image), each getting a fixed narrow width. The thumbnail — a 16:9 YouTube image — is being forced into a much narrower container without adjusting its `object-fit`/`object-position`, so it gets cropped hard on both sides, cutting the subject's face.
- No `aspect-ratio` is set on the thumbnail container, so as the image loads (before its natural dimensions are known), the browser may render it at a default/collapsed size first, then jump — this "half shown" moment in the screenshot could be caught mid-layout-shift, not just a static crop.
- Missing explicit `width`/`height` (or `aspect-ratio: 16/9`) attributes on the `<img>` means no reserved space during load, causing this instability.

### Fix
1. Set an explicit `aspect-ratio: 16 / 9` on the thumbnail container so space is reserved before the image finishes loading — removes the load-time jump.
2. Change the thumbnail `<img>` styling to:
   ```css
   .now-playing-thumb img{
     width:100%;
     height:100%;
     object-fit:cover;
     object-position:center; /* keeps subject centered instead of edge-cropped */
   }
   ```
3. **Reconsider the split-panel layout itself** — squeezing a 16:9 photo into a narrow vertical strip will always crop the subject awkwardly, regardless of load timing. Recommend: make the thumbnail a **single full-width block** above or beside the title text, not interleaved into a tight split — this avoids the aggressive crop altogether rather than just patching load behavior.
4. Add a simple loading skeleton (solid color block matching cabinet theme) shown while the image loads, swapped out via the image's `onload` event — avoids any visible half-rendered state entirely.

---

## Files/Modules Touched

| File | Change |
|---|---|
| `js/state.js` | Explicit `isPlaylistOpen: false` in initial state |
| `index.html` | Remove any hardcoded open/visible class from playlist drawer markup |
| `css/styles.css` | Default-closed drawer rule (not toggle-only), bottom-anchor position, compact panel width, thumbnail `aspect-ratio` + `object-fit`/`object-position` fix |
| `js/ui.js` | Ensure state-subscriber render runs once on init, not only on future changes |
| `js/playlist.js` | No logic change — only how its output is styled/laid out |

---

## Acceptance Criteria

- [ ] On fresh page load, playlist drawer is **not visible at all** — no flash, no partial reveal.
- [ ] Player panel sits at bottom-right/bottom-center, background artwork clearly visible around it on load.
- [ ] Album art thumbnail displays the full, uncropped subject — no split/cut face, even during image load.
- [ ] No layout shift/jump when the thumbnail image finishes loading.
- [ ] All existing playback functionality (play/pause/next/prev/volume/seek/playlist click) unchanged.
- [ ] Verified on a hard refresh (not just SPA navigation) — since the bug is a load-order issue, it must be checked on true cold page loads.

---

## Out of Scope

- No changes to YouTube IFrame API calls, state polling, or oEmbed metadata logic.
- No deployment steps — still gated behind full sign-off on the running site.