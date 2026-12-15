// Motion helpers (no linear motion for entrances / props / camera)
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const backOut = (t, s = 1.70158) => { t = t - 1; return t * t * ((s + 1) * t + s) + 1; };
export const spring = (t, k = 6.5, w = 13) => t <= 0 ? 0 : t >= 1.6 ? 1 : 1 - Math.exp(-k * t) * Math.cos(w * t);
export const easeOutBack = t => backOut(clamp(t));
export const softBack = t => { t = clamp(t); const c1 = 1.15, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const popIn = (lt, t0, dur = .7) => lt < t0 ? 0 : spring((lt - t0) / dur);
// critically-damped style settle (no overshoot) for things that must not wobble (focus, exposure)
export const settle = (t) => t <= 0 ? 0 : 1 - Math.exp(-5 * t) * (1 + 5 * t);
// deterministic hash noise
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
export const vnoise = (t, seed = 0) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57), hash(i + 1 + seed * 57), u) * 2 - 1; };
