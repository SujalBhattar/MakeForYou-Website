import { reducedMotion } from './env.js';

export function initTheme() {
  const root = document.documentElement;
  const button = document.querySelector('.theme-toggle');
  const meta = document.querySelector('meta[name="theme-color"]');
  let timer = 0;

  const apply = (theme, save) => {
    if (save && !reducedMotion.matches) {
      root.classList.add('theme-fade');
      clearTimeout(timer);
      timer = setTimeout(() => root.classList.remove('theme-fade'), 500);
    }
    root.dataset.theme = theme;
    if (meta) meta.content = theme === 'dark' ? '#0f1811' : '#e5e8ce';
    button.setAttribute('aria-checked', String(theme === 'dark'));
    if (save) {
      try { localStorage.setItem('mfy-theme', theme); } catch { /* storage can be blocked */ }
    }
    window.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
  };

  apply(root.dataset.theme === 'dark' ? 'dark' : 'light', false);
  button.addEventListener('click', () => apply(root.dataset.theme === 'dark' ? 'light' : 'dark', true));
}
