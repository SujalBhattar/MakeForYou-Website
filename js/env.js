const query = (text) => window.matchMedia(text);
export const reducedMotion = query('(prefers-reduced-motion: reduce)');
export const finePointer = query('(hover: hover) and (pointer: fine)');
export const params = new URLSearchParams(location.search);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
