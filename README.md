# 🎵 Retro Cassette YouTube Music Player

A static, single-page retro/skeuomorphic cassette-deck music player that streams a fixed YouTube playlist via fully custom controls.

## Features

- **Cassette Deck UI** — spinning reels, LED marquee, EQ bars
- **Full Playback Controls** — play/pause, next/prev, scrubber seek, volume
- **Live Playlist** — thumbnails + oEmbed-resolved titles, active row highlighting
- **Accessible** — keyboard nav, aria-labels, visible focus, reduced-motion support
- **No API key required** — YouTube IFrame API + public oEmbed only
- **Responsive** — works from 320px to 1920px

## Running Locally

Since the app uses ES modules and `fetch()` (for oEmbed), serve it via a local HTTP server:

```bash
# Option 1 — Node (npx serve)
npx serve .

# Option 2 — Python
python3 -m http.server 8080
```

Then open `http://localhost:3000` (or `8080`).

> ⚠️ **Do not** open `index.html` directly as a `file://` URL — ES modules and fetch() will be blocked by CORS.

## Project Structure

```
retro_music/
├── index.html          # Main HTML document
├── assets/
│   └── image1.png      # Background artwork
├── css/
│   └── styles.css      # All styles (custom properties, animations)
├── js/
│   ├── app.js          # Entry point
│   ├── player.js       # YouTube IFrame API wrapper
│   ├── ui.js           # DOM rendering + animations
│   ├── playlist.js     # Playlist builder + oEmbed resolver
│   └── state.js        # Central state + pub/sub
└── implimentation-plan.md
```

## Tech Stack

| Layer | Choice |
|---|---|
| Markup/Styling/Logic | Vanilla HTML + CSS + JS (ES2020+) |
| Playback | YouTube IFrame Player API |
| Metadata | `getVideoData()` + public oEmbed |
| Build tooling | None (MVP) |

## Playlist

Hardcoded playlist ID: `PL6rdwy5VRWQM-09PBhMEY2hFYr5_ty4Zl`

## Accessibility

- All controls are `<button>` / `<input>` with `aria-label`
- Focus visible style: amber glow ring
- `prefers-reduced-motion` disables reel spin, marquee, EQ animations
- Live region (`aria-live`) for track title updates

## Known Limitations

- Audio-reactive visualizer not possible (YouTube blocks buffer access) — EQ bars are state-simulated
- oEmbed requires network; offline mode shows video IDs as fallback titles
- Ad-blockers may block the YouTube IFrame API — a "Player unavailable" banner is shown

## Roadmap

| Phase | Scope |
|---|---|
| Phase 2 | Vite build, asset minification, localStorage persistence |
| Phase 3 | Deploy to GitHub Pages / Vercel |
| Phase 4 | Build-time oEmbed JSON manifest (remove runtime fetch) |
| Phase 5 | PWA manifest + offline shell |
