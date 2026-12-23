// Four abstract page layouts, drawn once and used as the softly lit screens inside the petals.
const W = 512;
const H = 1024;
const rr = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); };
const lines = (c, x, y, widths, color, h = 9, gap = 20) => widths.forEach((w, i) => rr(c, x, y + i * gap, w, h, h / 2, color));
const ink = '#22331f', deep = '#4f6a4d', sage = '#789575', mist = '#c3d0b0', pale = '#dfe5c8', paper = '#f6f7e9';

const layouts = [
  // A website: navigation, a wide opening image, three columns
  (c, x, y, w) => {
    rr(c, x + 22, y + 24, 54, 14, 7, deep); [0, 1, 2].forEach((i) => rr(c, x + w - 128 + i * 38, y + 27, 26, 8, 4, mist));
    const g = c.createLinearGradient(x, y + 60, x + w, y + 270); g.addColorStop(0, sage); g.addColorStop(1, mist);
    rr(c, x + 22, y + 60, w - 44, 214, 18, g);
    c.fillStyle = paper; c.beginPath(); c.ellipse(x + w - 96, y + 168, 40, 62, 0.5, 0, 7); c.fill();
    lines(c, x + 44, y + 104, [132, 98], paper, 20, 32); rr(c, x + 44, y + 210, 78, 26, 13, ink);
    const cw = (w - 68) / 3;
    [0, 1, 2].forEach((i) => { const cx = x + 22 + i * (cw + 12); rr(c, cx, y + 296, cw, 96, 12, i === 1 ? sage : pale); lines(c, cx, y + 406, [cw * 0.9, cw * 0.6], mist, 8, 16); });
    lines(c, x + 22, y + 456, [w - 44, w - 90, w - 150], mist);
  },
  // A landing page: one idea, one button
  (c, x, y, w) => {
    const g = c.createLinearGradient(x, y, x, y + 540); g.addColorStop(0, '#5d7b59'); g.addColorStop(1, '#93ad8b');
    rr(c, x + 14, y + 14, w - 28, 500, 22, g);
    c.fillStyle = '#e9eed2'; c.beginPath(); c.arc(x + w / 2, y + 150, 74, 0, 7); c.fill();
    c.fillStyle = sage; c.beginPath(); c.moveTo(x + w / 2, y + 96); c.bezierCurveTo(x + w / 2 + 52, y + 140, x + w / 2 + 30, y + 196, x + w / 2, y + 206); c.bezierCurveTo(x + w / 2 - 30, y + 196, x + w / 2 - 52, y + 140, x + w / 2, y + 96); c.fill();
    [[210, 24], [160, 24]].forEach(([lw, h], i) => rr(c, x + (w - lw) / 2, y + 262 + i * 38, lw, h, 12, paper));
    [190, 140].forEach((lw, i) => rr(c, x + (w - lw) / 2, y + 354 + i * 18, lw, 8, 4, '#cbd9b9'));
    rr(c, x + (w - 136) / 2, y + 416, 136, 44, 22, ink);
  },
  // A web app: sidebar, chart, tiles
  (c, x, y, w) => {
    rr(c, x + 14, y + 14, 66, 500, 16, '#3f573d');
    [0, 1, 2, 3, 4].forEach((i) => rr(c, x + 32, y + 40 + i * 44, 30, 22, 8, i === 1 ? '#e9eed2' : '#6f8c6b'));
    const cx = x + 98, cw = w - 116;
    lines(c, cx, y + 28, [110], deep, 16);
    rr(c, cx, y + 64, cw, 190, 16, pale);
    c.strokeStyle = deep; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx + 20, y + 214); c.bezierCurveTo(cx + 70, y + 110, cx + 110, y + 220, cx + 150, y + 150); c.bezierCurveTo(cx + 175, y + 108, cx + cw - 40, y + 130, cx + cw - 20, y + 92); c.stroke();
    [0, 1, 2, 3].forEach((i) => rr(c, cx + (i % 2) * (cw / 2 + 5), y + 272 + (i >> 1) * 104, cw / 2 - 5, 92, 14, [sage, pale, mist, '#a8bd9c'][i]));
    lines(c, cx, y + 484, [cw, cw * 0.7], mist, 9, 18);
  },
  // A redesign: the crowded old page giving way to the clear new one
  (c, x, y, w) => {
    c.save(); c.beginPath(); c.roundRect(x + 14, y + 14, w - 28, 500, 18); c.clip();
    c.fillStyle = '#c9d2b8'; c.fillRect(x, y, w, 540);
    for (let r = 0; r < 14; r++) for (let k = 0; k < 4; k++) rr(c, x + 24 + k * 78, y + 28 + r * 36, 64 - ((r * 7 + k * 13) % 26), k === r % 4 ? 24 : 9, 3, '#a3b096');
    c.beginPath(); c.moveTo(x + w * 0.62, y); c.bezierCurveTo(x + w * 0.2, y + 170, x + w * 0.62, y + 330, x + w * 0.24, y + 540); c.lineTo(x + w, y + 540); c.lineTo(x + w, y); c.fillStyle = paper; c.fill();
    c.restore();
    rr(c, x + w - 168, y + 120, 134, 24, 12, deep); rr(c, x + w - 150, y + 156, 116, 24, 12, deep);
    lines(c, x + w - 150, y + 206, [116, 92], mist); rr(c, x + w - 158, y + 262, 96, 36, 18, ink); rr(c, x + w - 170, y + 338, 136, 136, 18, sage);
  },
];

export function drawPage(index) {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  // the petal itself: soft light with leaf veins
  const base = c.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, '#eff3d8'); base.addColorStop(0.45, '#cfdcbd'); base.addColorStop(1, '#a3bb97');
  c.fillStyle = base; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(247,250,230,.55)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke();
  c.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) for (const side of [-1, 1]) {
    const y = i * 66 - 20;
    c.beginPath(); c.moveTo(W / 2, y); c.quadraticCurveTo(W / 2 + side * 130, y + 40, W / 2 + side * 260, y + 150); c.stroke();
  }
  // the screen
  const w = 362, x = (W - w) / 2, y = 268;
  c.save(); c.shadowColor = 'rgba(40,62,38,.45)'; c.shadowBlur = 34; c.shadowOffsetY = 12; rr(c, x, y, w, 532, 30, paper); c.restore();
  layouts[index](c, x, y, w);
  return canvas;
}
