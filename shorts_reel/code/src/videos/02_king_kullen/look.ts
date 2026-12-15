// King Kullen light story: workshop (practical-lit office) for the letter beats, day for the street / store / garage.
import type {Tod} from '../../engine/look/look';
export const TOD: [number, Tod][] = [[0, 'workshop'], [8.02, 'day'], [32.96, 'workshop'], [38.26, 'day'], [79.98, 'workshop']];
export const INTERIOR = {shots: ['hook', 'promise', 'reply', 'end'] as string[], centre: [12, 1] as [number, number], pool: [11.8, 0, 0.2] as [number, number, number],
  lamp: [11.7, 2.4, -0.4] as [number, number, number], lampPt: [11.7, 2.3, -0.4] as [number, number, number], cool: [13.5, 2.2, 2.6] as [number, number, number], warm: [12.2, 2.7, 1.2] as [number, number, number]};
/** night mood 0..1 (0 = none) */
export const MOOD = (_f: number) => 0;
