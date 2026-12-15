// Motion & easing utilities for camera choreography, springs, and character blends.
export const clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t));
export const spring = (t, k = 6.5, w = 13) => t <= 0 ? 0 : t >= 1.6 ? 1 : 1 - Math.exp(-k * t) * Math.cos(w * t);
export const softBack = t => { t = clamp(t); const c1 = 1.15, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const popIn = (lt, t0, dur = 0.7) => lt < t0 ? 0 : spring((lt - t0) / dur);
export const smooth = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export const mix = (a, b, t) => a + (b - a) * t;
export const wob = (t, s = 0) => 0.5 * Math.sin(t * 1.37 + s) + 0.3 * Math.sin(t * 2.71 + s * 1.7) + 0.2 * Math.sin(t * 4.13 + s * 2.3);

export function track(t, keys, ease = smooth) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t < t1) {
      const u = ease((t - t0) / (t1 - t0));
      return Array.isArray(v0) ? v0.map((x, j) => x + (v1[j] - x) * u) : v0 + (v1 - v0) * u;
    }
  }
  return keys[keys.length - 1][1];
}

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---- Mode B motion helpers (CLAUDE.md): damped spring / back curves, never linear ----
export const backOut = (t, s = 1.70158) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
export const easeOutBack = t => backOut(clamp(t));
// popIn fires ON the cue frame: 0 on every frame before t0, first visible motion exactly at t0.
export const popInF = (lt, t0, dur = 0.7) => lt < t0 - 1e-4 ? 0 : springC((lt - t0) / dur + (1 / 30) / dur);
export const springC = (t, k = 6.5, w = 13) => t <= 0 ? 0 : t >= 1.6 ? 1 : 1 - Math.exp(-k * t) * Math.cos(w * t);
