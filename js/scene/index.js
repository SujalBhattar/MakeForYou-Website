import * as THREE from '../../vendor/three-0.188.0/three.module.min.js';
import { config } from '../config.js';
import { finePointer, clamp, lerp, params } from '../env.js';
import { palettes } from './palette.js';
import { createBackdrop } from './backdrop.js';
import { createLiquid } from './liquid.js';
import { createPost } from './post.js';
import { createStory } from './story.js';
import { tiers, firstTier, createMonitor } from './quality.js';

// Hands the page back to the visitor between heavy steps, so scrolling and tapping stay responsive.
const breathe = () => new Promise((done) => setTimeout(done));

// Waits, without blocking, until the graphics chip has caught up. Asking it anything sooner would freeze the page.
async function settle(gl) {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  for (let i = 0; fence && i < 300 && !gl.isContextLost(); i++) {
    await new Promise((done) => setTimeout(done, 8));
    if (gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED) break;
  }
  gl.deleteSync(fence);
}

// A small photographic studio, used only for reflections: soft boxes above and beside a green room.
// Each theme's reflections are made once and kept, so switching themes is instant.
function createStudio(renderer) {
  const parts = [ // geometry, light theme [colour, power], dark theme [colour, power], position
    [new THREE.SphereGeometry(20, 24, 16), ['#a9b996', 1], ['#1d3021', 1], [0, 0, 0.01]],
    [new THREE.PlaneGeometry(9, 5), ['#fbfdf0', 6], ['#fbfdf0', 5], [-2, 9, 3]],
    [new THREE.PlaneGeometry(2.2, 9), ['#fbfdf0', 7], ['#fbfdf0', 6], [-9, 2, 4]],
    [new THREE.PlaneGeometry(1.2, 7), ['#e9f2d6', 4], ['#e9f2d6', 3], [9, 1, 3]],
    [new THREE.PlaneGeometry(7, 4), ['#d9e6c4', 2.4], ['#d9e6c4', 1.4], [2, 2, -10]],
    [new THREE.PlaneGeometry(12, 12), ['#4f6a4d', 1], ['#0a120c', 1], [0, -9, 0]],
    [new THREE.PlaneGeometry(1.6, 8), ['#3f573d', 1], ['#0a120c', 1], [6, 0, 7]],
  ];
  const room = new THREE.Scene();
  const meshes = parts.map(([geometry, , , position]) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
    return mesh;
  });
  const pmrem = new THREE.PMREMGenerator(renderer);
  let made = {};
  const clear = () => { Object.values(made).forEach((map) => map.dispose()); made = {}; };
  return {
    // A rehearsal: every draw becomes a background shader compile, so the real one never freezes the page.
    async prepare() {
      const render = renderer.render;
      const waiting = [];
      let rehearsal;
      renderer.render = (scene, camera) => { waiting.push(renderer.compileAsync(scene, camera)); };
      try { rehearsal = pmrem.fromScene(room, 0.03); } finally { renderer.render = render; }
      await Promise.all(waiting);
      rehearsal.dispose();
    },
    texture(name) {
      if (!made[name]) {
        meshes.forEach((mesh, i) => { const [hex, power] = parts[i][name === 'dark' ? 2 : 1]; mesh.material.color.set(hex).multiplyScalar(power); });
        made[name] = pmrem.fromScene(room, 0.03);
      }
      return made[name].texture;
    },
    clear,
    dispose() { clear(); pmrem.dispose(); meshes.forEach((mesh) => { mesh.geometry.dispose(); mesh.material.dispose(); }); },
  };
}

export async function startScene({ canvas, still, debug, setMode }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.info.autoReset = false;
  renderer.debug.checkShaderErrors = debug; // asking for errors makes the browser wait
  const gl = renderer.getContext();
  await settle(gl);
  const root = document.documentElement;
  const themeName = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');
  let tierIndex = firstTier(gl, params.get('tier'));
  let frames = still; // still frames instead of a loop
  let disposed = false;
  let ready = false; // visitors can scroll, point and switch themes while the scene is still loading
  let themed = '';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const key = new THREE.DirectionalLight(0xfffdf0, 2.2);
  key.position.set(-4, 6, 5);
  const fill = new THREE.DirectionalLight(0xdcebc8, 0.7);
  fill.position.set(5, 1, -3);
  scene.add(key, fill);

  const { create } = await import(config.centrepiece);
  await breathe();
  const centre = create({ tier: tiers[tierIndex], theme: themeName(), renderer });
  const backdrop = createBackdrop();
  const liquid = createLiquid(tiers[tierIndex]);
  const post = createPost();
  scene.add(...backdrop.objects, ...liquid.objects, centre.object);
  const story = createStory();
  await breathe();

  const studio = createStudio(renderer);
  const setTheme = () => {
    const name = themeName();
    const p = palettes[name];
    themed = name;
    scene.environment = studio.texture(name);
    key.intensity = name === 'dark' ? 1.1 : 2;
    fill.intensity = name === 'dark' ? 0.5 : 0.7;
    [backdrop, liquid].forEach((part) => part.setTheme(p, name));
    centre.setTheme(name);
    post.setTheme(p, name);
  };

  const resize = () => {
    const tier = tiers[tierIndex];
    const w = innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, tier.pixelRatio));
    renderer.setSize(w, h, false);
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    post.target.samples = tier.samples;
    post.setSize(size.x, size.y);
    camera.aspect = w / h;
    story.measure();
  };
  const applyTier = () => {
    const tier = tiers[tierIndex];
    renderer.transmissionResolutionScale = tier.transmissionScale || 1;
    centre.setTier(tier);
    liquid.setTier(tier);
    post.target.dispose();
    resize();
  };

  // ---- pointer ----
  const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, inside: false, lens: 0, speed: 0 };
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const touch = { point: new THREE.Vector3(0, 0, 99), power: 0 };
  const pointerWorld = new THREE.Vector3(0, 0, 99);
  const camDir = new THREE.Vector3(0, 0, 1);
  const plane = new THREE.Plane();
  const sphere = new THREE.Sphere(new THREE.Vector3(), centre.radius);
  const hit = new THREE.Vector3();
  const origin = new THREE.Vector3();
  let near = 0;
  let sinceRipple = 0;

  // ---- one frame ----
  let shot = null;
  let pose = null; // set from the console with ?debug to compose a still
  let time = 0, spin = 0, pace = 1, last = 0, raf = 0, lastInput = performance.now();
  const state = {
    time: 0, open: [0, 0, 0, 0], spin: 0, float: 1, bloom: 0, widest: 0, touch,
    aspect: 1, height: 1, shiftX: 0, shiftY: 0, presence: 1, liquid: 1, orbit: 1, clear: 0, hush: 0, dim: 0,
    pointerWorld, pointerPower: 0, camDir, pointer, lens: 0, floodTop: -9, floodBottom: -9, words: 0,
  };

  const draw = (dt) => {
    const scroll = window.scrollY;
    const goal = pose || (frames ? story.nearest(scroll).shot : story.at(scroll));
    const ease = shot && !frames ? 1 - Math.exp(-dt * 5) : 1;
    if (!shot) shot = { ...goal, open: [...goal.open] };
    for (const k in goal) if (k !== 'open') shot[k] = lerp(shot[k], goal[k], ease);
    for (let i = 0; i < 4; i++) shot.open[i] = lerp(shot.open[i], goal.open[i], ease);

    time += dt * pace;
    // Idle turning unwinds to a whole turn when a shot needs a particular petal in front.
    spin += dt * pace * 0.16 * shot.spin;
    if (goal.spin < 0.5) spin = lerp(spin, Math.round(spin / (Math.PI * 2)) * Math.PI * 2, frames ? 1 : 1 - Math.exp(-dt * 2.4));

    // camera
    const cosEl = Math.cos(shot.el);
    const sway = frames ? 0 : (pointer.x - 0.5) * 0.16 * (finePointer.matches ? 1 : 0);
    // Petal i points along +x turned by i quarter turns, so the camera's angle matches a petal at az = i.
    const az = shot.az + sway;
    camera.position.set(Math.cos(az) * cosEl * shot.dist, Math.sin(shot.el) * shot.dist - (pointer.y - 0.5) * (frames ? 0 : 0.25), Math.sin(az) * cosEl * shot.dist);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(1000 * camera.aspect, 1000, -shot.x * 1000 * camera.aspect, shot.y * 1000, 1000 * camera.aspect, 1000);
    camera.updateMatrixWorld();
    camDir.copy(camera.position).normalize();

    // pointer
    const active = pointer.inside && finePointer.matches && !frames;
    const follow = 1 - Math.exp(-dt * 11);
    const px = pointer.x, py = pointer.y;
    pointer.x = lerp(pointer.x, pointer.tx, follow);
    pointer.y = lerp(pointer.y, pointer.ty, follow);
    pointer.speed = lerp(pointer.speed, clamp(Math.hypot((pointer.x - px) * camera.aspect, pointer.y - py) / Math.max(dt, 0.004)), 0.12);
    pointer.lens = lerp(pointer.lens, active ? 1 : 0, 1 - Math.exp(-dt * 4));
    let pressing = 0, close = 0;
    if (active) {
      ndc.set(pointer.x * 2 - 1, pointer.y * 2 - 1);
      ray.setFromCamera(ndc, camera);
      plane.setFromNormalAndCoplanarPoint(camDir, origin);
      if (ray.ray.intersectPlane(plane, hit)) {
        pointerWorld.copy(hit);
        close = clamp(1.6 - hit.length() / 2.1);
        // Treat the seed as a stretched sphere when finding where it is touched.
        ray.ray.origin.y /= 1.15; ray.ray.direction.y /= 1.15; ray.ray.direction.normalize();
        const on = ray.ray.intersectSphere(sphere, hit);
        if (on) { hit.y *= 1.15; touch.point.copy(hit); pressing = 1; }
      }
      sinceRipple += dt;
      if (pointer.speed > 0.22 && sinceRipple > 0.42) { liquid.ripple(pointerWorld, time); sinceRipple = 0; }
    }
    touch.power = lerp(touch.power, pressing, 1 - Math.exp(-dt * 6));
    near = lerp(near, close, 1 - Math.exp(-dt * 3.2));

    const invite = near * 0.2 * shot.spin;
    const breath = Math.sin(time * 0.8) * 0.012 * shot.float;
    let sum = 0, widest = 0;
    for (let i = 0; i < 4; i++) {
      state.open[i] = clamp(shot.open[i] + invite + (shot.spin > 0.5 ? breath : 0));
      sum += state.open[i]; widest = Math.max(widest, state.open[i]);
    }
    const [floodTop, floodBottom] = frames ? [-9, -9] : story.flood(scroll);
    Object.assign(state, {
      time, spin, float: frames ? 0 : shot.float, bloom: sum / 4, widest,
      aspect: camera.aspect, height: innerHeight, shiftX: shot.x, shiftY: shot.y, presence: 1 - shot.dim * 0.6, liquid: shot.liquid, orbit: shot.orbit, clear: shot.clear, hush: shot.hush, dim: shot.dim,
      pointerPower: pointer.lens * (0.35 + pointer.speed), lens: pointer.lens, floodTop, floodBottom, words: pose ? 0 : story.words(scroll, post.words),
    });
    renderer.info.reset();
    centre.update(state);
    backdrop.update(state);
    liquid.update(state);
    renderer.setRenderTarget(post.target);
    renderer.render(scene, camera);
    post.render(renderer, state);
  };

  // ---- the loop, and every reason to stop it ----
  let panel = null;
  const monitor = createMonitor(() => {
    if (params.has('tier')) return;
    // Far too slow, or slow even at the lightest tier: still frames are kinder than a stutter.
    const hopeless = monitor.stats.ms > 90;
    if (!hopeless && tierIndex < tiers.length - 1) { tierIndex++; applyTier(); return; }
    if (hopeless || monitor.stats.ms > 1000 / 24) {
      stop('frames');
      frames = true; setMode('frames'); resize(); draw(0.016); }
  });
  const loop = (now) => {
    raf = 0;
    if (disposed) return;
    const ms = last ? now - last : 16;
    last = now;
    monitor.frame(ms, 1000 / (tierIndex >= 2 ? 40 : 50));
    const resting = (now - lastInput) / 1000 > config.idleAfter;
    pace = lerp(pace, resting ? 0 : 1, 0.03);
    if (frames) return;
    draw(Math.min(ms, 50) / 1000);
    if (panel) panel.textContent = `${monitor.stats.fps.toFixed(0)} fps   ${monitor.stats.ms.toFixed(1)} ms\ntier ${tiers[tierIndex].name}   ${renderer.getPixelRatio()}x\n${renderer.info.render.triangles} triangles, ${renderer.info.render.calls} draws\n${pace < 0.05 ? 'settling' : 'running'}`;
    if (resting && pace < 0.01) { stop('idle'); return; }
    wake();
  };
  const stop = (why) => {
    cancelAnimationFrame(raf);
    raf = 0; last = 0;
    root.dataset.loop = why;
    if (panel) panel.textContent = `${panel.textContent.split('\n').slice(0, 3).join('\n')}\npaused: ${why}`;
  };
  function wake() {
    if (raf || !ready || disposed || frames) return;
    if (document.hidden) { stop('hidden'); return; }
    if (story.covered(window.scrollY)) { stop('covered'); return; }
    root.dataset.loop = 'running';
    raf = requestAnimationFrame(loop);
  }
  const input = () => { lastInput = performance.now(); wake(); };

  // Still frames change only when the visitor reaches another part of the story.
  let shown = -1, swap = 0;
  const showFrame = () => {
    if (!ready) return;
    const { index } = story.nearest(window.scrollY);
    if (index === shown) return;
    shown = index;
    clearTimeout(swap);
    canvas.classList.add('is-changing');
    swap = setTimeout(() => { draw(0.016); canvas.classList.remove('is-changing'); }, 260);
  };

  const on = [];
  const listen = (target, type, fn, options) => { target.addEventListener(type, fn, options); on.push(() => target.removeEventListener(type, fn, options)); };
  listen(window, 'scroll', () => (frames ? showFrame() : input()), { passive: true });
  listen(window, 'pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pointer.tx = e.clientX / innerWidth; pointer.ty = 1 - e.clientY / (canvas.clientHeight || innerHeight);
    if (!pointer.inside) { pointer.x = pointer.tx; pointer.y = pointer.ty; pointer.inside = true; }
    input();
  }, { passive: true });
  listen(root, 'mouseleave', () => { pointer.inside = false; });
  listen(document, 'visibilitychange', () => { if (document.hidden) stop('hidden'); else input(); });
  listen(window, 'themechange', () => { if (!ready) return; setTheme(); if (frames) draw(0.016); else input(); });
  let resizeTimer = 0;
  let width = 0, height = 0, pageHeight = 0;
  const observer = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const h = canvas.clientHeight, page = document.documentElement.scrollHeight;
      if (innerWidth === width && h === height && page === pageHeight) return;
      const same = innerWidth === width && h === height;
      width = innerWidth; height = h; pageHeight = page;
      if (same) story.measure(); else resize();
      if (frames) draw(0.016); else input();
    }, 80);
  });
  listen(canvas, 'webglcontextlost', (e) => { e.preventDefault(); stop('lost'); setMode('static'); });
  listen(canvas, 'webglcontextrestored', () => { if (!ready) return; studio.clear(); setTheme(); setMode(frames ? 'frames' : 'live'); if (frames) draw(0.016); else input(); });
  listen(window, 'pagehide', (e) => { if (!e.persisted) dispose(); });

  function dispose() {
    if (disposed) return;
    disposed = true;
    stop('disposed');
    observer.disconnect();
    on.forEach((off) => off());
    [centre, backdrop, liquid, post, studio].forEach((part) => part?.dispose());
    renderer.dispose();
  }

  if (debug) { panel = document.createElement('pre'); panel.className = 'debug'; document.body.append(panel); window.mfyScene = { pose(next) { pose = next; }, state, monitor, renderer, camera, draw, dispose, get tier() { return tiers[tierIndex].name; } }; }

  // Shaders compile in the background while the still image is on screen.
  await studio.prepare();
  await settle(gl);
  setTheme();
  await settle(gl);
  applyTier();
  await breathe();
  renderer.setRenderTarget(post.target);
  const sceneReady = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  await Promise.all([sceneReady, post.prepare(renderer)]);
  if (disposed) return;
  await settle(gl);
  if (gl.isContextLost()) throw new Error('The graphics context was lost while loading.');
  if (themed !== themeName()) setTheme();
  ready = true;
  draw(0.016);
  observer.observe(document.body);
  observer.observe(canvas);
  setMode(frames ? 'frames' : 'live');
  if (!frames) wake();
}

