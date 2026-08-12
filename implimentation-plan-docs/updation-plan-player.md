# UPDATE_PLAN_v4.md
## Mini-Bar Player — Reduce Height

**Context:** Everything else confirmed working. Per the latest screenshot, the bottom floating mini-bar is taller than needed — this plan reduces its height while keeping all elements (art, title/artist, progress, transport, volume, playlist toggle) legible and functional.

---

## 1) What's Being Changed

| Element | Current (approx.) | Updated (approx.) |
|---|---|---|
| Mini-bar total height | ~110–120px | ~64–72px |
| Album art (circular) | ~64px | ~44px |
| Title/artist text block | Two lines, generous line-height | Tighter line-height, slightly smaller artist sub-label |
| Play button | ~56px | ~40–44px |
| Prev/Next/EQ/Volume/Playlist icons | ~32px | ~24–26px |
| Internal padding (top/bottom) | Generous | Reduced to ~8–10px vertical |
| Progress bar | Own visual weight below text | Thinner line, tighter to title/artist row |

---

## 2) Root Cause (why it's tall currently)

- Album art circle size was carried over from the earlier full panel design, not resized for the compact mini-bar.
- Vertical padding on the outer bar container wasn't tightened when the layout changed from a tall panel to a horizontal strip.
- Icon sizes (play button especially) are still at "primary control" scale, appropriate for a standalone panel, oversized for a slim bar.

---

## 3) CSS Changes (`styles.css`)

```css
.mini-bar{
  height:auto;
  padding:8px 16px;       /* was larger, e.g. 16px+ */
  display:flex;
  align-items:center;
  gap:14px;
}

.mini-bar .art{
  width:44px; height:44px;   /* was ~64px */
  border-radius:8px;
  flex-shrink:0;
}

.mini-bar .title{
  font-size:15px;             /* slightly reduced */
  line-height:1.2;
}
.mini-bar .artist{
  font-size:12px;
  color:var(--metal);
  line-height:1.1;
}

.mini-bar .progress{
  height:3px;                 /* thinner line */
  margin-top:4px;
}

.mini-bar .btn-play{
  width:42px; height:42px;    /* was ~56px */
  font-size:16px;
}
.mini-bar .btn-sm,
.mini-bar .icon-btn{
  width:26px; height:26px;
  font-size:13px;
}
```

---

## 4) Layout Adjustment Note

- Keep all elements on a **single horizontal row** — do not wrap title/artist and progress bar onto separate stacked rows if avoidable; stacking is what's currently adding the extra height.
- If title + artist truly need to stay stacked (for marquee/overflow reasons), keep that stack's combined height under ~34px total (title 15px line + artist 12px line + small gap), not the current looser spacing.

---

## 5) Files/Modules Touched

| File | Change |
|---|---|
| `css/styles.css` | Resize `.mini-bar` padding, art size, button/icon sizes, progress bar thickness, text line-heights |
| `index.html` | No structural change needed — same elements, just resized via CSS |
| `js/*` | **No change** — purely visual, zero logic impact |

---

## 6) Acceptance Criteria

- [ ] Mini-bar height reduced to roughly 64–72px total (down from ~110–120px).
- [ ] All text (title, artist, time) remains clearly legible at the smaller size.
- [ ] All buttons remain comfortably tappable on mobile (minimum ~40px touch target maintained for primary play button; secondary icons can be slightly smaller but not below ~24px).
- [ ] Background artwork above the bar is now more visible due to the reduced footprint.
- [ ] No regression to click/tap functionality on any control.
- [ ] Responsive check 320px–1920px — confirm reduced sizing doesn't cause icon overlap on narrow screens.

---

## 7) Out of Scope

- No changes to playlist overlay, quote overlay, or playback/API logic.
- No deployment steps.