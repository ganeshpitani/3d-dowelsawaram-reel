// Procedural canvas textures (no AI images)
import * as THREE from 'three';
import { rng } from './lib.js';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const finish = (c, srgb = true, rep = false) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
};

// palm frond: rachis + tapered leaflets angled forward; transparent outside leaflets (alphaTest cutout)
export function frondTex() {
  const [c, g] = cv(256, 1024); const r = rng(7);
  g.clearRect(0, 0, 256, 1024);
  for (let i = 0; i < 120; i++) {
    const u = i / 120, y = 1024 - u * 1000 - 12;
    const env = Math.sin(Math.PI * Math.pow(u, 0.75)) * (0.92 + r() * 0.08);
    for (const side of [-1, 1]) {
      const len = 124 * env * (0.85 + r() * 0.15);
      const hue = 88 + r() * 18, l = 22 + r() * 12 + u * 6;
      g.strokeStyle = `hsl(${hue},${48 + r() * 12}%,${l}%)`;
      g.lineWidth = 5.5 * (1 - u * 0.5) + 1.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(128, y);
      g.quadraticCurveTo(128 + side * len * 0.5, y - 10, 128 + side * len, y - 34 - r() * 10); g.stroke();
    }
  }
  g.strokeStyle = 'hsl(60,35%,30%)'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 1024); g.lineTo(128, 10); g.stroke();
  const t = finish(c); t.generateMipmaps = true; return t;
}

// leaf cluster for bushes / shrubs (alpha cutout)
export function leafTex(seed = 3, hueBase = 95) {
  const [c, g] = cv(512, 512); const r = rng(seed);
  for (let i = 0; i < 520; i++) {
    const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * 210;
    const x = 256 + Math.cos(a) * rad, y = 256 + Math.sin(a) * rad * 0.92;
    g.save(); g.translate(x, y); g.rotate(r() * Math.PI * 2);
    const l = 14 + r() * 14 + (256 - y) / 26;
    g.fillStyle = `hsl(${hueBase + r() * 22},${40 + r() * 20}%,${Math.max(10, l)}%)`;
    g.beginPath(); g.ellipse(0, 0, 18 + r() * 10, 7 + r() * 4, 0, 0, Math.PI * 2); g.fill(); g.restore();
  }
  return finish(c);
}

export function grassTex() {
  const [c, g] = cv(256, 256); const r = rng(11);
  for (let i = 0; i < 90; i++) {
    const x = 20 + r() * 216, h = 120 + r() * 130, bend = (r() - .5) * 60;
    g.strokeStyle = `hsl(${70 + r() * 30},${35 + r() * 20}%,${22 + r() * 22}%)`; g.lineWidth = 2 + r() * 3;
    g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + bend * .3, 256 - h * .5, x + bend, 256 - h); g.stroke();
  }
  return finish(c);
}

export function sandTex() {
  const [c, g] = cv(1024, 1024); const r = rng(5);
  g.fillStyle = '#a88d66'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60000; i++) {
    const v = r(); g.fillStyle = `rgba(${v > .5 ? 210 : 90},${v > .5 ? 185 : 70},${v > .5 ? 150 : 45},${0.05 + r() * 0.12})`;
    g.fillRect(r() * 1024, r() * 1024, 1 + r() * 3, 1 + r() * 3);
  }
  for (let i = 0; i < 90; i++) { // grass patches
    g.fillStyle = `rgba(${70 + r() * 30},${85 + r() * 30},${40},${0.10 + r() * 0.12})`;
    g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 30 + r() * 90, 20 + r() * 60, r() * 3, 0, 7); g.fill();
  }
  return finish(c, true, true);
}

export function stoneTex() {
  const [c, g] = cv(512, 512); const r = rng(9);
  g.fillStyle = '#6f6556'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    let x = (row % 2) * -40;
    while (x < 512) {
      const w = 70 + r() * 50, l = 34 + r() * 14;
      g.fillStyle = `hsl(${32 + r() * 10},${10 + r() * 10}%,${l}%)`;
      g.fillRect(x + 3, row * 64 + 3, w - 6, 58);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(0,0,0,${r() * .12})`; g.fillRect(x + r() * w, row * 64 + r() * 60, 3, 3); }
      x += w;
    }
  }
  return finish(c, true, true);
}

// tileable water normal map from integer-frequency sine sums
export function waterNormalTex() {
  const N = 256, h = new Float32Array(N * N); const r = rng(21);
  const waves = Array.from({ length: 14 }, () => ({ kx: Math.round((r() - .5) * 16), ky: Math.round((r() - .5) * 16) || 1, p: r() * 6.28, a: 0.4 + r() }));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0; for (const w of waves) s += w.a * Math.sin((w.kx * x + w.ky * y) / N * 6.283 + w.p) / Math.hypot(w.kx, w.ky);
    h[y * N + x] = s;
  }
  const [c, g] = cv(N, N); const img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
    const nx = -dx * 3, ny = -dy * 3, nz = 1, l = Math.hypot(nx, ny, nz), i = (y * N + x) * 4;
    img.data[i] = (nx / l * .5 + .5) * 255; img.data[i + 1] = (ny / l * .5 + .5) * 255; img.data[i + 2] = (nz / l * .5 + .5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return finish(c, false, true);
}

export function foamTex() {
  const [c, g] = cv(256, 256); const r = rng(33);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.5})`;
    const x = r() * 256, y = r() * 256; g.beginPath(); g.ellipse(x, y, 2 + r() * 10, 1 + r() * 4, 0, 0, 7); g.fill();
  }
  return finish(c, true, true);
}
