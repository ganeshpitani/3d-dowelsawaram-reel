// 05_cotton_full light story: warm lamp-lit pooja room -> harsh day for the famine/river -> golden Kaveri -> day build ->
// golden rice bowl -> day museum -> warm room for the ending. The "why?" twist (6.3-10.1 s) cuts to a cool blue mood.
import type {Tod} from '../../engine/look/look';
import {R, SHRINE} from './props';
import {SHOT_START} from './timeline';
export const TOD: [number, Tod][] = [[0, 'workshop'], [10.09, 'day'], [37.37, 'golden'], [45.69, 'day'], [70.5, 'golden'], [74.66, 'day'], [79.77, 'workshop']];
export const INTERIOR = {shots: ['hook', 'why', 'dora', 'meal'] as string[], centre: [R[0], R[2] - 1.2] as [number, number], pool: [SHRINE[0], 0, SHRINE[2] + 1.0] as [number, number, number],
  lamp: [SHRINE[0] - 0.3, 3.0, SHRINE[2] + 2.0] as [number, number, number], lampPt: [SHRINE[0], 1.6, SHRINE[2] + 0.6] as [number, number, number],
  cool: [R[0] - 4.0, 2.2, R[2] - 0.6] as [number, number, number], warm: [SHRINE[0], 2.4, SHRINE[2] + 1.2] as [number, number, number]};
const settle = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-5 * t) * (1 + 5 * t));
/** night mood 0..1: only the twist shot turns cool (springs in, no linear ramp) */
export const MOOD = (f: number) => (f >= SHOT_START.why && f < SHOT_START.famine ? 0.5 * settle((f - SHOT_START.why) / 15) : 0);
