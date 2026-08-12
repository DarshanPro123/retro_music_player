# UI_UPDATE_PLAN.md

## Retro Cassette Player — Reference-Style UI Refresh + Side Quick-Action Button

**Context:** Current build's playlist toggle-on-click logic is working correctly (confirmed good). This plan covers adopting the cleaner UI format from the reference screenshot (Image 2) and adding a new side floating quick-action button, inspired by its "horn ok please" chip.

---

## 1) What's Already Working (keep as-is)

- Playlist drawer opens only on explicit toggle click — no changes needed to `state.js`/`ui.js` toggle logic from the previous fix.
- Core playback logic (play/pause/next/prev/volume/seek) — untouched by this visual pass.

---

## 2) Reference UI Breakdown (Image 2)

| Reference element                     | What it does                                                                                                                                                         |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Floating bottom mini-bar              | Slim, rounded, translucent bar — circular album art + title/artist + inline transport icons + thin progress line, all in one compact horizontal strip                |
| Playlist panel                        | Translucent dark panel, numbered rows, **title left-aligned / artist right-aligned** in the same row — no thumbnails needed at this density                          |
| Large ambient text/lyric display      | Big, soft, semi-transparent text sits _behind_ the UI, not boxed — feels like part of the background, not a separate widget                                          |
| Side floating chip ("Horn ok please") | Small pill-shaped button, fixed to one side, independent of the main player — a quick-access, single-purpose action, visually detached from the main control cluster |

---

## 3) Updates to Adopt

### 3a) Convert main player into a bottom floating mini-bar (default state)

- Replace the current tall vertical panel with a **slim horizontal bar** anchored bottom-center or bottom-full-width, matching the reference's proportions.
- Contents, left to right: circular album art (small, ~48px) → title + artist stacked → shuffle/prev/play/next/queue icons inline → thin progress bar underneath or inline.
- This becomes the **default/collapsed** player state — always visible, minimal footprint, background fully exposed above it.

### 3b) Playlist panel — restyle rows

- Change current thumbnail-heavy rows to the reference's cleaner format:
  ```
  # | Track Title                    | Artist Name
  ```
- Keep thumbnails optional/small (or drop them entirely per the reference, which uses no thumbnails at this density) — text-forward, right-aligned artist column improves scan-ability.
- Panel background: translucent dark (`rgba(20,12,8,0.85)` + blur), not fully opaque — lets background art show through slightly, matching reference's glassy feel.

### 3c) Optional: ambient large-text display

- Reference shows a big, soft, low-opacity text element behind the UI (song/context text). For our theme, this could show the **current track title in large translucent type** behind the mini-bar, or the Hindi tagline ("वो दौर... वो बातें... वो नगमे...") already baked into the background — so likely **no new element needed**, since `image1.png` already provides this large-text ambient layer. Skip building a duplicate.

### 3d) Progress bar placement

- Move from a separate full-width scrubber row into an **inline thin line** directly under the title/artist text within the mini-bar itself — more compact, matches reference exactly.

---

## 4) New Feature: Side Floating Quick-Action Button

The reference's "🔊 Horn ok please" chip is a single-purpose, always-visible side button, detached from the main controls. For our retro Hindi-radio theme, recommend one of these as the equivalent:

| Option                                 | Behavior                                                                                   | Fit                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| **"अनुरोध" (Request/Dedication) chip** | Opens a tiny note: "Dedicated to..." rotating text, purely decorative/thematic             | Strongest thematic fit — old radio stations took listener dedications |
| **Mood/Station toggle chip**           | Cycles a short label like "SOOR TAAL" / "SUR SANGEET" — cosmetic station-identity switcher | Matches the "सुर-संगीत" signage already in the background art         |
| **Like/Favorite chip**                 | Marks current track as favorite (stored in `localStorage`)                                 | Actually functional, adds real value beyond decoration                |

**Recommendation:** build the **Like/Favorite chip** — it's the only option with genuine function, and it's simple to implement without new dependencies.

### Behavior

- Pill-shaped button, fixed to left side (mirroring reference's left placement), vertically centered or positioned near the mini-bar.
- Click toggles a filled/outline heart icon and stores `{videoId: true}` in `localStorage`.
- Optional future use: filter playlist to "Favorites only" — not required for this pass, just flag as a natural next step.

### State/Logic Addition

```js
// state.js
favorites: {},  // { [videoId]: true }
```

```js
// ui.js
favoriteBtn.addEventListener("click", () => {
  const id = player.getVideoData().video_id;
  const updated = { ...state.favorites, [id]: !state.favorites[id] };
  setState({ favorites: updated });
  localStorage.setItem("favorites", JSON.stringify(updated));
});
```

```js
// on init, in player.js or app.js
const saved = JSON.parse(localStorage.getItem("favorites") || "{}");
setState({ favorites: saved });
```

### CSS Direction

```css
.side-chip {
  position: fixed;
  left: 20px;
  bottom: 90px; /* sits above the mini-bar */
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(20, 12, 8, 0.85);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--cream);
  font-size: 13px;
}
```

---

## 5) Files/Modules Touched

| File             | Change                                                                                                                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `css/styles.css` | Convert panel to bottom mini-bar layout, restyle playlist rows (text-forward, artist column), inline progress bar, new `.side-chip` styles                                             |
| `index.html`     | Restructure player markup into mini-bar layout; add side-chip button element                                                                                                           |
| `js/state.js`    | Add `favorites: {}` to initial state                                                                                                                                                   |
| `js/ui.js`       | Add favorite-toggle click handler, update heart icon on state change                                                                                                                   |
| `js/app.js`      | Load saved favorites from `localStorage` on init                                                                                                                                       |
| `js/playlist.js` | Update row-building logic to output title + artist columns instead of thumbnail-heavy rows (artist name: parse from oEmbed `author_name` field, already available from the same fetch) |
| `js/player.js`   | **No change** — playback logic untouched                                                                                                                                               |

---

## 6) Acceptance Criteria

- [ ] Default player view is a slim bottom mini-bar — background artwork visible above it at all times.
- [ ] Playlist rows show title (left) + artist (right), legible without thumbnails dominating.
- [ ] Progress bar sits inline within the mini-bar, not as a separate full-width element.
- [ ] Side favorite-chip is visible independent of playlist state, toggles correctly, persists across page reloads via `localStorage`.
- [ ] Playlist still opens only on explicit toggle click (regression check against previous fix).
- [ ] All existing playback functionality unchanged.
- [ ] Responsive check 320px–1920px — mini-bar and side chip don't overlap on narrow screens (stack or reposition chip above mini-bar if needed on mobile).

---

## 7) Out of Scope (this pass)

- No favorites-filter view yet (flagged as a future addition, not built now).
- No changes to YouTube IFrame API integration or metadata-fetch mechanics beyond reading `author_name` from the existing oEmbed response (already fetched, just extracting one more field).
- No deployment steps — still gated behind full sign-off on the running site.
