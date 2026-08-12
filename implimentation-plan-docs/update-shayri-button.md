# UPDATE_PLAN_v3.md
## Quote Button — Hindi Label + Visibility Highlight Effect

**Context:** Everything else in the project is confirmed working and approved. This is a single, small, isolated update — no other logic touched.

---

## 1) Change Requested

| Item | Current | Updated |
|---|---|---|
| Button content | Quote mark icon (`❝`) only | Hindi text label, e.g. **"शायरी"** (Shayari) — button now reads as a clear call-to-action instead of an ambiguous symbol |
| Visibility | Plain button, blends into dark background (per screenshot — barely visible circular button) | Add a **highlight/glow effect** so the button is clearly noticeable against the dark cabinet artwork |

### Suggested label wording
Since the button *opens* the shayari overlay, a clearer label than just "शायरी" alone would be:
- **"शायरी देखें"** ("See the shayari") — most natural instruction-style label, recommended.
- Or simply **"शायरी"** if you want it minimal/icon-like rather than instructional.

*(Confirm which of these two you prefer — plan below assumes "शायरी देखें" as the default; easy one-word swap either way.)*

---

## 2) Files/Modules Touched

| File | Change |
|---|---|
| `index.html` | Replace button's inner content from `❝` to Hindi text label |
| `css/styles.css` | Add glow/highlight styling to `.side-chip` (or equivalent quote-trigger button class) |
| `js/*` | **No change** — purely a label + style update, zero logic impact |

---

## 3) Markup Change

```html
<!-- Before -->
<button class="side-chip" id="quoteTriggerBtn" aria-label="Show quote">❝</button>

<!-- After -->
<button class="side-chip" id="quoteTriggerBtn" aria-label="शायरी देखें">शायरी देखें</button>
```

---

## 4) CSS — Highlight/Glow Effect

```css
.side-chip{
  /* existing positioning/padding stays as-is */
  font-family:'Noto Serif Devanagari', serif;
  font-size:14px;
  color:var(--cream);
  background:rgba(28,16,10,0.75);
  border:1px solid rgba(255,181,69,0.4);
  box-shadow:
    0 0 12px rgba(255,181,69,0.35),
    0 0 24px rgba(255,181,69,0.15);
  animation: chipPulse 2.4s ease-in-out infinite;
}

@keyframes chipPulse{
  0%, 100%{ box-shadow:0 0 12px rgba(255,181,69,0.35), 0 0 24px rgba(255,181,69,0.15); }
  50%{ box-shadow:0 0 18px rgba(255,181,69,0.55), 0 0 34px rgba(255,181,69,0.25); }
}

@media (prefers-reduced-motion: reduce){
  .side-chip{ animation:none; }
}
```

**Why a slow pulse, not a static glow:** a gentle breathing glow draws the eye without being distracting or looking like an error/alert state — fits the ambient, unhurried retro mood already established elsewhere (ambient background pulse, ember-like amber tones).

---

## 5) Acceptance Criteria

- [ ] Button now displays Hindi text ("शायरी देखें" or your confirmed wording) instead of the quote-mark icon.
- [ ] Button has a visible amber glow/highlight, clearly noticeable against the dark cabinet artwork in all lighting areas of the background.
- [ ] Glow animation is subtle (pulsing), not jarring, and respects `prefers-reduced-motion`.
- [ ] `aria-label` updated to match visible text (accessibility parity).
- [ ] No change to click behavior, overlay logic, or any other part of the app.

---

## 6) Out of Scope

- No changes to quote content, overlay layout, playlist, or playback logic.
- No deployment steps.