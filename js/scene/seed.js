import * as THREE from '../../vendor/three-0.188.0/three.module.min.js';
import { palettes } from './palette.js';
import { drawPage } from './pages.js';

// The Seed: a glass bud whose shell is four petals, one per service. Each inner surface is a small lit screen.
// Implements the centrepiece interface described in js/config.js.
const R = 1.12;
const HEIGHT = 1.5;
const OVERLAP = 1.07;
const THICKNESS = 0.075;
const QUARTER = Math.PI / 4;
const grids = { high: [30, 46], medium: [24, 36], low: [16, 26] };

const mix = (a, b, t) => a + (b - a) * t;
const profile = (t) => {
  const s = Math.PI * (1 - t);
  return [R * Math.sin(s) * Math.sin(s / 2) ** 1.05, HEIGHT * Math.cos(s)];
};

function petalGeometry(nu, nv, inner, arc) {
  const count = (nu + 1) * (nv + 1);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const uv = new Float32Array(count * 2);
  const index = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const k = j * (nu + 1) + i;
    const u = (i / nu) * 2 - 1;
    uv[k * 2] = 0.5 - (u * profile(j / nv)[0]) / R * 0.5;
    uv[k * 2 + 1] = 1 - arc[j];
    if (i < nu && j < nv) {
      const a = k, b = k + 1, c = k + nu + 1, d = c + 1;
      if (inner) index.push(a, b, c, b, d, c); else index.push(a, c, b, b, c, d);
    }
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 5);
  return geometry;
}

// Rebuild one petal for an amount of opening (0 closed, 1 fully open) and an optional dent.
function shapePetal(petal, open, dent) {
  const { nu, nv, angle, outer, inner, rows } = petal;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  let r = 0, y = -HEIGHT;
  const targets = [[outer, 1], [inner, -1]];
  for (let j = 0; j <= nv; j++) {
    const v = j / nv;
    const row = rows[j];
    // The tip lets go first, then the whole petal follows.
    const o = Math.min(1, Math.max(0, open * (1.25 - 0.25 * (1 - v))));
    const eased = o * o * (3 - 2 * o);
    const lean = mix(row.lean, 1.02 + 1.12 * v, eased);
    if (j) { r += Math.sin(lean) * row.step; y += Math.cos(lean) * row.step; }
    const nr = Math.cos(lean), ny = -Math.sin(lean); // outward normal in the (radius, height) plane
    const curve = mix(Math.max(row.r, 0.02), 1.9, eased);
    const half = OVERLAP * row.r * QUARTER;
    const dr = mix(1, nr, eased), dy = mix(0, ny, eased);
    const dl = Math.hypot(dr, dy) || 1;
    for (let i = 0; i <= nu; i++) {
      const u = (i / nu) * 2 - 1;
      const phi = (u * half) / curve;
      const side = Math.sin(phi) * curve;
      const sag = (1 - Math.cos(phi)) * curve;
      const pr = r - (dr / dl) * sag, py = y - (dy / dl) * sag;
      const bulge = THICKNESS * Math.sqrt(Math.max(0, 1 - u * u)) * Math.min(1, row.r * 2.4);
      const k = (j * (nu + 1) + i) * 3;
      for (const [geometry, face] of targets) {
        const a = geometry.attributes.position.array;
        const off = bulge * face * 0.5;
        const rr = pr + nr * off, yy = py + ny * off;
        let px = rr * cos - side * sin, pz = rr * sin + side * cos, yv = yy;
        if (dent.power > 0.002) {
          const dx = px - dent.x, dyy = yv - dent.y, dz = pz - dent.z;
          const d2 = dx * dx + dyy * dyy + dz * dz;
          const fall = Math.exp(-d2 * 5.5) - 0.34 * Math.exp(-d2 * 1.9);
          const s = -dent.power * fall;
          px += dent.nx * s; yv += dent.ny * s; pz += dent.nz * s;
        }
        a[k] = px; a[k + 1] = yv; a[k + 2] = pz;
      }
    }
  }
  for (const [geometry, face] of targets) gridNormals(geometry, nu, nv, -face);
}

function gridNormals(geometry, nu, nv, flip) {
  const p = geometry.attributes.position.array, n = geometry.attributes.normal.array, w = nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const jj = Math.min(nv - 1, Math.max(1, j)); // the ends pinch to a point, so borrow the next row
    const a = (jj * w + Math.max(0, i - 1)) * 3, b = (jj * w + Math.min(nu, i + 1)) * 3;
    const c = ((jj - 1) * w + i) * 3, d = ((jj + 1) * w + i) * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[d] - p[c], vy = p[d + 1] - p[c + 1], vz = p[d + 2] - p[c + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    const l = (Math.hypot(x, y, z) || 1) * flip;
    const k = (j * w + i) * 3;
    n[k] = x / l; n[k + 1] = y / l; n[k + 2] = z / l;
  }
  geometry.attributes.position.needsUpdate = true;
  geometry.attributes.normal.needsUpdate = true;
}

export function create({ tier, theme }) {
  const object = new THREE.Group();
  const petals = [];
  const textures = [0, 1, 2, 3].map((i) => {
    const t = new THREE.CanvasTexture(drawPage(i));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  });
  const glass = new THREE.MeshPhysicalMaterial({ roughness: 0.09, metalness: 0, ior: 1.36, clearcoat: 1, clearcoatRoughness: 0.04, thickness: 0.55, attenuationDistance: 1.5, specularIntensity: 1 });
  const screens = textures.map((map) => new THREE.MeshPhysicalMaterial({ map, emissiveMap: map, emissive: 0xffffff, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25 }));
  // Closed, a screen is only a soft glow; its page comes into focus as the petal opens.
  screens.forEach((m) => {
    m.userData.focus = { value: 0 };
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uFocus = m.userData.focus;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uFocus;')
        .replace('#include <map_fragment>', /* glsl */`
          vec3 page=texture2D(map,vMapUv).rgb;
          vec3 haze=mix(vec3(.15,.27,.15),vec3(.5,.64,.44),smoothstep(.05,.95,vMapUv.y));
          page=mix(mix(haze,texture2D(map,vMapUv,5.).rgb,.35),page,uFocus);
          diffuseColor.rgb*=page;`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=page;');
    };
  });
  const kernelMaterial = new THREE.MeshPhysicalMaterial({ roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12 });

  // Without real refraction, the glass gets its body from its edges instead.
  const frostShader = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', /* glsl */`
      float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),1.6);
      diffuseColor.a=mix(.3,.92,rim);
      diffuseColor.a=clamp(diffuseColor.a+dot(outgoingLight,vec3(.12)),0.,1.);
      #include <opaque_fragment>`);
  };

  let kernel;
  let last = null;

  const build = (name) => {
    for (const p of petals) { object.remove(p.outerMesh, p.innerMesh); p.outer.dispose(); p.inner.dispose(); }
    petals.length = 0;
    const [nu, nv] = grids[name];
    const rows = [];
    let total = 0;
    for (let j = 0; j <= nv; j++) {
      const [r, y] = profile(j / nv);
      const [r0, y0] = j ? profile((j - 1) / nv) : [r, y];
      const step = Math.hypot(r - r0, y - y0);
      total += step;
      rows.push({ r, step, lean: j ? Math.atan2(r - r0, y - y0) : Math.PI / 2, at: total });
    }
    const arc = rows.map((row) => row.at / total);
    for (let i = 0; i < 4; i++) {
      const outer = petalGeometry(nu, nv, false, arc), inner = petalGeometry(nu, nv, true, arc);
      const outerMesh = new THREE.Mesh(outer, glass), innerMesh = new THREE.Mesh(inner, screens[i]);
      object.add(innerMesh, outerMesh);
      petals.push({ nu, nv, rows, angle: (i * Math.PI) / 2, outer, inner, outerMesh, innerMesh });
    }
    if (kernel) { object.remove(kernel); kernel.geometry.dispose(); }
    const points = Array.from({ length: 33 }, (_, i) => { const [r, y] = profile(i / 32); return new THREE.Vector2(Math.max(r * 0.4, 0.0001), y * 0.46); });
    kernel = new THREE.Mesh(new THREE.LatheGeometry(points, name === 'low' ? 24 : 48), kernelMaterial);
    kernel.position.y = -0.35;
    object.add(kernel);
    last = null;
  };

  let refracts = true;
  let themeNow = theme;
  const setTheme = (name) => {
    themeNow = name;
    const p = palettes[name];
    glass.color.set(refracts ? p.glass : p.frost); glass.attenuationColor.set(p.attenuation);
    glass.envMapIntensity = p.env * (refracts ? 1.25 : 0.8);
    kernelMaterial.color.set(refracts ? p.kernel : p.frostKernel); kernelMaterial.emissive.copy(kernelMaterial.color); kernelMaterial.userData = { power: p.kernelPower, color: kernelMaterial.color.clone() };
    kernelMaterial.envMapIntensity = p.env;
    screens.forEach((m) => { m.userData.power = p.screenPower; m.envMapIntensity = p.env * 0.45; m.color.setScalar(name === 'dark' ? 0.34 : 0.62); });
    last = null;
  };
  const setTier = (next) => {
    const real = next.transmission;
    refracts = real;
    glass.transmission = real ? 1 : 0;
    glass.transparent = !real;
    glass.depthWrite = real;
    glass.onBeforeCompile = real ? () => {} : frostShader;
    glass.customProgramCacheKey = () => (real ? 'glass' : 'frost');
    glass.needsUpdate = true;
    build(next.grid);
    setTheme(themeNow);
  };
  setTier(tier);

  const dent = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 1, power: 0 };
  const local = new THREE.Vector3();

  return {
    object,
    radius: 1.3,
    /* state: { time, open: [4], touch: {point: Vector3 in world space, power}, spin, float } */
    update(state) {
      object.rotation.y = state.spin;
      object.rotation.z = -0.1 * (1 - state.bloom) + Math.sin(state.time * 0.4) * 0.025 * state.float;
      object.position.y = Math.sin(state.time * 0.55) * 0.07 * state.float;
      object.scale.setScalar(1 + Math.sin(state.time * 0.8) * 0.012 * state.float);
      object.updateMatrixWorld();

      dent.power = state.touch.power * 0.3;
      if (dent.power > 0.002) {
        local.copy(state.touch.point); object.worldToLocal(local);
        dent.x = local.x; dent.y = local.y; dent.z = local.z;
        local.set(local.x, local.y * 0.6, local.z).normalize();
        dent.nx = local.x; dent.ny = local.y; dent.nz = local.z;
      }
      const key = `${state.open.map((v) => v.toFixed(4))}|${dent.power > 0.002 ? [dent.x, dent.y, dent.z, dent.power].map((v) => v.toFixed(3)) : 0}`;
      if (key !== last) { petals.forEach((p, i) => shapePetal(p, state.open[i], dent)); last = key; }
      // Glass dims the kernel, so an uncovered kernel needs less light of its own.
    kernelMaterial.emissiveIntensity = kernelMaterial.userData.power * (1 - 0.45 * Math.min(1, state.widest));
    kernelMaterial.color.copy(kernelMaterial.userData.color).multiplyScalar(1 - 0.18 * Math.min(1, state.widest));
    screens.forEach((m, i) => { m.emissiveIntensity = m.userData.power * (0.75 + 0.5 * state.open[i]); const f = Math.min(1, state.open[i] * 1.5); m.userData.focus.value = 0.12 + 0.88 * f * f; });
    },
    setTheme,
    setTier,
    dispose() {
      petals.forEach((p) => { p.outer.dispose(); p.inner.dispose(); });
      kernel.geometry.dispose();
      [glass, kernelMaterial, ...screens, ...textures].forEach((x) => x.dispose());
    },
  };
}
