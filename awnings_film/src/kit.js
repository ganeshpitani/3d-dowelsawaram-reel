// Shared world kit: palette, materials, procedural textures, characters, awnings, water, type.
// Units: metres. +Y up. Time: seconds on the single edit clock.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

export const FONT_URL = '/node_modules/three/examples/fonts/helvetiker_bold.typeface.json';
let FONT = null;
export async function initKit() {
  FONT = new FontLoader().parse(await (await fetch(FONT_URL)).json());
}

// ---------- maths ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const ease = k => { k = clamp(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
export const easeOut = k => 1 - Math.pow(1 - clamp(k), 3);
export const easeIn = k => Math.pow(clamp(k), 3);
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
// spring-ish overshoot for impacts
export const pop = (k) => { k = clamp(k); return 1 - Math.cos(k * Math.PI * 2.5) * Math.exp(-k * 5); };

// ---------- palette (from recipe 159: warm orange street, teal water, canvas cream) ----------
export const P = {
  canvasCream: 0xf1e6cc, canvasTeal: 0x2f7f8c, canvasRed: 0xd9583b, terracotta: 0xb4603a, wood: 0x7a5236,
  woodDark: 0x4e3424, stone: 0x9b9283, stoneDark: 0x6d665c, cobble: 0x7d7468, earthDry: 0xb98a5a,
  earthCrack: 0x5a3d26, sand: 0xd8b98a, water: 0x2a7f90, leaf: 0x4f8a3a, paddy: 0x7dbb3c, paddyDark: 0x4d8f2e,
  skin: 0x8a5a3c, skinLight: 0xe6b99a, white: 0xf3efe6, saffron: 0xe08a2c, brass: 0xc9973a, gold: 0xe2b23e,
  coatRed: 0xa8322b, coatDark: 0x2b2f3a, khaki: 0xb59b6a, hair: 0x1d1714, grey: 0x8a8a86,
};

// ---------- materials ----------
const matCache = new Map();
export function M(color, rough = 0.78, metal = 0, opts = {}) {
  const key = JSON.stringify([color, rough, metal, opts.emissive || 0, opts.ei || 0, opts.map ? opts.map.uuid : 0, opts.side || 0, opts.flat || 0]);
  if (matCache.has(key) && !opts.unique) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, flatShading: !!opts.flat });
  if (opts.map) m.map = opts.map;
  if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.ei || 1; }
  if (opts.side) m.side = opts.side;
  if (!opts.unique) matCache.set(key, m);
  return m;
}

// ---------- procedural textures ----------
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, rep = [1, 1], srgb = true) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t;
}
const texCache = {};
export function stripeTex(c1, c2, n = 8) {
  const key = `st${c1}${c2}${n}`; if (texCache[key]) return texCache[key];
  const [c, g] = cnv(512, 64);
  for (let i = 0; i < n; i++) { g.fillStyle = '#' + new THREE.Color(i % 2 ? c2 : c1).getHexString(); g.fillRect(i * 512 / n, 0, 512 / n + 1, 64); }
  // weave
  g.globalAlpha = 0.07; for (let y = 0; y < 64; y += 2) { g.fillStyle = y % 4 ? '#000' : '#fff'; g.fillRect(0, y, 512, 1); }
  return texCache[key] = tex(c);
}
export function crackTex(base = '#b98a5a', crack = '#4a3020', seed = 3, pts = 46) {
  const key = `cr${base}${seed}`; if (texCache[key]) return texCache[key];
  const S = 512, [c, g] = cnv(S, S); const r = rng(seed);
  const P0 = []; for (let i = 0; i < pts; i++) P0.push([r() * S, r() * S]);
  const img = g.createImageData(S, S); const bc = new THREE.Color(base), cc = new THREE.Color(crack);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let d1 = 1e9, d2 = 1e9, id = 0;
    for (let i = 0; i < pts; i++) {
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const dx = x - P0[i][0] - ox * S, dy = y - P0[i][1] - oy * S, d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; id = i; } else if (d < d2) d2 = d;
      }
    }
    const e = Math.sqrt(d2) - Math.sqrt(d1); const k = e < 2.2 ? 1 : e < 4 ? 0.4 : 0;
    const shade = 0.86 + 0.14 * ((id * 0.618) % 1) - 0.12 * Math.max(0, 1 - e / 22);
    const i4 = (y * S + x) * 4;
    img.data[i4] = 255 * lerp(bc.r * shade, cc.r, k); img.data[i4 + 1] = 255 * lerp(bc.g * shade, cc.g, k); img.data[i4 + 2] = 255 * lerp(bc.b * shade, cc.b, k); img.data[i4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return texCache[key] = tex(c);
}
export function tileTex(base = '#7d7468', line = '#4f4740', nx = 8, ny = 8, seed = 1) {
  const key = `ti${base}${nx}${ny}${seed}`; if (texCache[key]) return texCache[key];
  const S = 512, [c, g] = cnv(S, S), r = rng(seed); const b = new THREE.Color(base);
  g.fillStyle = line; g.fillRect(0, 0, S, S);
  const w = S / nx, h = S / ny;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = 0.85 + r() * 0.25, off = (j % 2) * w * 0.5;
    g.fillStyle = `rgb(${255 * b.r * k | 0},${255 * b.g * k | 0},${255 * b.b * k | 0})`;
    const x = i * w + off;
    g.beginPath(); g.roundRect(x + 3, j * h + 3, w - 6, h - 6, 8); g.fill();
    g.beginPath(); g.roundRect(x + 3 - S, j * h + 3, w - 6, h - 6, 8); g.fill();
  }
  return texCache[key] = tex(c);
}
export function noiseNormalTex(seed = 7) {
  const key = `nn${seed}`; if (texCache[key]) return texCache[key];
  const S = 256, [c, g] = cnv(S, S), r = rng(seed);
  // sum of periodic waves -> height, then normals
  const waves = []; for (let i = 0; i < 18; i++) waves.push([1 + (r() * 6 | 0), (r() * 6 | 0) - 3, r() * 6.28, 0.5 + r()]);
  const hgt = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let v = 0; for (const [a, b, p, amp] of waves) v += Math.sin((a * x + b * y) / S * 6.2832 + p) * amp / (a + Math.abs(b));
    hgt[y * S + x] = v;
  }
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = hgt[y * S + (x + 1) % S] - hgt[y * S + (x + S - 1) % S];
    const dy = hgt[((y + 1) % S) * S + x] - hgt[((y + S - 1) % S) * S + x];
    const n = V(-dx * 6, -dy * 6, 1).normalize(); const i4 = (y * S + x) * 4;
    img.data[i4] = (n.x * .5 + .5) * 255; img.data[i4 + 1] = (n.y * .5 + .5) * 255; img.data[i4 + 2] = (n.z * .5 + .5) * 255; img.data[i4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return texCache[key] = tex(c, [1, 1], false);
}
export function layerTex(cols, seed = 5) {
  const [c, g] = cnv(64, 512), r = rng(seed); let y = 0;
  while (y < 512) { const h = 18 + r() * 60; g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(0, y, 64, h + 1); y += h; }
  g.globalAlpha = 0.25; for (let i = 0; i < 900; i++) { g.fillStyle = r() < .5 ? '#000' : '#fff'; g.fillRect(r() * 64, r() * 512, 1.5, 1.5); }
  return tex(c);
}
export function speckTex(base, spread = 0.18, seed = 9, rep = [4, 4]) {
  const [c, g] = cnv(256, 256), r = rng(seed); const b = new THREE.Color(base);
  g.fillStyle = '#' + b.getHexString(); g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const k = 1 + (r() - .5) * spread * 2; g.fillStyle = `rgba(${255 * b.r * k | 0},${255 * b.g * k | 0},${255 * b.b * k | 0},0.7)`; g.fillRect(r() * 256, r() * 256, 2 + r() * 3, 2 + r() * 3); }
  return tex(c, rep);
}

// ---------- sky and light ----------
export function sky(scene, top = 0x6aa6d8, hor = 0xf3d9b0, bot = 0xc9a77a, sunDir = V(0.4, 0.5, -0.6), sunCol = 0xfff1d0, radius = 400) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, hor: { value: new THREE.Color(hor) }, bot: { value: new THREE.Color(bot) }, sd: { value: sunDir.clone().normalize() }, sc: { value: new THREE.Color(sunCol) } },
    vertexShader: `varying vec3 vd; void main(){ vd=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `varying vec3 vd; uniform vec3 top,hor,bot,sd,sc;
      void main(){ float y=vd.y; vec3 c = y>0. ? mix(hor,top,pow(y,0.6)) : mix(hor,bot,pow(-y,0.4));
        float s=max(dot(normalize(vd),sd),0.); c += sc*(pow(s,600.)*4.+pow(s,12.)*0.25);
        gl_FragColor=vec4(c,1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), m); s.renderOrder = -1; s.frustumCulled = false;
  scene.add(s); scene.background = null; return s;
}
export function envFromScene(renderer, build) {
  const s = new THREE.Scene(); build(s);
  const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(s, 0).texture; pm.dispose(); return t;
}
export function lights(scene, o = {}) {
  const hemi = new THREE.HemisphereLight(o.sky ?? 0xcfe3ff, o.ground ?? 0x7a5a3a, o.hemi ?? 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(o.sunCol ?? 0xffe2b8, o.sun ?? 3.2);
  const sp = o.sunPos ?? V(8, 14, 6); sun.position.copy(sp);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  const r = o.shadowR ?? 14; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 80 });
  sun.shadow.radius = 3;
  const tgt = o.target ?? V(0, 0, 0); sun.target.position.copy(tgt); scene.add(sun.target);
  sun.position.add(tgt);
  scene.add(sun);
  return { hemi, sun };
}

// ---------- camera ----------
// keys: [{t, p:[x,y,z], l:[x,y,z], fov}], eased between successive keys
export function camPath(cam, keys, t, shake = 0) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const k = b.t === a.t ? 1 : (b.lin ? clamp((t - a.t) / (b.t - a.t)) : ease((t - a.t) / (b.t - a.t)));
  const p = V(...a.p).lerp(V(...b.p), k), l = V(...a.l).lerp(V(...b.l), k);
  if (shake) { p.x += Math.sin(t * 37.1) * shake; p.y += Math.sin(t * 29.3 + 1) * shake; }
  // gentle handheld drift
  p.x += Math.sin(t * 0.7) * 0.02; p.y += Math.sin(t * 0.9 + 2) * 0.015;
  cam.position.copy(p); cam.lookAt(l);
  const fa = a.fov ?? 35, fb = b.fov ?? fa; cam.fov = lerp(fa, fb, k); cam.updateProjectionMatrix();
}
export function camera(fov = 35) { return new THREE.PerspectiveCamera(fov, 9 / 16, 0.05, 900); }

// ---------- primitives ----------
export function mesh(geo, mat, cast = true, recv = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
export function box(w, h, d, mat, r = 0) {
  let g; if (r > 0) { g = roundedBox(w, h, d, r); } else g = new THREE.BoxGeometry(w, h, d);
  return mesh(g, mat);
}
export function roundedBox(w, h, d, r, seg = 3) {
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2); const p = g.attributes.position; const v = new THREE.Vector3();
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = V(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz));
    const n = v.clone().sub(c); if (n.lengthSq() > 0) n.normalize().multiplyScalar(r); v.copy(c.add(n));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
export function cyl(rt, rb, h, mat, seg = 20) { return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); }
export function sph(r, mat, seg = 20) { return mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.6 | 0)), mat); }
export function caps(r, len, mat) { return mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat); }
export function lathe(pts, mat, seg = 32) { return mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat); }

export function text3d(str, size = 1, color = P.white, o = {}) {
  const g = new TextGeometry(str, { font: FONT, size, depth: o.depth ?? size * 0.28, curveSegments: 6, bevelEnabled: true, bevelThickness: size * 0.04, bevelSize: size * 0.03, bevelSegments: 3 });
  g.computeBoundingBox(); const bb = g.boundingBox; g.translate(-(bb.max.x + bb.min.x) / 2, -(bb.max.y + bb.min.y) / 2, -(bb.max.z + bb.min.z) / 2);
  const m = mesh(g, M(color, o.rough ?? 0.4, o.metal ?? 0.1, { emissive: o.emissive, ei: o.ei, unique: true }));
  return m;
}

// ---------- people ----------
// Rounded toy-figure performers built from solids. Joints are pivots for posing.
export function person(o = {}) {
  const skin = M(o.skin ?? P.skin, 0.62), shirt = M(o.shirt ?? P.white, 0.85), pants = M(o.pants ?? P.white, 0.85);
  const s = o.scale ?? 1;
  const root = new THREE.Group(); const j = {};
  const hips = new THREE.Group(); hips.position.y = 0.92; root.add(hips); j.hips = hips;
  const torso = new THREE.Group(); hips.add(torso); j.torso = torso;
  const body = caps(0.2, 0.36, shirt); body.position.y = 0.3; body.scale.set(1.12, 1, 0.78); torso.add(body);
  const belly = sph(0.21, shirt); belly.position.set(0, 0.12, 0.01); belly.scale.set(1.1, 0.8, 0.85); torso.add(belly);
  if (o.coat) { const tail = cyl(0.23, 0.29, 0.42, shirt, 18); tail.position.y = -0.05; tail.scale.z = 0.8; torso.add(tail); }
  const neck = cyl(0.06, 0.07, 0.12, skin); neck.position.y = 0.6; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.68; torso.add(head); j.head = head;
  const skull = sph(0.155, skin, 24); skull.position.y = 0.12; skull.scale.set(0.95, 1.08, 1); head.add(skull);
  const nose = sph(0.035, skin, 10); nose.position.set(0, 0.1, 0.15); nose.scale.set(0.8, 1, 1.1); head.add(nose);
  const eyeM = M(0x161210, 0.3);
  for (const sx of [-1, 1]) {
    const ew = sph(0.03, M(0xf5f0e8, 0.4), 10); ew.position.set(sx * 0.055, 0.15, 0.13); ew.scale.z = 0.5; head.add(ew);
    const e = sph(0.018, eyeM, 10); e.position.set(sx * 0.055, 0.15, 0.142); head.add(e);
    const brow = box(0.05, 0.012, 0.02, M(o.hair ?? P.hair)); brow.position.set(sx * 0.058, 0.195, 0.135); brow.rotation.z = -sx * 0.12; head.add(brow);
    const ear = sph(0.03, skin, 10); ear.position.set(sx * 0.15, 0.12, 0); ear.scale.set(0.5, 1, 0.8); head.add(ear);
  }
  const hairM = M(o.hair ?? P.hair, 0.9);
  if (o.mustache) { const mu = caps(0.014, 0.07, hairM); mu.rotation.z = Math.PI / 2; mu.position.set(0, 0.06, 0.145); head.add(mu); }
  if (o.sideburns) for (const sx of [-1, 1]) { const sb = box(0.03, 0.11, 0.06, hairM, 0.012); sb.position.set(sx * 0.14, 0.09, 0.03); head.add(sb); }
  if (o.bald !== true) { const cap = sph(0.162, hairM, 24); cap.position.set(0, 0.15, -0.015); cap.scale.set(0.98, 0.9, 1); cap.rotation.x = -0.35; head.add(cap); }
  if (o.bun) { const b = sph(0.07, hairM); b.position.set(0, 0.16, -0.16); head.add(b); }
  if (o.hat === 'pith') {
    const hm = M(o.hatCol ?? 0xe9dfc4, 0.8);
    const dome = sph(0.19, hm, 24); dome.scale.set(1, 0.8, 1.15); dome.position.y = 0.24; head.add(dome);
    const brim = cyl(0.28, 0.28, 0.02, hm, 28); brim.scale.z = 1.15; brim.position.y = 0.2; head.add(brim);
  } else if (o.hat === 'top') {
    const hm = M(0x1c1c22, 0.5);
    const crown = cyl(0.13, 0.135, 0.3, hm); crown.position.y = 0.38; head.add(crown);
    const brim = cyl(0.22, 0.22, 0.02, hm, 28); brim.position.y = 0.24; head.add(brim);
  } else if (o.hat === 'turban') {
    const tm = M(o.hatCol ?? P.white, 0.9);
    const t = mesh(new THREE.TorusGeometry(0.13, 0.06, 10, 24), tm); t.rotation.x = Math.PI / 2; t.position.y = 0.23; head.add(t);
    const top = sph(0.14, tm); top.scale.y = 0.6; top.position.y = 0.26; head.add(top);
  } else if (o.hat === 'straw') {
    const hm = M(0xd9b56a, 0.85);
    const crown = cyl(0.13, 0.15, 0.12, hm); crown.position.y = 0.28; head.add(crown);
    const brim = cyl(0.3, 0.3, 0.02, hm, 28); brim.position.y = 0.23; head.add(brim);
  }
  // arms
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? 1 : -1;
    const sh = new THREE.Group(); sh.position.set(sx * 0.27, 0.5, 0); torso.add(sh);
    const ua = caps(0.06, 0.24, o.sleeves === false ? skin : shirt); ua.position.y = -0.15; sh.add(ua);
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
    const fa = caps(0.052, 0.22, o.longSleeve ? shirt : skin); fa.position.y = -0.13; el.add(fa);
    const hand = sph(0.06, skin, 12); hand.position.y = -0.3; hand.scale.set(0.8, 1, 0.65); el.add(hand);
    const thumb = caps(0.018, 0.04, skin); thumb.position.set(-sx * 0.0, -0.28, 0.045); thumb.rotation.x = 0.6; el.add(thumb);
    sh.rotation.z = sx * 0.12;
    j['sh' + side] = sh; j['el' + side] = el; j['hand' + side] = hand;
  }
  // legs
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? 1 : -1;
    const th = new THREE.Group(); th.position.set(sx * 0.11, 0, 0); hips.add(th);
    const tl = caps(0.085, 0.3, pants); tl.position.y = -0.21; th.add(tl);
    const kn = new THREE.Group(); kn.position.y = -0.44; th.add(kn);
    const sl = caps(0.07, 0.3, o.dhoti ? skin : pants); sl.position.y = -0.2; kn.add(sl);
    const ft = box(0.11, 0.07, 0.24, M(o.shoes ?? (o.dhoti ? (o.skin ?? P.skin) : 0x2a2018), 0.7), 0.03); ft.position.set(0, -0.44, 0.05); kn.add(ft);
    j['th' + side] = th; j['kn' + side] = kn;
  }
  if (o.dhoti) { const d = cyl(0.25, 0.3, 0.5, pants, 20); d.position.y = -0.2; d.scale.z = 0.85; hips.add(d); }
  if (o.saree) {
    const sk = cyl(0.22, 0.38, 0.95, pants, 22); sk.position.y = -0.45; sk.scale.z = 0.85; hips.add(sk);
    const drape = box(0.16, 0.62, 0.42, pants, 0.06); drape.position.set(0.1, 0.32, 0); drape.rotation.z = 0.5; torso.add(drape);
  }
  root.scale.setScalar(s);
  root.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return { root, j };
}
// walk cycle; phase in cycles
export function walk(pp, phase, amp = 1) {
  const a = Math.sin(phase * Math.PI * 2) * 0.5 * amp, b = Math.max(0, Math.sin(phase * Math.PI * 2 + 1.6)) * 0.7 * amp, c = Math.max(0, Math.sin(phase * Math.PI * 2 + 1.6 + Math.PI)) * 0.7 * amp;
  pp.j.thL.rotation.x = a; pp.j.thR.rotation.x = -a;
  pp.j.knL.rotation.x = b; pp.j.knR.rotation.x = c;
  pp.j.shL.rotation.x = -a * 0.8; pp.j.shR.rotation.x = a * 0.8;
  pp.j.elL.rotation.x = -0.3 * amp; pp.j.elR.rotation.x = -0.3 * amp;
  pp.j.hips.position.y = 0.92 - 0.02 * amp + Math.abs(Math.cos(phase * Math.PI * 2)) * 0.03 * amp;
  pp.j.torso.rotation.y = a * 0.15;
}
export function resetPose(pp) {
  for (const k of ['thL', 'thR', 'knL', 'knR', 'elL', 'elR']) pp.j[k].rotation.set(0, 0, 0);
  pp.j.shL.rotation.set(0, 0, 0.12); pp.j.shR.rotation.set(0, 0, -0.12);
  pp.j.torso.rotation.set(0, 0, 0); pp.j.head.rotation.set(0, 0, 0); pp.j.hips.position.y = 0.92;
}

// ---------- horse ----------
export function horse(col = 0x6b4126) {
  const m = M(col, 0.6), dark = M(0x2a1a12, 0.8);
  const root = new THREE.Group(); const j = {};
  const body = new THREE.Group(); body.position.y = 1.25; root.add(body); j.body = body;
  const barrel = caps(0.36, 0.95, m); barrel.rotation.x = Math.PI / 2; barrel.scale.set(1, 1, 0.95); body.add(barrel);
  const neckG = new THREE.Group(); neckG.position.set(0, 0.2, 0.62); neckG.rotation.x = -0.75; body.add(neckG); j.neck = neckG;
  const neck = caps(0.18, 0.55, m); neck.position.y = 0.35; neckG.add(neck);
  const mane = box(0.07, 0.7, 0.12, dark, 0.03); mane.position.set(0, 0.38, -0.14); neckG.add(mane);
  const headG = new THREE.Group(); headG.position.y = 0.7; neckG.add(headG); j.head = headG;
  const head = caps(0.13, 0.42, m); head.rotation.x = 1.9; head.position.set(0, 0.0, 0.2); headG.add(head);
  for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.04, 0.14, 8), m); ear.position.set(sx * 0.07, 0.15, 0.02); headG.add(ear); const e = sph(0.025, dark, 8); e.position.set(sx * 0.11, 0.05, 0.14); headG.add(e); }
  const tail = caps(0.06, 0.55, dark); tail.position.set(0, 0.1, -0.85); tail.rotation.x = 0.5; body.add(tail); j.tail = tail;
  const saddle = box(0.5, 0.08, 0.5, M(0x5a2a1a, 0.6), 0.04); saddle.position.set(0, 0.36, 0.05); body.add(saddle);
  j.legs = [];
  for (const [x, z] of [[0.2, 0.55], [-0.2, 0.55], [0.2, -0.55], [-0.2, -0.55]]) {
    const up = new THREE.Group(); up.position.set(x, -0.15, z); body.add(up);
    const u = caps(0.09, 0.4, m); u.position.y = -0.25; up.add(u);
    const lo = new THREE.Group(); lo.position.y = -0.5; up.add(lo);
    const l = caps(0.055, 0.42, m); l.position.y = -0.24; lo.add(l);
    const hoof = cyl(0.07, 0.08, 0.08, dark); hoof.position.y = -0.5; lo.add(hoof);
    j.legs.push({ up, lo, front: z > 0, x });
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { root, j };
}
export function trot(h, phase, amp = 1) {
  const off = [0, 0.5, 0.5, 0];
  h.j.legs.forEach((L, i) => {
    const p = (phase + off[i]) * Math.PI * 2;
    L.up.rotation.x = Math.sin(p) * 0.45 * amp;
    L.lo.rotation.x = (L.front ? -1 : 1) * Math.max(0, Math.sin(p + 1.3)) * 0.9 * amp;
  });
  h.j.body.position.y = 1.25 + Math.abs(Math.sin(phase * Math.PI * 2)) * 0.06 * amp;
  h.j.neck.rotation.x = -0.75 + Math.sin(phase * Math.PI * 4) * 0.06 * amp;
  h.j.tail.rotation.x = 0.5 + Math.sin(phase * Math.PI * 2) * 0.15;
}

// ---------- water ----------
export function waterMat(env, o = {}) {
  const n = noiseNormalTex(o.seed ?? 7).clone(); n.needsUpdate = true; n.repeat.set(...(o.rep ?? [6, 6]));
  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? P.water, roughness: o.rough ?? 0.06, metalness: 0.0, normalMap: n, normalScale: new THREE.Vector2(o.ns ?? 0.6, o.ns ?? 0.6),
    transparent: o.opacity != null, opacity: o.opacity ?? 1, envMap: env, envMapIntensity: o.envI ?? 1.4, side: o.side ?? THREE.FrontSide,
  });
  m.userData.flow = (t, vx = 0, vy = 0.3) => { n.offset.set(t * vx, t * vy); };
  return m;
}
// falling sheet from a lip: ballistic ribbon. returns {mesh, update(t, q)} where q=discharge 0..1
export function fallSheet(env, o) {
  const N = 28, M2 = 8;
  const geo = new THREE.PlaneGeometry(1, 1, M2, N);
  const mat = waterMat(env, { color: o.color ?? 0x5ab0c0, opacity: 0.86, rep: [1, 3], ns: 0.9, side: THREE.DoubleSide, envI: 1.8 });
  const m = mesh(geo, mat, false, false);
  const lip = o.lip.clone(), dir = o.dir.clone().normalize(), across = o.across.clone().normalize();
  const g = o.g ?? 9.8;
  m.userData.update = (t, q, width = o.width) => {
    const p = geo.attributes.position; const v0 = (o.v ?? 1.4) * (0.4 + 0.6 * q);
    const len = o.len ?? 1.2; const w = width * (0.2 + 0.8 * Math.sqrt(q));
    for (let iy = 0; iy <= N; iy++) {
      const s = (iy / N) * len; // time along fall
      const thick = 1 - 0.35 * (iy / N);
      for (let ix = 0; ix <= M2; ix++) {
        const u = ix / M2 - 0.5; const idx = iy * (M2 + 1) + ix;
        const wob = Math.sin(t * 9 + iy * 0.7 + ix) * 0.01 * (iy / N);
        const x = lip.x + dir.x * v0 * s + across.x * u * w * thick + wob;
        const y = lip.y - 0.5 * g * s * s;
        const z = lip.z + dir.z * v0 * s + across.z * u * w * thick;
        p.setXYZ(idx, x, y, z);
      }
    }
    p.needsUpdate = true; geo.computeVertexNormals();
    m.visible = q > 0.02; mat.userData.flow(t, 0, -2.5);
  };
  return m;
}
// deterministic droplet spray (instanced)
export function spray(n, mat, seed = 1) {
  const g = new THREE.SphereGeometry(1, 8, 6); const im = new THREE.InstancedMesh(g, mat, n); im.castShadow = false;
  const r = rng(seed); const P0 = []; for (let i = 0; i < n; i++) P0.push([r(), r(), r(), r(), r()]);
  const d = new THREE.Object3D();
  im.userData.update = (t, origin, spreadR, up, q, life = 0.7) => {
    for (let i = 0; i < n; i++) {
      const [a, b, c, e, f] = P0[i]; const age = ((t / life + a) % 1); const tt = age * life;
      const ang = b * Math.PI * 2, sp = spreadR * (0.4 + c);
      d.position.set(origin.x + Math.cos(ang) * sp * tt, origin.y + up * (0.5 + e) * tt - 4.9 * tt * tt, origin.z + Math.sin(ang) * sp * tt);
      const s = q * (0.012 + f * 0.025) * (1 - age * 0.6); d.scale.setScalar(Math.max(1e-4, s)); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  return im;
}

// ---------- awning (canvas canopy that holds and tips water) ----------
export function awning(env, o = {}) {
  const w = o.w ?? 3, d = o.d ?? 2, sx = 36, sz = 22;
  const g = new THREE.PlaneGeometry(w, d, sx, sz); g.rotateX(-Math.PI / 2);
  const base = g.attributes.position.array.slice();
  const t = stripeTex(o.c1 ?? P.canvasTeal, o.c2 ?? P.canvasCream, o.n ?? 10).clone(); t.needsUpdate = true; t.repeat.set(1, 1);
  const clothMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide });
  const cloth = mesh(g, clothMat);
  const grp = new THREE.Group(); grp.add(cloth);
  // scalloped hem along the front (+z) edge
  const hem = new THREE.Group(); grp.add(hem);
  const nsc = o.scallops ?? 10; const scM = [M(o.c1 ?? P.canvasTeal, 0.85, 0, { side: THREE.DoubleSide }), M(o.c2 ?? P.canvasCream, 0.85, 0, { side: THREE.DoubleSide })];
  for (let i = 0; i < nsc; i++) {
    const sg = new THREE.CircleGeometry(w / nsc / 2, 16, Math.PI, Math.PI);
    const s = mesh(sg, scM[i % 2]); s.position.set(-w / 2 + (i + 0.5) * w / nsc, 0, d / 2); hem.add(s);
  }
  // water pool
  const wg = new THREE.PlaneGeometry(w, d, sx, sz); wg.rotateX(-Math.PI / 2);
  const wmat = waterMat(env, { color: 0x6fb6c6, opacity: 0.82, rep: [2, 2], ns: 0.5, envI: 2.0 });
  const pool = mesh(wg, wmat, false, true); grp.add(pool);
  const st = { sag: o.sag ?? 0.3, tilt: 0, level: -1, lift: 0, liftX: 0 };
  const clothY = (x, z) => {
    const u = x / w + 0.5, v = z / d + 0.5;
    // back edge (z=-d/2) higher than front; sag bowl; a lifted point (broom) pushes a ridge
    const slope = -(v - 0.5) * (o.pitch ?? 0.35) * d;
    const bowl = -st.sag * Math.sin(Math.PI * u) * Math.sin(Math.PI * clamp(v * 1.05));
    const lx = st.liftX, push = st.lift * Math.exp(-((u - 0.5 - lx) ** 2) / 0.02 - ((v - 0.45) ** 2) / 0.05);
    const tip = st.tilt * (u - 0.5) * w;
    return slope + bowl + push + tip;
  };
  grp.userData.update = (time, level) => {
    st.level = level;
    const p = g.attributes.position, pw = wg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2]; const y = clothY(x, z) + Math.sin(time * 2 + x * 3) * 0.004;
      p.setY(i, y);
      pw.setY(i, y < level ? level : y - 0.01);
    }
    p.needsUpdate = true; pw.needsUpdate = true; g.computeVertexNormals(); wg.computeVertexNormals();
    hem.children.forEach(s => { s.position.y = clothY(s.position.x, d / 2 - 0.001); s.rotation.x = 0; });
    pool.visible = level > -5; wmat.userData.flow(time * 0.2, 0.05, 0.02);
  };
  grp.userData.st = st; grp.userData.clothY = clothY;
  return grp;
}

// ---------- props ----------
export function pot(col = P.terracotta, s = 1) {
  return lathe([[0, 0], [0.16, 0], [0.24, 0.1], [0.27, 0.22], [0.22, 0.36], [0.14, 0.42], [0.15, 0.47], [0.13, 0.48]].map(([a, b]) => [a * s, b * s]), M(col, 0.85));
}
export function bowl(col = 0xd9c7a8, s = 1) {
  const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; pts.push([Math.sin(a) * 0.5 * s, (1 - Math.cos(a)) * 0.32 * s]); }
  const inner = []; for (let i = 12; i >= 0; i--) { const a = i / 12 * Math.PI / 2; inner.push([Math.sin(a) * 0.46 * s, (1 - Math.cos(a)) * 0.32 * s + 0.03 * s]); }
  const m = lathe([[0, 0], ...pts, ...inner.slice(0, -1), [0, 0.03 * s]], M(col, 0.4), 48); m.material.side = THREE.DoubleSide; return m;
}
export function palm(h = 6, seed = 1) {
  const r = rng(seed); const g = new THREE.Group();
  const lean = (r() - 0.5) * 0.4; const pts = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(V(Math.sin(k * 1.5) * lean * h * 0.3, k * h, 0)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunk = mesh(new THREE.TubeGeometry(curve, 16, 0.14, 8), M(0x7b6247, 0.95)); g.add(trunk);
  const top = pts[pts.length - 1];
  const leafM = M(0x3f7d34, 0.8, 0, { side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + r();
    const lg = new THREE.PlaneGeometry(0.5, 2.6, 1, 8); lg.translate(0, 1.3, 0);
    const p = lg.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setZ(k, -0.12 * y * y); p.setX(k, p.getX(k) * (1 - y / 2.8)); }
    lg.computeVertexNormals();
    const leaf = mesh(lg, leafM); leaf.position.copy(top); leaf.rotation.set(1.1 + r() * 0.3, a, 0, 'YXZ'); g.add(leaf);
  }
  return g;
}
export function hut(o = {}) {
  const g = new THREE.Group(); const w = o.w ?? 2.4, d = o.d ?? 2, h = o.h ?? 1.6;
  const wall = box(w, h, d, M(o.wall ?? 0xe8d7b5, 0.95)); wall.position.y = h / 2; g.add(wall);
  const roofG = new THREE.ConeGeometry(Math.max(w, d) * 0.85, 1.2, 4); roofG.rotateY(Math.PI / 4);
  const roof = mesh(roofG, M(o.roof ?? 0xa7744a, 0.95, 0, { flat: true })); roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); roof.position.y = h + 0.6; g.add(roof);
  const door = box(0.5, 0.9, 0.05, M(P.woodDark)); door.position.set(0, 0.45, d / 2 + 0.01); g.add(door);
  return g;
}
export function stoneBlock(w = 0.5, h = 0.3, d = 0.4, col = P.stone) { return box(w, h, d, M(col, 0.92), 0.04); }

export function framedPicture(drawFn, w = 0.6, h = 0.8, frameCol = P.gold) {
  const g = new THREE.Group();
  const [c, x] = cnv(384, 512); drawFn(x, 384, 512); const t = tex(c);
  const pic = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }), false, true); pic.position.z = 0.012; g.add(pic);
  const fm = M(frameCol, 0.35, 0.6), b = 0.06;
  for (const [px, py, sw, shh] of [[0, h / 2 + b / 2, w + 2 * b, b], [0, -h / 2 - b / 2, w + 2 * b, b], [w / 2 + b / 2, 0, b, h], [-w / 2 - b / 2, 0, b, h]]) {
    const f = box(sw, shh, 0.05, fm, 0.012); f.position.set(px, py, 0.02); g.add(f);
  }
  const back = box(w + 2 * b, h + 2 * b, 0.02, M(P.woodDark)); g.add(back);
  return g;
}
// sepia portrait of the engineer, painted like an old photograph
export function drawCottonPortrait(g, W, H) {
  const grd = g.createRadialGradient(W / 2, H * 0.42, 20, W / 2, H * 0.5, W * 0.8);
  grd.addColorStop(0, '#d9c29a'); grd.addColorStop(1, '#6e5634'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // coat
  g.fillStyle = '#2b241c'; g.beginPath(); g.moveTo(W * 0.12, H); g.quadraticCurveTo(W * 0.18, H * 0.66, W * 0.5, H * 0.62); g.quadraticCurveTo(W * 0.82, H * 0.66, W * 0.88, H); g.fill();
  g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(W * 0.42, H * 0.63); g.lineTo(W * 0.5, H * 0.8); g.lineTo(W * 0.58, H * 0.63); g.fill();
  g.fillStyle = '#1a1612'; g.beginPath(); g.moveTo(W * 0.45, H * 0.64); g.lineTo(W * 0.5, H * 0.7); g.lineTo(W * 0.55, H * 0.64); g.fill();
  // neck/face
  g.fillStyle = '#c9a27a'; g.fillRect(W * 0.44, H * 0.5, W * 0.12, H * 0.13);
  g.beginPath(); g.ellipse(W * 0.5, H * 0.4, W * 0.15, H * 0.15, 0, 0, Math.PI * 2); g.fill();
  // grey sideburns + hair
  g.fillStyle = '#d8d2c4';
  g.beginPath(); g.ellipse(W * 0.5, H * 0.29, W * 0.155, H * 0.07, 0, Math.PI, 0); g.fill();
  g.beginPath(); g.ellipse(W * 0.355, H * 0.44, W * 0.035, H * 0.09, 0.1, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(W * 0.645, H * 0.44, W * 0.035, H * 0.09, -0.1, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3a2a1c';
  g.beginPath(); g.arc(W * 0.45, H * 0.39, 5, 0, 7); g.arc(W * 0.55, H * 0.39, 5, 0, 7); g.fill();
  g.strokeStyle = '#7a5a40'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.5, H * 0.4); g.lineTo(W * 0.49, H * 0.45); g.stroke();
  g.beginPath(); g.moveTo(W * 0.46, H * 0.49); g.quadraticCurveTo(W * 0.5, H * 0.505, W * 0.54, H * 0.49); g.stroke();
  // vignette & age
  const v = g.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,25,10,0.65)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  const r = rng(4); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,240,210,${r() * 0.12})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
}
export function drawLotusShrine(g, W, H) {
  const grd = g.createRadialGradient(W / 2, H * 0.45, 10, W / 2, H * 0.45, W * 0.7);
  grd.addColorStop(0, '#fff2b8'); grd.addColorStop(0.35, '#f0a83a'); grd.addColorStop(1, '#8c2a1a'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,240,190,0.55)'; g.lineWidth = 3;
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * 60, H * 0.45 + Math.sin(a) * 60); g.lineTo(W / 2 + Math.cos(a) * 190, H * 0.45 + Math.sin(a) * 190); g.stroke(); }
  // lotus
  g.fillStyle = '#f7c6cf';
  for (let i = -3; i <= 3; i++) { g.save(); g.translate(W / 2, H * 0.78); g.rotate(i * 0.32); g.beginPath(); g.ellipse(0, -60, 22, 62, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(W / 2, H * 0.45, 52, 0, 7); g.fill();
  g.fillStyle = '#c0392b'; g.beginPath(); g.arc(W / 2, H * 0.45, 14, 0, 7); g.fill();
}

// instanced field of paddy tufts over a rectangle; grow(t) by a wavefront
export function paddyField(w, d, n, seed = 2, origin = V(0, 0, 0)) {
  const g = new THREE.ConeGeometry(0.06, 0.4, 5); g.translate(0, 0.2, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const im = new THREE.InstancedMesh(g, mat, n); im.castShadow = true; im.receiveShadow = true;
  const r = rng(seed), pos = [];
  for (let i = 0; i < n; i++) pos.push([origin.x + (r() - 0.5) * w, origin.z + (r() - 0.5) * d, r(), r()]);
  const o = new THREE.Object3D(), c = new THREE.Color(), dry = new THREE.Color(0x9b7a4a), green = new THREE.Color(P.paddy), deep = new THREE.Color(P.paddyDark);
  im.userData.grow = (fn, t) => {
    for (let i = 0; i < n; i++) {
      const [x, z, a, b] = pos[i]; const k = clamp(fn(x, z));
      o.position.set(x, origin.y, z); o.rotation.set(Math.sin(t * 1.3 + x) * 0.08 * k, a * 6, Math.sin(t * 1.1 + z) * 0.08 * k);
      const s = lerp(0.25, 1.0 + b * 0.4, k); o.scale.set(lerp(0.6, 1, k), s, lerp(0.6, 1, k)); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      c.copy(dry).lerp(b > 0.5 ? green : deep, k); im.setColorAt(i, c);
    }
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
  };
  return im;
}
export { THREE, BufferGeometryUtils };
