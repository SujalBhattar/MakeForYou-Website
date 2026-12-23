// MakeForYou 2.0 entry point. Each feature lives in its own small module in js/.
import { initNav } from './js/nav.js';
import { initScroll } from './js/scroll.js';
import { initReveal } from './js/reveal.js';
import { initWordmark } from './js/wordmark.js';
import { initForm } from './js/form.js';
import { bootScene } from './js/scene/boot.js';

window.mfyStarted = true;

// One feature failing must never take the others down with it.
for (const start of [initNav, initScroll, initReveal, initWordmark, initForm, bootScene]) {
  try { start(); } catch (error) { console.error(`${start.name} could not start`, error); }
}
document.getElementById('year').textContent = new Date().getFullYear();
