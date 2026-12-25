export function initNav() {
  const header = document.getElementById('header');
  const button = header.querySelector('.menu-button');
  const nav = document.getElementById('site-nav');
  const links = [...nav.querySelectorAll('a')];

  const setOpen = (open) => {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    nav.classList.toggle('open', open);
  };
  const isOpen = () => nav.classList.contains('open');

  button.addEventListener('click', () => {
    const open = !isOpen();
    setOpen(open);
    if (open) links[0].focus();
  });
  header.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('click', (e) => { if (isOpen() && !e.target.closest('.nav,.menu-button')) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) { setOpen(false); button.focus(); }
  });
  // Tabbing past the last link closes the menu instead of leaving it open over the page.
  header.addEventListener('focusout', (e) => { if (isOpen() && e.relatedTarget && !header.contains(e.relatedTarget)) setOpen(false); });
  window.matchMedia('(min-width: 60.01rem)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const link = links.find((a) => a.hash === `#${entry.target.id}`);
      if (!link) continue;
      if (entry.isIntersecting) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -54% 0px' });
  document.querySelectorAll('main section[id]').forEach((s) => observer.observe(s));
}
