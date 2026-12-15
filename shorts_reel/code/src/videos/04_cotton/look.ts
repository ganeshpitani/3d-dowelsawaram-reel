// 04_cotton light story: interior pooja room lit by its practical lamp; the twist (6.0 s) shifts to a cool blue mood.
import type {Tod} from '../../engine/look/look';
import {R, SHRINE} from './props';
export const TOD: [number, Tod][] = [[0, 'workshop']];
export const INTERIOR = {shots: ['hook', 'pooja', 'twist'] as string[], centre: [R[0], R[2] - 1.2] as [number, number], pool: [SHRINE[0], 0, SHRINE[2] + 1.0] as [number, number, number],
  lamp: [SHRINE[0] - 0.3, 3.0, SHRINE[2] + 2.0] as [number, number, number], lampPt: [SHRINE[0], 1.6, SHRINE[2] + 0.6] as [number, number, number],
  cool: [R[0] - 4.0, 2.2, R[2] - 0.6] as [number, number, number], warm: [SHRINE[0], 2.4, SHRINE[2] + 1.2] as [number, number, number]};
/** night mood 0..1: the twist cuts to cool light (settles in ~0.5 s, no linear ramp) */
export const MOOD = (f: number) => { const t = (f - 180) / 15; return t <= 0 ? 0 : 0.5 * (1 - Math.exp(-5 * t) * (1 + 5 * t)); };
