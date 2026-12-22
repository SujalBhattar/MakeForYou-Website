import { finePointer, reducedMotion, clamp } from './env.js';

// The gravity cursor, page side: display letters lean toward the pointer and buttons
// drift a little toward it. The 3D scene bends itself in js/scene/post.js.
// Body text, links and form fields are never touched.
//
// The letter physics (quadratic falloff, spring, tilt) are ported to plain JavaScript from
// Text Repel by Componentry, (c) 2026 Harsh Jadhav, MIT: vendor/componentry/LICENSE
const REACH = 200;
const STRENGTH = 32;
const STIFFNESS = 180;
const DAMPING = 14;
const MASS = 0.4;
const TILT = 0.3;

function splitHeading(heading) {
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  const spoken = document.createElement('span');
  spoken.className = 'sr-only';
  const letters = [];

  const walk = (from, to) => {
    for (const child of from.childNodes) {
      if (child.nodeName === 'BR') { to.append(document.createElement('br')); spoken.append(' '); continue; }
      if (child.nodeType !== Node.TEXT_NODE) { const copy = child.cloneNode(false); to.append(copy); walk(child, copy); continue; }
      spoken.append(child.data);
      const size = parseFloat(getComputedStyle(child.parentElement).fontSize);
      const range = document.createRange();
      let index = 0;
      for (const part of child.data.split(/(\s+)/)) {
        if (!part.trim()) { to.append(part); index += part.length; continue; }
        const word = document.createElement('span');
        word.className = 'word';
        let previous = null;
        for (const char of part) {
          range.setStart(child, index);
          range.setEnd(child, index + char.length);
          index += char.length;
          const box = range.getBoundingClientRect();
          const el = document.createElement('span');
          el.className = 'letter';
          el.textContent = char;
          word.append(el);
          letters.push({ el, left: box.left, previous, size, x: 0, y: 0, vx: 0, vy: 0 });
          previous = letters.at(-1);
        }
        to.append(word);
      }
    }
  };
  walk(heading, visual);
  heading.replaceChildren(spoken, visual);
  return letters;
}

// Splitting text drops the font's kerning, so put each measured gap back in ems.
function restoreKerning(letters) {
  const boxes = letters.map((l) => l.el.getBoundingClientRect());
  const at = new Map(letters.map((l, i) => [l, boxes[i]]));
  const gaps = letters.map((l) => {
    if (!l.previous) return 0;
    const natural = l.left - l.previous.left;
    const split = at.get(l).left - at.get(l.previous).left;
    return Math.abs(natural - split) < l.size * 0.3 ? (natural - split) / l.size : 0;
  });
  letters.forEach((l, i) => { if (Math.abs(gaps[i]) > 0.002) l.el.style.marginLeft = `${gaps[i].toFixed(4)}em`; });
}

export function initCursor() {
  if (!finePointer.matches || reducedMotion.matches) return;

  const headings = [];
  let pointer = null;
  let frame = 0;

  const measure = (h) => {
    const box = h.el.getBoundingClientRect();
    for (const l of h.letters) {
      const b = l.el.getBoundingClientRect();
      l.ox = b.left + b.width / 2 - box.left - l.x;
      l.oy = b.top + b.height / 2 - box.top - l.y;
    }
    h.width = innerWidth;
  };

  let before = 0;
  const tick = (now) => {
    frame = 0;
    const dt = clamp((now - before) / 1000, 0.004, 0.02);
    before = now;
    let moving = false;
    for (const h of headings) {
      if (!h.visible) continue;
      const box = h.el.getBoundingClientRect();
      const near = pointer && pointer.x > box.left - REACH && pointer.x < box.right + REACH && pointer.y > box.top - REACH && pointer.y < box.bottom + REACH;
      if (!near && !h.awake) continue;
      if (h.width !== innerWidth) measure(h);
      h.awake = false;
      for (const l of h.letters) {
        let tx = 0;
        let ty = 0;
        if (near) {
          const dx = pointer.x - box.left - l.ox;
          const dy = pointer.y - box.top - l.oy;
          const d = Math.hypot(dx, dy) || 1;
          const pull = Math.min(STRENGTH * clamp(1 - d / REACH) ** 2, d * 0.35);
          tx = (dx / d) * pull;
          ty = (dy / d) * pull;
        }
        l.vx += (((tx - l.x) * STIFFNESS - l.vx * DAMPING) / MASS) * dt;
        l.vy += (((ty - l.y) * STIFFNESS - l.vy * DAMPING) / MASS) * dt;
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        if (Math.abs(l.vx) + Math.abs(l.vy) > 1.5 || Math.abs(tx - l.x) + Math.abs(ty - l.y) > 0.05) h.awake = true;
        else { l.x = tx; l.y = ty; l.vx = 0; l.vy = 0; }
        l.el.style.transform = l.x || l.y ? `translate(${l.x.toFixed(2)}px,${l.y.toFixed(2)}px) rotate(${(l.x * TILT).toFixed(2)}deg)` : '';
      }
      moving ||= h.awake;
    }
    if (moving) frame = requestAnimationFrame(tick);
  };
  const wake = () => { frame ||= requestAnimationFrame(tick); };

  const visibility = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const h = headings.find((item) => item.el === entry.target);
      if (h) h.visible = entry.isIntersecting;
    }
  });

  document.fonts.ready.then(() => {
    document.querySelectorAll('[data-gravity]').forEach((el) => {
      const letters = splitHeading(el);
      restoreKerning(letters);
      headings.push({ el, letters, visible: false, awake: false, width: 0 });
      visibility.observe(el);
    });
  });

  addEventListener('pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY }; wake(); }, { passive: true });
  addEventListener('scroll', wake, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { pointer = null; wake(); });

  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    el.style.transition = 'translate .45s cubic-bezier(.22,.8,.24,1), background .3s';
    el.addEventListener('pointermove', (e) => {
      const box = el.getBoundingClientRect();
      const x = (e.clientX - box.left - box.width / 2) * 0.12;
      const y = (e.clientY - box.top - box.height / 2) * 0.22;
      el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    });
    el.addEventListener('pointerleave', () => { el.style.translate = ''; });
  });
}
