// Procedural tileable PBR textures (albedo + height-derived normal maps) for 3D walls, architecture, ground & sky.
import * as THREE from 'three';
import { rng } from './lib.js';

const memo = new Map();
function periodicNoise(size, cells, seed) {
  const r = rng(seed); const g = new Float32Array(cells * cells);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size * cells, fy = y / size * cells;
    const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = g[(iy % cells) * cells + ix % cells], b = g[(iy % cells) * cells + (ix + 1) % cells];
    const c = g[((iy + 1) % cells) * cells + ix % cells], d = g[((iy + 1) % cells) * cells + (ix + 1) % cells];
    out[y * size + x] = (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
  }
  return out;
}
export function fbm(size, base, oct, seed) {
  const out = new Float32Array(size * size); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const n = periodicNoise(size, base << o, seed + o * 17);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
function toTex(size, fn, srgb = true) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d'); const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const c = fn(i);
    img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}
export function normalFromHeight(size, hgt, strength = 2) {
  return toTex(size, i => {
    const x = i % size, y = (i / size) | 0;
    const l = hgt[y * size + (x - 1 + size) % size], r = hgt[y * size + (x + 1) % size];
    const u = hgt[((y - 1 + size) % size) * size + x], d = hgt[((y + 1) % size) * size + x];
    const nx = (l - r) * strength, ny = (u - d) * strength, nz = 1;
    const L = Math.hypot(nx, ny, nz);
    return [(nx / L * 0.5 + 0.5) * 255, (ny / L * 0.5 + 0.5) * 255, (nz / L * 0.5 + 0.5) * 255];
  }, false);
}
const C = (hex) => { const c = new THREE.Color(hex); return [c.r * 255, c.g * 255, c.b * 255]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function cached(key, make) { if (!memo.has(key)) memo.set(key, make()); return memo.get(key); }

export function plaster(base = 0xe8dcc4, dark = 0xb9a582, seed = 1) {
  return cached(`plaster${base}${dark}${seed}`, () => {
    const S = 512, n = fbm(S, 4, 6, seed), sp = fbm(S, 64, 2, seed + 9);
    const a = C(base), b = C(dark);
    const map = toTex(S, i => {
      const t = Math.pow(n[i], 1.7) * 0.48 + (sp[i] > 0.78 ? 0.08 : 0);
      return lerp3(a, b, Math.min(1, t));
    });
    const h = new Float32Array(S * S);
    for (let i = 0; i < h.length; i++) h[i] = n[i] * 0.7 + sp[i] * 0.3;
    return { map, normalMap: normalFromHeight(S, h, 2.2) };
  });
}

export function wood(base = 0x6b4426, dark = 0x3c2414, seed = 3, planks = 4) {
  return cached(`wood${base}${dark}${seed}${planks}`, () => {
    const S = 512, n = fbm(S, 4, 5, seed);
    const a = C(base), b = C(dark);
    const h = new Float32Array(S * S);
    const map = toTex(S, i => {
      const x = i % S, y = (i / S) | 0;
      const pl = Math.floor(y / S * planks), py = (y / S * planks) % 1;
      const grain = 0.5 + 0.5 * Math.sin((x / S) * 40 + n[i] * 18 + pl * 3);
      const gap = py < 0.028 || py > 0.972 ? 1 : 0;
      h[i] = grain * 0.4 - gap;
      return lerp3(a, b, Math.min(1, grain * 0.52 + n[i] * 0.3 + gap * 0.78 + (pl % 2) * 0.08));
    });
    return { map, normalMap: normalFromHeight(S, h, 3) };
  });
}

export function stoneBlocks(base = 0x9b9285, dark = 0x6c655b, mortar = 0xc9bfae, seed = 5, rows = 6, cols = 3) {
  return cached(`stone${base}${seed}${rows}${cols}`, () => {
    const S = 512, n = fbm(S, 8, 5, seed), r = rng(seed);
    const tint = Array.from({ length: rows * cols * 2 }, () => r());
    const a = C(base), b = C(dark), m = C(mortar);
    const h = new Float32Array(S * S);
    const map = toTex(S, i => {
      const x = i % S, y = (i / S) | 0;
      const ry = y / S * rows, row = Math.floor(ry), fy = ry - row;
      const rx = x / S * cols + (row % 2) * 0.5, col = Math.floor(rx), fx = rx - col;
      const edge = Math.min(fy, 1 - fy, fx * cols / rows, (1 - fx) * cols / rows);
      const mort = edge < 0.036;
      const tt = tint[(row * cols + ((col % cols) + cols) % cols) % tint.length];
      h[i] = mort ? 0 : 0.6 + n[i] * 0.4 - Math.max(0, 0.08 - edge) * 3;
      return mort ? lerp3(m, b, n[i] * 0.5) : lerp3(a, b, Math.min(1, n[i] * 0.68 + tt * 0.32));
    });
    return { map, normalMap: normalFromHeight(S, h, 5) };
  });
}

export function brickWall(base = 0xa64e36, dark = 0x6e2e1e, mortar = 0xd8cbb4, seed = 15) {
  return stoneBlocks(base, dark, mortar, seed, 10, 4);
}

export function crackedEarth(base = 0xb07a4a, dark = 0x5a3a22, seed = 7) {
  return cached(`crack${base}${seed}`, () => {
    const S = 512, N = 70, r = rng(seed), pts = [];
    for (let i = 0; i < N; i++) pts.push([r() * S, r() * S]);
    const n = fbm(S, 8, 4, seed);
    const h = new Float32Array(S * S);
    const a = C(base), b = C(dark);
    const map = toTex(S, i => {
      const x = i % S, y = (i / S) | 0;
      let d1 = 1e9, d2 = 1e9;
      for (const p of pts) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const dx = x - p[0] - ox * S, dy = y - p[1] - oy * S, d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
      }
      const e = Math.sqrt(d2) - Math.sqrt(d1);
      const crack = e < 3.2 + n[i] * 2 ? 1 : 0;
      h[i] = crack ? 0 : 0.7 + Math.min(1, e / 30) * 0.3;
      return crack ? b : lerp3(a, b, n[i] * 0.45 + Math.max(0, 1 - e / 25) * 0.15);
    });
    return { map, normalMap: normalFromHeight(S, h, 4) };
  });
}

export function sand(base = 0xd8bf8e, dark = 0xb39565, seed = 11) {
  return cached(`sand${base}${seed}`, () => {
    const S = 512, n = fbm(S, 6, 6, seed), g = fbm(S, 128, 1, seed + 3);
    const a = C(base), b = C(dark);
    const h = new Float32Array(S * S);
    const map = toTex(S, i => {
      const x = i % S;
      const rip = 0.5 + 0.5 * Math.sin(x / S * 60 + n[i] * 9);
      h[i] = rip * 0.5 + g[i] * 0.5;
      return lerp3(a, b, n[i] * 0.55 + g[i] * 0.28 + rip * 0.12);
    });
    return { map, normalMap: normalFromHeight(S, h, 2.5) };
  });
}

export function mud(base = 0x6a4a2c, dark = 0x3e2a18, seed = 13) {
  return cached(`mud${base}${seed}`, () => {
    const S = 512, n = fbm(S, 8, 6, seed);
    const a = C(base), b = C(dark);
    return { map: toTex(S, i => lerp3(a, b, n[i])), normalMap: normalFromHeight(S, n, 4.5) };
  });
}

export function waterNormal(seed = 17) {
  return cached(`water${seed}`, () => {
    const S = 512, n = fbm(S, 8, 5, seed);
    return normalFromHeight(S, n, 9);
  });
}

export function tiles(base = 0x8a3b2a, dark = 0x5e261a, seed = 19, n = 4) {
  return cached(`tiles${base}${seed}${n}`, () => {
    const S = 512, nz = fbm(S, 8, 5, seed);
    const a = C(base), b = C(dark);
    const h = new Float32Array(S * S);
    const map = toTex(S, i => {
      const x = i % S, y = (i / S) | 0;
      const fx = (x / S * n) % 1, fy = (y / S * n) % 1;
      const g = fx < 0.015 || fy < 0.015;
      h[i] = g ? 0 : 1;
      return g ? lerp3(b, [20, 15, 10], 0.4) : lerp3(a, b, nz[i] * 0.55);
    });
    return { map, normalMap: normalFromHeight(S, h, 2) };
  });
}

export function repeat(set, x, y) {
  const o = {};
  for (const k of Object.keys(set)) {
    const t = set[k].clone();
    t.needsUpdate = true;
    t.repeat.set(x, y);
    o[k] = t;
  }
  return o;
}

export function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Painted atmospheric sky dome texture (never blows out to flat white under ACES tonemapping!)
export function paintedSkyTex(zenith = '#235a96', mid = '#5e97c4', horizon = '#e8d0a9', cloudAlpha = 0.28, seed = 41) {
  return cached(`psky${zenith}${mid}${horizon}${seed}`, () => canvasTex(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h * 0.55);
    g.addColorStop(0.0, zenith);
    g.addColorStop(0.58, mid);
    g.addColorStop(1.0, horizon);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < 45; i++) {
      const cx = r() * w, cy = h * (0.14 + r() * 0.30), rx = 45 + r() * 110, ry = 10 + r() * 24;
      const cg = c.createRadialGradient(cx, cy, 2, cx, cy, rx);
      cg.addColorStop(0, `rgba(255,250,242,${cloudAlpha * (0.6 + r() * 0.5)})`);
      cg.addColorStop(1, 'rgba(255,250,242,0)');
      c.save();
      c.translate(cx, cy);
      c.scale(1, ry / rx);
      c.fillStyle = cg;
      c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }));
}
