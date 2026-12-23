import { clamp, lerp, smooth } from '../env.js';

// The scroll story: one shot per section, and one continuous move between them.
//   az, el, dist    where the camera sits around the seed (radians, radians, units)
//   x, y            where the seed lands on screen, as a share of width / height from the centre
//   open            how far each of the four petals has opened
//   warm            where the light comes from: 0 cool from the left, 1 warm from the right
//   liquid, orbit   how much liquid is present and how strongly it circles the seed
//   dim             fade toward the page colour, so content can lead
//   clear           keeps ribbons off the text: -1 clears the left side, 1 the right, 2 both
//   hush            keeps ribbons off the lower half, where phones carry the text
//   float           share of idle turning, floating and breathing
// On wide screens the seed stays to the right of the words; only the closing shot brings it to the centre.
const Q = Math.PI / 2;
const all = (v) => [v, v, v, v];
const shot = (values) => ({ az: 0, el: 0.2, dist: 9, x: 0.25, y: 0, open: all(0.1), liquid: 0.6, orbit: 0.5, dim: 0, clear: -0.95, float: 1, hush: 0, warm: 0, ...values });

const wide = {
  hero: shot({ az: -1.2, el: 0.18, dist: 9.6, x: 0.235, open: [0.36, 0.24, 0.32, 0.2], liquid: 0.9, orbit: 0.9, clear: -0.92 }),
  studio: shot({ az: -0.9, el: 0.28, dist: 9.6, open: [0.42, 0.3, 0.38, 0.26], warm: 0.15 }),
  servicesIntro: shot({ az: -0.6, el: 0.36, dist: 10.5, open: all(0.28), warm: 0.25 }),
  service: (i) => shot({ az: Q * i - 0.32, el: 0.58, dist: 12, y: 0.05, open: [0, 1, 2, 3].map((k) => (k === i ? 0.95 : k < i ? 0.42 : 0.14)), liquid: 0.45, orbit: 0.4, float: 0.6, warm: 0.3 + i * 0.05 }),
  work: shot({ az: Q * 3.3, el: 0.3, dist: 18, x: 0.34, open: all(0.4), liquid: 0.3, orbit: 0.3, dim: 0.86, clear: 0, warm: 0.45 }),
  manifesto: shot({ az: Q * 3.55, el: 0.26, dist: 10, open: all(0.3), warm: 0.5 }),
  processIntro: shot({ az: Q * 3.75, el: 0.24, dist: 11, open: all(0.28), liquid: 0.45, warm: 0.55 }),
  stage: (i) => shot({ az: Q * (3.85 + i * 0.16), el: [0.26, 0.34, 0.44, 0.54][i], dist: [10.5, 11.2, 12.4, 13.4][i], open: all([0.36, 0.52, 0.68, 0.8][i]), liquid: 0.45, float: 0.7, warm: 0.6 + i * 0.06 }),
  contact: shot({ az: Q * 4.6, el: 0.4, dist: 17, x: 0, y: 0.08, open: all(0.84), liquid: 0.3, orbit: 0.3, dim: 0.72, clear: 0, float: 0.5, warm: 0.85 }),
  finale: shot({ az: Q * 4.5 + 0.78, el: 0.72, dist: 16, x: 0, y: 0.17, open: all(1), liquid: 0.5, orbit: 0.6, clear: 0, float: 0.8, warm: 1 }),
};
// Phones and narrow tablets: the seed opens the page, then steps back to the upper right, faded, so words lead.
const aside = (s, values) => ({ ...s, x: 0.22, y: 0.17, dist: 17, dim: Math.max(s.dim, 0.74), clear: 0, liquid: 0.3, ...values });
const narrow = {
  hero: shot({ ...wide.hero, dist: 21, x: 0.03, y: 0.27, clear: 0, hush: 1 }),
  studio: aside(wide.studio),
  servicesIntro: aside(wide.servicesIntro),
  service: (i) => aside(wide.service(i), { dim: 0.66 }),
  work: aside(wide.work, { dim: 0.92 }),
  manifesto: aside(wide.manifesto),
  processIntro: aside(wide.processIntro),
  stage: (i) => aside(wide.stage(i), { dim: 0.68 }),
  contact: aside(wide.contact, { dim: 0.88 }),
  finale: shot({ ...wide.finale, dist: 20, y: 0.16 }),
};

const blendShots = (a, b, t) => {
  const out = { open: a.open.map((v, i) => lerp(v, b.open[i], t)) };
  for (const key in a) if (key !== 'open') out[key] = lerp(a[key], b[key], t);
  return out;
};

export function createStory() {
  const find = (name) => document.querySelector(`[data-chapter="${name}"]`);
  const manifesto = find('manifesto');
  const opaque = [...document.querySelectorAll('[data-opaque]')];
  let keys = [];
  let flood = [0, 0];
  let covers = [];
  let words = [];
  const range = document.createRange();

  const measure = () => {
    const small = innerWidth <= 960;
    const set = small ? narrow : wide;
    // Squarer windows have less room beside the words, so the camera steps back.
    const back = small ? 1 : clamp((1.55 * innerHeight) / innerWidth, 1, 1.35);
    const vh = innerHeight;
    const box = (el) => { const b = el.getBoundingClientRect(); return { top: b.top + scrollY, bottom: b.bottom + scrollY, mid: b.top + scrollY + b.height / 2 }; };
    // Each key holds its shot from `from` to `to`, measured where the middle of the window sits on the page.
    const key = (at, hold, s) => ({ from: at - hold * vh, to: at + hold * vh, shot: s });
    const services = [...document.querySelectorAll('.service')].map((el, i) => key(box(el).mid, 0.1, set.service(i)));
    const steps = [...document.querySelectorAll('.step')].map((el, i) => key(box(el).mid, 0.06, set.stage(i)));
    const work = box(find('work'));
    const contact = box(find('contact'));
    const finale = box(find('finale'));
    keys = [
      { from: 0, to: vh * 0.5, shot: set.hero },
      key(box(find('studio')).mid, 0.08, set.studio),
      key(box(document.querySelector('.services-head')).mid, 0.05, set.servicesIntro),
      ...services,
      { from: work.top + vh * 0.25, to: work.bottom - vh * 0.25, shot: set.work },
      key(box(manifesto).mid, 0.08, set.manifesto),
      key(box(find('process').querySelector('.process-head')).mid, 0.05, set.processIntro),
      ...steps,
      key(Math.min(contact.mid, finale.top - vh * 0.5), 0.08, set.contact),
      { from: finale.top, to: finale.bottom + vh * 9, shot: { ...set.finale } },
    ];
    // Centre the open seed in whatever space is left above the signature at the very end of the page,
    // and step back if that space is short, so the petals never cover the name.
    const end = document.documentElement.scrollHeight - vh;
    const top = Math.max(document.getElementById('header').offsetHeight, finale.top - end);
    const room = Math.max(1, box(document.querySelector('.footer-mark')).top - end - top - 0.07 * vh);
    const last = keys.at(-1).shot;
    last.y = 0.5 - (top + room / 2) / vh;
    last.dist = set.finale.dist * clamp((0.62 * vh) / room, 1, 2);
    if (back > 1) keys.forEach((k) => { k.shot = { ...k.shot, dist: k.shot.dist * back }; });
    const m = box(manifesto);
    flood = [m.top, m.bottom];
    covers = opaque.map(box);
    // Every line of text that sits directly on the scene. post.js lays a soft mist behind the ones on screen.
    words = [...document.querySelectorAll('main :is(.kicker,h1,h2,h3,p,.link,li):not(.manifesto *,.form *,.project-art *,.growing,.methods li,.step),.marquee,.methods a')]
      .map((el) => {
        range.selectNodeContents(el.querySelector(':scope > [aria-hidden=true]:not(svg)') || el);
        const b = range.getBoundingClientRect();
        return { left: b.left / innerWidth, right: b.right / innerWidth, top: b.top + scrollY, bottom: b.bottom + scrollY };
      })
      .filter((b) => b.right > b.left);
  };

  return {
    measure,
    at(scroll) {
      const y = scroll + innerHeight / 2;
      const i = keys.findIndex((k) => y <= k.to);
      if (i < 0) return keys.at(-1).shot;
      if (i === 0 || y >= keys[i].from) return keys[i].shot;
      const before = keys[i - 1];
      const span = keys[i].from - before.to;
      return span <= 0 ? keys[i].shot : blendShots(before.shot, keys[i].shot, smooth((y - before.to) / span));
    },
    nearest(scroll) {
      const y = scroll + innerHeight / 2;
      let best = 0, distance = Infinity;
      keys.forEach((k, i) => { const d = y < k.from ? k.from - y : Math.max(0, y - k.to); if (d < distance) { best = i; distance = d; } });
      return { index: best, shot: keys[best].shot };
    },
    // Where the liquid starts and ends on screen, 1 = top edge of the window, 0 = bottom edge.
    flood: (scroll) => flood.map((v) => clamp(1 - (v - scroll) / innerHeight, -2, 3)),
    // Fills `out` with up to out.length text areas in screen space: left, bottom, right, top.
    words(scroll, out) {
      let n = 0;
      for (const b of words) {
        if (n === out.length) break;
        if (b.bottom < scroll || b.top > scroll + innerHeight) continue;
        out[n++].set(b.left, 1 - (b.bottom - scroll) / innerHeight, b.right, 1 - (b.top - scroll) / innerHeight);
      }
      return n;
    },
    covered: (scroll) => covers.some((c) => c.top <= scroll && c.bottom >= scroll + innerHeight),
  };
}
