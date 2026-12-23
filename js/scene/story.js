import { clamp, lerp, smooth } from '../env.js';

// The scroll story: one shot per section, and one continuous move between them.
//   az, el, dist    where the camera sits around the seed (radians, radians, units)
//   x, y            where the seed lands on screen, as a share of width / height from the centre
//   open            how far each of the four petals has opened
//   liquid, orbit   how much liquid is present and how strongly it circles the seed
//   dim             fade toward the page colour, so content can lead
//   clear           keeps ribbons off the text: -1 clears the left side, 1 the right, 2 both
//   hush            keeps ribbons off the lower half, where phones carry the text
//   spin, float     share of idle turning and floating
const Q = Math.PI / 2;
const shut = [0.05, 0.05, 0.05, 0.05];
const shot = (values) => ({ az: 0, el: 0.2, dist: 9, x: 0, y: 0, open: shut, liquid: 1, orbit: 1, dim: 0, clear: 0, spin: 0, float: 1, hush: 0, ...values });

const wide = {
  hero: shot({ az: -1.2, el: 0.16, dist: 8.6, x: 0.23, y: 0.015, spin: 1, clear: -0.92 }),
  studio: shot({ az: -0.7, el: 0.3, dist: 8.2, x: 0.24, y: -0.02, open: [0.16, 0.1, 0.14, 0.08], orbit: 0.7, clear: 0.95, spin: 1 }),
  servicesIntro: shot({ az: -0.55, el: 0.34, dist: 10, x: 0.24, y: 0.03, open: [0.14, 0.14, 0.14, 0.14], liquid: 0.8, clear: -0.9 }),
  service: (i) => shot({ az: Q * i - 0.32, el: 0.6, dist: 12, x: 0.225, y: 0.14, open: [0, 1, 2, 3].map((k) => (k === i ? 0.97 : 0.1)), liquid: 0.55, orbit: 0.5, clear: -0.95, float: 0.6 }),
  work: shot({ az: Q * 4, el: 0.25, dist: 22, x: 0.18, y: -0.12, liquid: 0.4, orbit: 0.4, dim: 0.92 }),
  manifesto: shot({ az: Q * 4.4, el: 0.2, dist: 10, x: 0.2, y: 0, open: [0.12, 0.12, 0.12, 0.12] }),
  processIntro: shot({ az: Q * 4.5, el: 0.16, dist: 16, x: 0.2, y: -0.05, liquid: 0.4, orbit: 0.4, dim: 0.88 }),
  stage: (i) => shot({ az: Q * (4.6 + i * 0.35), el: [0.14, 0.24, 0.42, 0.66][i], dist: [9.6, 11.4, 14.6, 17.5][i], x: 0.2, y: [0, 0.01, 0.05, 0.06][i], open: Array(4).fill([0.02, 0.3, 0.6, 0.98][i]), liquid: 0.5, orbit: 0.4, float: 0.7, clear: 2 }),
  contact: shot({ az: Q * 6, el: 0.24, dist: 16, x: 0.2, y: 0.1, open: [0.98, 0.98, 0.98, 0.98], liquid: 0.4, orbit: 0.3, dim: 0.3, float: 0.5, clear: 0 }),
};
const narrow = {
  hero: shot({ ...wide.hero, dist: 15, x: 0.1, y: 0.235, clear: 0, hush: 1 }),
  studio: shot({ ...wide.studio, dist: 15, x: 0.1, y: 0.23, clear: 0, hush: 1 }),
  servicesIntro: shot({ ...wide.servicesIntro, dist: 13, x: 0.1, y: 0.2, clear: 0, dim: 0.85, hush: 1 }),
  service: (i) => shot({ ...wide.service(i), az: Q * i - 0.15, dist: 18.5, x: 0.1, y: 0.26, clear: 0, liquid: 0.4, hush: 1 }),
  work: shot({ ...wide.work, dist: 26, dim: 0.93 }),
  manifesto: shot({ ...wide.manifesto, dist: 12 }),
  processIntro: shot({ ...wide.processIntro, dist: 22, y: 0.1, dim: 0.92 }),
  stage: (i) => shot({ ...wide.stage(i), dist: [15, 16.5, 19, 22][i], y: 0.21, liquid: 0.4, clear: 0, hush: 1 }),
  contact: shot({ ...wide.contact, dist: 24, y: 0.36, dim: 0.88 }),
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
    const rest = innerWidth <= 960 ? 0.12 : 0; // on phones and tablets the text sits low in each row
    const services = [...document.querySelectorAll('.service')].map((el, i) => key(box(el).mid + rest * vh, 0.2, set.service(i)));
    const steps = [...document.querySelectorAll('.step')].map((el, i) => key(box(el).mid + rest * vh, 0.1, set.stage(i)));
    const work = box(find('work'));
    const contact = box(find('contact'));
    keys = [
      { from: 0, to: vh * 0.62, shot: set.hero },
      key(box(find('studio')).mid, 0.15, set.studio),
      key(box(document.querySelector('.services-head')).mid, 0.08, set.servicesIntro),
      ...services,
      { from: work.top + vh * 0.3, to: work.bottom - vh * 0.1, shot: set.work },
      key(box(manifesto).mid, 0.2, set.manifesto),
      key(box(find('process').querySelector('.process-head')).mid, 0.3, set.processIntro),
      ...steps,
      { from: contact.top + vh * 0.35, to: contact.bottom + vh * 9, shot: { ...set.contact } },
    ];
    if (back > 1) keys.forEach((k) => { k.shot = { ...k.shot, dist: k.shot.dist * back }; });
    if (innerWidth < 1280 && !small) keys.at(-1).shot.dim = 0.85;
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
