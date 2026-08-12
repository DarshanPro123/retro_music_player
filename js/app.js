/**
 * app.js — Entry point
 * Bootstraps controls, loads persisted data, then initiates YT Player API load.
 */

import { initPlayer } from './player.js';
import { bindControls } from './ui.js';
import { setState } from './state.js';

document.addEventListener('DOMContentLoaded', () => {
  bindControls();   // Wire buttons → state actions (safe pre-API-ready)
  initPlayer();     // Dynamically inject YT IFrame API script → construct YT.Player
});
