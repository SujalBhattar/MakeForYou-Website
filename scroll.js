import { reducedMotion, clamp } from './env.js';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
let frame = 0;
let cancel = () => {};

export function glideTo(y, done = () => {}) {
  cancel();
  const start = window.scrollY;
  const end = clamp(y, 0, document.documentElement.scrollHeight - innerHeight);
  const distance = end - start;
  if (reducedMotion.matches || Math.abs(distance) < 2) { window.scrollTo(0, end); done(); return; }

  const duration = clamp(Math.abs(distance) * 0.4, 600, 1500);
  const interrupts = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  cancel = () => {
    cancelAnimationFrame(frame);
    interrupts.forEach((type) => removeEventListener(type, cancel));
  };
  interrupts.forEach((type) => addEventListener(type, cancel, { passive: true }));
  let began = 0;
  const step = (now) => {
    began ||= now;
    const p = Math.min((now - began) / duration, 1);
    window.scrollTo(0, start + distance * ease(p));
    if (p < 1) frame = requestAnimationFrame(step);
    else { cancel(); done(); }
  };
  frame = requestAnimationFrame(step);
}

function initAnchors() {
  document.querySelectorAll('a[href^="#"]:not(.skip-link)').forEach((link) => {
    const id = link.hash.slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    link.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const top = id === 'home';
      const header = document.getElementById('header').offsetHeight;
      const y = top ? 0 : target.getBoundingClientRect().top + scrollY - (target.dataset.chapter === 'manifesto' ? 0 : header);
      glideTo(y, () => {
        history.replaceState(null, '', top ? location.pathname + location.search : `#${id}`);
        // Keyboard and screen reader users continue from the section they jumped to.
        target.setAttribute('tabindex', '-1');
        target.style.outline = 'none';
        target.focus({ preventScroll: true });
      });
    });
  });
}

export function initScroll() {
  initAnchors();
  const header = document.getElementById('header');
  const marquee = document.querySelector('.marquee');
  const track = marquee.firstElementChild;
  const progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.append(progress);

  const frame = document.querySelector('.project-mfy .project-art');
  const picture = frame.firstElementChild;

  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? clamp(scrollY / max) : 0})`;
    header.classList.toggle('is-scrolled', scrollY > 24);
    // The marquee moves with the visitor's scroll, so it never runs on its own.
    if (!reducedMotion.matches) {
      const box = marquee.getBoundingClientRect();
      if (box.bottom > 0 && box.top < innerHeight) {
        const seen = (innerHeight - box.top) / (innerHeight + box.height);
        track.style.transform = `translate3d(${(-seen * track.scrollWidth) / 3}px,0,0)`;
      }
      // The studio's own picture drifts a little inside its frame. The screenshot beside it stays still: it must not be cropped.
      const { top, bottom, height } = frame.getBoundingClientRect();
      if (bottom > 0 && top < innerHeight) picture.style.translate = `0 ${((innerHeight - top) / (innerHeight + height) - 0.5) * 7}%`;
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  update();
}
