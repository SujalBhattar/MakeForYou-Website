import { reducedMotion } from './env.js';

// Only things below the first screen are hidden, and only once this script is running.
export function initReveal() {
  if (reducedMotion.matches) return;
  const items = [...document.querySelectorAll('[data-reveal]')]
    .filter((el) => el.getBoundingClientRect().top > innerHeight);
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      target.classList.add('is-revealed');
      target.classList.remove('will-reveal');
      setTimeout(() => target.classList.remove('is-revealed'), 1300);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => { el.classList.add('will-reveal'); observer.observe(el); });
  // Keyboard focus must never land on something still hidden.
  document.addEventListener('focusin', (e) => e.target.closest('.will-reveal')?.classList.remove('will-reveal'));
}
