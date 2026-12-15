// Story motion helpers (house rule: no linear motion for entrances / props / camera - springs and back-eases only).
// Same curves as the house lib (spring, easeOutBack, softBack, popIn), in TypeScript for this engine.
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const backOut = (t: number) => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
/** damped spring 0 -> 1 (overshoots ~20 %, settles by t = 1.6) */
export const spring = (t: number, k = 6.5, w = 13) => (t <= 0 ? 0 : t >= 1.6 ? 1 : 1 - Math.exp(-k * t) * Math.cos(w * t));
export const easeOutBack = (t: number) => backOut(clamp(t));
/** gentle overshoot (camera push-ins, big objects) */
export const softBack = (t: number) => { t = clamp(t); const c1 = 1.15, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
/** 0 before t0, then springs to 1 over `dur` (all in the same unit, here frames or seconds) */
export const popIn = (lt: number, t0: number, dur = 0.7) => (lt < t0 ? 0 : spring((lt - t0) / dur));
/** pop in at a0, pop out (shrink with a back-ease) at a1 */
export const popInOut = (lt: number, a0: number, a1: number, dur = 0.7) => (lt < a1 ? popIn(lt, a0, dur) : Math.max(0, 1 - easeOutBack((lt - a1) / (dur * 0.5))));
