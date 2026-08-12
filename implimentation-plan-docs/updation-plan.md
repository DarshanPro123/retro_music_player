# UPDATE_PLAN.md
## Retro Cassette Player — Compact Layout + Toggleable Playlist Revision

**Context:** Current build (per screenshot review) renders the player panel too large — it covers most of the background artwork (`image1.png`), and the playlist is always visible, adding unnecessary height/bulk. This plan documents every change needed to fix both issues without touching playback logic.

---

## 1) Problem Statement

| Issue | Observed | Impact |
|---|---|---|
| Panel size | ~720px wide, tall, centered | Hides portrait + title lettering + most of the background scene |
| Playlist visibility | Always rendered below controls | Adds permanent height, makes panel feel like a full app window, not a device sitting in a scene |
| Album art strip | Oversized (~460px), dominates panel | Competes with background artwork instead of being a secondary detail |
| A/B dials | Large (~90px), own dedicated row | Adds vertical bulk without functional payoff at that size |
| Position | Centered on page | Sits directly over the artwork's focal point (portrait/lettering) |

---

## 2) Goals

- Shrink the player to a compact widget — background artwork must stay the dominant visual.
- Playlist hidden by default; appears only on explicit user action ("Playlist" toggle).
- No changes to YouTube IFrame API logic, state management, or metadata-fetch logic — this is a **layout/CSS + one UI-state flag** update only.

---

## 3) Sizing Changes

| Element | Current | Updated |
|---|---|---|
| Panel width | ~720px fixed | `clamp(300px, 34vw, 380px)` |
| Panel height | Tall, includes playlist | Auto-height; shrinks when playlist closed |
| Album art strip | ~460px wide | ~55–60% of current size |
| A/B dials | ~90px, own row | ~48–52px, moved adjacent to transport row |
| Header bar (logo + EQ icon) | ~70px tall | ~32px tall, slimmer padding |
| LED display padding | Generous/loose | Tightened, reduce internal padding |

---

## 4) Position Changes

- Move panel from **centered** to **bottom-right or bottom-center-narrow** anchor.
- Rationale: artwork's focal point (portrait, Hindi title lettering) sits left-of-center — a centered panel sits directly on top of it. Bottom anchoring keeps the panel over the calmer cobblestone/street area of the background.
- Outer container change:
  ```css
  body{
    display:flex;
    align-items:flex-end;      /* was: center */
    justify-content:flex-end;   /* was: center, or center for bottom-center option */
    padding: 24px;
  }
  ```

---

## 5) Playlist: Hidden by Default, Toggle to Reveal

### Behavior
- Playlist is **not in layout flow** until toggled — not just hidden via opacity, actually removed from occupied space.
- A small "Playlist" toggle control (chevron/button) replaces the current static "PLAYLIST" label row.
- Clicking toggle opens a **slide-in drawer** (Option B, recommended) that overlays the background without resizing the main player panel.

### Why a drawer over an accordion
- Accordion (expand-in-place) pushes page height, resizes the compact player every time it's opened/closed.
- Drawer (slide-in overlay) keeps the compact player's footprint constant regardless of playlist state, and reads as a "cassette tray sliding out" — fits the retro theme better.

### State Addition (`state.js`)
```js
// Add one flag — no other state changes needed
isPlaylistOpen: false,
```

### UI Wiring (`ui.js`)
```js
playlistToggleBtn.addEventListener('click', () => {
  setState({ isPlaylistOpen: !state.isPlaylistOpen });
});

subscribe(s => {
  playlistDrawer.classList.toggle('open', s.isPlaylistOpen);
});
```

### CSS — Drawer
```css
.playlist-drawer{
  position:absolute;
  right:0; top:0;
  width:min(320px, 90vw);
  height:100%;
  transform:translateX(100%);
  transition:transform .28s ease;
  background:rgba(20,12,8,0.92);
  backdrop-filter:blur(10px);
  pointer-events:none;
}
.playlist-drawer.open{
  transform:translateX(0);
  pointer-events:auto;
}
```

---

## 6) Files/Modules Touched

| File | Change |
|---|---|
| `css/styles.css` | Panel size tokens, position anchor, drawer styles, tightened padding on header/LED/dials |
| `js/state.js` | Add `isPlaylistOpen: false` to initial state object |
| `js/ui.js` | Add toggle button event listener + subscriber to apply `.open` class |
| `index.html` | Wrap existing playlist markup in `.playlist-drawer` container; add toggle button element |
| `js/player.js` | **No change** — playback logic untouched |
| `js/playlist.js` | **No change** — track-building/oEmbed logic untouched |

---

## 7) Acceptance Criteria

- [ ] Background artwork (portrait, lettering, street scene) is clearly visible around the player on all viewport widths ≥768px.
- [ ] Player panel width does not exceed `380px` on any screen size.
- [ ] Playlist is not visible or occupying space on initial load.
- [ ] Clicking the playlist toggle reveals the drawer without changing the size/position of the main player panel.
- [ ] Clicking toggle again (or clicking outside drawer, optional stretch) closes it cleanly.
- [ ] All existing functionality (play/pause/next/prev/volume/seek/track click) continues to work unchanged after the layout update.
- [ ] Responsive check: 320px–1920px, no overlap/clipping introduced by new drawer or repositioned panel.

---

## 8) Out of Scope (unchanged from IMPLEMENTATION_PLAN.md)

- No changes to YouTube IFrame API integration, state polling, or metadata fetching.
- No deployment steps — still gated behind full approval of the running site per the earlier agreed sequencing.
- No new dependencies/build tooling introduced by this update.