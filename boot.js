import { reducedMotion, params } from '../env.js';

// Small gatekeeper in the first download. Three.js and the scene arrive later, and only if they can run.
// Everyone else gets the designed still images, and never downloads the 3D code.
function canRun3D() {
  if (params.has('nowebgl')) return false;
  if (!params.has('tier')) {
    const { connection, deviceMemory = 8 } = navigator;
    if (connection?.saveData || /2g/.test(connection?.effectiveType || '') || deviceMemory <= 1) return false;
  }
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    // No graphics chip: the processor would have to draw every pixel.
    return params.has('tier') || !/swiftshader|llvmpipe|software|basic render/i.test(gpu);
  } catch { return false; }
}

export function bootScene() {
  const root = document.documentElement;
  const setMode = (mode) => { root.dataset.scene = mode; };
  if (!canRun3D()) { setMode('static'); return; }

  const load = async () => {
    try {
      const { startScene } = await import('./index.js');
      await startScene({ canvas: document.getElementById('scene'), still: reducedMotion.matches, debug: params.has('debug'), setMode });
    } catch (error) {
      console.warn('The 3D scene could not start, so the still images are shown instead.', error);
      setMode('static');
    }
  };
  // Headline, button and fonts first; the scene waits for a quiet moment after that.
  const whenQuiet = () => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 200));
  if (document.readyState === 'complete') whenQuiet();
  else addEventListener('load', whenQuiet, { once: true });
}
