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
// The words may cross the whole page, so the seed moves with the layout: right of the words where there is room,
// in the middle behind the service cards and the steps, and in full bloom above the name at the end.
const Q = Math.PI / 2;
const all = (v) => [v, v, v, v];
const shot = (values) => ({ az: 0, el: 0.2, dist: 9, x: 0.25, y: 0, open: all(0.1), liquid: 0.6, orbit: 0.5, dim: 0, clear: -0.95, float: 1, hush: 0, warm: 0, ...values });

const wide = {
  hero: shot({ az: -1.2, el: 0.18, dist: 9.6, x: 0.28, open: [0.36, 0.24, 0.32, 0.2], liquid: 0.9, orbit: 0.9, clear: -0.92 }),
  studio: shot({ az: -0.9, el: 0.28, dist: 9.6, x: 0.29, open: [0.42, 0.3, 0.38, 0.26], warm: 0.15 }),
  servicesIntro: shot({ az: 0, el: 0.36, dist: 10.5, x: 0, y: -0.06, open: all(0.28), clear: 0, warm: 0.25 }),
  // `row` lists the services side by side in one row of cards; their petals open together and face the camera
  service: (row) => shot({ az: (Q * (row[0] + row.at(-1))) / 2, el: 0.62, dist: 10.5, x: 0, y: 0, open: [0, 1, 2, 3].map((k) => (row.includes(k) ? 0.95 : k < row[0] ? 0.6 : 0.2)), liquid: 0.45, orbit: 0.4, clear: 0, float: 0.6, warm: 0.3 + row[0] * 0.05 }),
  work: shot({ az: Q * 3.3, el: 0.3, dist: 18, x: 0.34, open: all(0.4), liquid: 0.3, orbit: 0.3, dim: 0.86, clear: 0, warm: 0.45 }),
  manifesto: shot({ az: Q * 3.55, el: 0.26, dist: 10, open: all(0.3), warm: 0.5 }),
  processIntro: shot({ az: Q * 3.75, el: 0.24, dist: 11, x: 0.24, y: -0.1, open: all(0.28), liquid: 0.45, warm: 0.55 }),
  stage: (i) => shot({ az: Q * (3.85 + i * 0.16), el: [0.26, 0.34, 0.44, 0.54][i], dist: [10.5, 10.8, 11.4, 12][i], x: 0, open: all([0.36, 0.52, 0.68, 0.8][i]), liquid: 0.45, clear: 0, float: 0.7, warm: 0.6 + i * 0.06 }),
  contact: shot({ az: Q * 4.6, el: 0.4, dist: 17, x: 0, y: 0.08, open: all(0.84), liquid: 0.3, orbit: 0.3, dim: 0.72, clear: 0, float: 0.5, warm: 0.85 }),
  finale: shot({ az: Q * 4.5 + 0.78, el: 0.72, dist: 16, x: 0, y: 0.17, open: all(1), liquid: 0.5, orbit: 0.6, clear: 0, float: 0.8, warm: 1 }),
};
// Phones and narrow tablets: the seed opens the page, then steps back to the upper right, faded, so words lead.
const aside = (s, values) => ({ ...s, x: 0.22, y: 0.17, dist: 17, dim: Math.max(s.dim, 0.74), clear: 0, liquid: 0.3, ...values });
const narrow = {
  hero: shot({ ...wide.hero, dist: 21, x: 0.03, y: 0.27, clear: 0, hush: 1 }),
  studio: aside(wide.studio),
  servicesIntro: aside(wide.servicesIntro),
  service: (row) => aside(wide.service(row), { dim: 0.66 }),
  work: aside(wide.work, { dim: 0.92 }),
  manifesto: aside(wide.manifesto),
  processIntro: aside(wide.processIntro),
  stage: (i) => aside(wide.stage(i), { dim: 0.68 }),
  contact: aside(wide.contact, { dim: 0.88 }),
  finale: wide.finale,
};

const blendShots = (a, b, t) => {
  const out = { open: a.open.map((v, i) => lerp(v, b.open[i], t)) };
  for (const key in a) if (key !== 'open') out[key] = lerp(a[key], b[key], t);
  return out;
};

export function createStory() {
  const find = (name) => document.querySelector(`[data-chapter="${name}"]`);
  const manifesto = find('manifesto');
  let keys = [];
  let flood = [0, 0];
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
    const rows = [];
    document.querySelectorAll('.service').forEach((el, i) => {
      const { mid } = box(el);
      if (rows.length && Math.abs(rows.at(-1).mid - mid) < 9) rows.at(-1).cards.push(i); else rows.push({ mid, cards: [i] });
    });
    const services = rows.map((row) => key(row.mid, 0.1, set.service(row.cards)));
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
    ];
    if (back > 1) keys.forEach((k) => { k.shot = { ...k.shot, dist: k.shot.dist * back }; });
    // The open seed fills the space above the name, its lowest petal tucked behind the letters: once when the
    // closing view fills the window, and again at the very end of the page, when the footer has pushed it up.
    const mark = box(document.querySelector('.footer-mark'));
    const close = (scroll) => {
      const top = Math.max(document.getElementById('header').offsetHeight, finale.top - scroll);
      const bottom = mark.top - scroll + (mark.bottom - mark.top) * 0.24;
      const room = Math.max(0.2 * vh, bottom - top);
      return { ...set.finale, y: 0.5 - (top + room / 2) / vh, dist: Math.max((8 * vh) / room, (12.5 * vh) / innerWidth) };
    };
    const full = finale.bottom - vh, end = document.documentElement.scrollHeight - vh;
    keys.push(key(full + vh / 2, 0.02, close(full)), { from: end + vh / 2, to: end + vh * 9, shot: close(end) });
    const m = box(manifesto);
    flood = [m.top, m.bottom];
    // Every line of text that sits directly on the scene. post.js lays a soft mist behind the ones on screen.
    words = [...document.querySelectorAll('main :is(.kicker,h1,h2,h3,p,.link,li):not(.manifesto *,.form *,.project-art *,.growing,.methods li,.service *,.step),.marquee,.methods a,.footer-top>*,.footer-end')]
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
  };
}
