// Quality tiers, best first. The scene starts at a sensible tier and steps down if frames stay slow.
export const tiers = [
  { name: 'high', pixelRatio: 1.75, transmission: true, transmissionScale: 0.75, grid: 'high', ribbons: 7, segments: 360, samples: 4 },
  { name: 'medium', pixelRatio: 1.25, transmission: true, transmissionScale: 0.5, grid: 'medium', ribbons: 5, segments: 240, samples: 4 },
  { name: 'low', pixelRatio: 1.25, transmission: false, grid: 'low', ribbons: 4, segments: 150, samples: 4 },
  { name: 'lowest', pixelRatio: 0.8, transmission: false, grid: 'low', ribbons: 3, segments: 90, samples: 0 },
];

export function firstTier(gl, forced) {
  const named = tiers.findIndex((t) => t.name === forced);
  if (named >= 0) return named;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  const phone = window.matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
  if (phone || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4) return 2;
  return /intel.*(hd|uhd) graphics|mali|adreno/i.test(gpu) ? 1 : 0;
}

// Watches real frame times. Calls onSlow when the average stays above the limit.
export function createMonitor(onSlow) {
  let sum = 0, count = 0, strikes = 0, skip = 8;
  const stats = { ms: 0, fps: 0 };
  return {
    stats,
    reset() { sum = count = strikes = 0; skip = 8; },
    frame(ms, limit) {
      if (ms > 1000) return; // the tab was away
      if (skip) { skip--; return; }
      sum += ms;
      count++;
      // Judge every 40 frames, or every 0.7 seconds on a device too slow to reach that.
      if (count < 40 && (sum < 700 || count < 4)) return;
      stats.ms = sum / count;
      stats.fps = 1000 / stats.ms;
      sum = count = 0;
      strikes = stats.ms > limit ? strikes + 1 : 0;
      if (strikes >= 2) { strikes = 0; skip = 8; onSlow(stats.ms); }
    },
  };
}
