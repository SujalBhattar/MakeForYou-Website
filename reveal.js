import { reducedMotion } from './env.js';

// Only things below the first screen are hidden, and only once this script is running.
export function initReveal() {
  if (reducedMotion.matches) return;
  const items = [...document.querySelectorAll('[data-reveal]')]
    .filter((el) => el.getBoundingClientRect().top > innerHeight);
  const observer = new IntersectionObserver((entries) => {
    // Things that arrive together follow one another, top to bottom, instead of moving as a block.
    let order = 0;
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      const wait = Math.min(order++, 4) * 90;
      target.style.setProperty('--wait', `${wait}ms`);
      target.classList.add('is-revealed');
      target.classList.remove('will-reveal');
      setTimeout(() => { target.classList.remove('is-revealed'); target.style.removeProperty('--wait'); }, 1300 + wait);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => { el.classList.add('will-reveal'); observer.observe(el); });
  // Keyboard focus must never land on something still hidden.
  document.addEventListener('focusin', (e) => e.target.closest('.will-reveal')?.classList.remove('will-reveal'));
}
