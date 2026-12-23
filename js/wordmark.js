import { reducedMotion, clamp } from './env.js';

// The closing signature. The letters come up one after another the first time the name is seen; the word then
// settles to full size and a soft light crosses it as the visitor scrolls to the end, coming to rest under the seed.
export function initWordmark() {
  if (reducedMotion.matches) return;
  const link = document.querySelector('.footer-mark');
  const mark = link.querySelector('.mark');
  const letters = [];

  // Where each letter sits in the untouched word, in ems, so splitting it keeps the font's own kerning.
  const split = () => {
    const text = mark.firstChild;
    const size = parseFloat(getComputedStyle(mark).fontSize);
    const range = document.createRange();
    const left = [...text.data].map((_, i) => { range.setStart(text, i); range.setEnd(text, i + 1); return range.getBoundingClientRect().left; });
    const chars = [...text.data].map((char, i) => {
      const el = document.createElement('span');
      el.className = 'mark-letter';
      el.textContent = char;
      el.style.setProperty('--i', i);
      letters.push(el);
      return el;
    });
    mark.replaceChildren(...chars);
    mark.classList.add('is-split');
    const now = chars.map((el) => el.offsetLeft);
    chars.forEach((el, i) => {
      if (!i) return;
      const kern = (left[i] - left[i - 1] - (now[i] - now[i - 1])) / size;
      el.style.marginLeft = `${(kern - 0.1).toFixed(4)}em`;
    });
  };

  let width = 0;
  const measure = () => {
    width = mark.offsetWidth;
    mark.style.setProperty('--w', `${width}px`);
    letters.forEach((el) => el.style.setProperty('--x', `${el.offsetLeft - mark.offsetLeft}px`));
  };

  let queued = false;
  let near = false;
  const update = () => {
    queued = false;
    const box = link.getBoundingClientRect();
    const left = document.documentElement.scrollHeight - innerHeight - scrollY;
    const seen = innerHeight - box.top; // how far the name has come into the window
    mark.style.setProperty('--settle', clamp(seen / (box.height * 1.15)).toFixed(4));
    mark.style.setProperty('--light', `${(width * (-0.35 + 0.87 * clamp(seen / (seen + left)))).toFixed(1)}px`);
  };
  const queue = () => { if (near && !queued) { queued = true; requestAnimationFrame(update); } };

  document.fonts.ready.then(() => {
    split();
    measure();
    mark.classList.add('is-waiting');
    update();
    const show = () => { mark.classList.remove('is-waiting'); arrive.disconnect(); };
    const arrive = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) show(); }, { threshold: 0.3 });
    arrive.observe(link);
    link.addEventListener('focus', show, { once: true });
    // Nothing is computed while the name is far away.
    new IntersectionObserver(([entry]) => { near = entry.isIntersecting; queue(); }, { rootMargin: '20% 0px' }).observe(link);
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', () => { measure(); update(); }, { passive: true });
  });
}
