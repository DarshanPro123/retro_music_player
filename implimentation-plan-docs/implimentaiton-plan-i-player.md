# UPDATE_PLAN_v5.md

## Mini-Bar Player — Reposition to Right Side (Compact Floating Widget)

**Context:** Current mini-bar spans full-width across the bottom, covering the shop/street imagery. Per your latest screenshot, the right side has a comparatively open area — moving the player there instead of stretching across the bottom keeps more of the artwork visible overall.

---

## 1) What's Changing

| Aspect             | Current                                       | Updated                                                                                                                                                |
| ------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Position           | Fixed, full-width, bottom of screen           | Fixed, **anchored right side**, compact width (not full-width)                                                                                         |
| Width              | 100vw                                         | `clamp(320px, 30vw, 400px)` — same compact sizing logic used for the earlier centered-panel version                                                    |
| Vertical placement | Bottom edge                                   | Middle-right or bottom-right — positioned over the emptier area (sky/wires zone or lower-right ground), not overlapping the shop stall or the portrait |
| Layout inside bar  | Single horizontal row (art → text → controls) | Same row content, but now wraps within a narrower fixed-width box — may need slight internal stacking (see §3)                                         |

---

## 2) Why Right Side, Not Bottom

- Bottom-full-width covers the entire width of the scene regardless of what's underneath — always blocks something.
- The right-side area (per your screenshot) has open sky/wire space and only a partial shop edge — a fixed-width panel there blocks less of the artwork than a full-width bottom strip does.
- This mirrors the same logic from the earlier centered-panel repositioning work — anchor to the calmer visual zone, not the busiest one.

---

## 3) Layout Adjustment Needed

Since the bar is no longer full-width, the current single-row layout (art + title/artist + progress + all icons inline) will be **too wide** to fit comfortably in a ~360–400px box. Two options:

**Option A — Two-row compact layout (recommended)**

```
Row 1: [art] [title/artist stacked]
Row 2: [progress bar full width]
Row 3: [prev] [play] [next]   [eq] [vol slider] [playlist icon]
```

Slightly taller than the current single row, but still far more compact than the original tall panel — and fits cleanly in the narrower width.

**Option B — Keep single row, drop/shrink less-critical icons**
Keep everything in one row but shrink EQ indicator and volume slider further, or hide volume slider behind a click-to-reveal icon. Risk: feels cramped at ~360px width.

**Recommendation: Option A** — matches the compact-height work already done in the previous pass, just reflows into 3 short rows instead of 1 wide row.

---

## 4) CSS Direction (`styles.css`)

```css
.mini-bar {
  position: fixed;
  right: 24px;
  top: 50%; /* or bottom:100px, depending on final visual check */
  transform: translateY(-50%);
  width: clamp(320px, 30vw, 400px);
  flex-direction: column; /* was: row */
  align-items: stretch;
  gap: 8px;
  padding: 12px 16px;
}

.mini-bar .top-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mini-bar .transport-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
```

**Vertical placement note:** `top:50%` centers it vertically over the emptier sky/wire zone from your screenshot; if that overlaps the shop signage on very tall viewports, `bottom:80px` (anchored lower-right, above any footer) is the fallback — worth checking both against the live background before finalizing.

---

## 5) Responsive Fallback (important)

- A right-anchored fixed-width panel works well on tablet/desktop widths, but **won't fit sensibly on narrow mobile screens** (< ~480px) — there's no meaningful "right side empty space" left to anchor to once the viewport itself is narrow.
- Add a media query: below `600px` width, revert to the **full-width bottom bar** behavior (previous version) rather than trying to force the right-side floating panel into a cramped phone screen.

```css
@media (max-width: 600px) {
  .mini-bar {
    position: fixed;
    right: 0;
    left: 0;
    top: auto;
    bottom: 0;
    transform: none;
    width: 100%;
    flex-direction: row; /* back to single row on mobile */
  }
}
```

---

## 6) Files/Modules Touched

| File             | Change                                                                                                                      |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `css/styles.css` | Reposition `.mini-bar` to right-anchored fixed panel, restructure internal rows (Option A), add mobile fallback media query |
| `index.html`     | Wrap existing mini-bar children into `.top-row` / `.transport-row` groups for the new stacked layout                        |
| `js/*`           | **No change** — purely layout/positioning, zero logic impact                                                                |

---

## 7) Acceptance Criteria

- [ ] Player now sits fixed on the right side, not stretched full-width across the bottom.
- [ ] Placement doesn't overlap the shop stall imagery or portrait — sits over the calmer sky/wire area.
- [ ] All controls remain fully functional and reasonably sized within the narrower box.
- [ ] Below ~600px width, player reverts to full-width bottom bar (previous layout) rather than breaking.
- [ ] No regression to any click/tap behavior, playlist overlay, or quote overlay positioning (confirm they still open centered correctly relative to the new player position).

---

## 8) Open Question Before Building

Should the vertical anchor be **middle-right** (floating mid-screen) or **bottom-right** (still near the bottom edge, just not full-width)? Both are valid based on your screenshot's empty space — flagging this so the CSS `top`/`bottom` value is set correctly on the first pass rather than guessed.

---

## 9) Out of Scope

- No changes to playback/API logic, playlist content, or quote feature logic.
- No deployment steps.
