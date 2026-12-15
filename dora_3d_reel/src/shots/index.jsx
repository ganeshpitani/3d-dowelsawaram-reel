// Complete 16-shot Edit Decision List aligned strictly to natural breath pauses in the 87.950s voiceover.
import { Viewer } from './viewer.jsx';
import { S1, S2, S3, S4, S5, S6, S7, S8 } from './shots_a.jsx';
import { S9, S10, S11, S12, S13, S14, S15, S16 } from './shots_b.jsx';

const warmInterior = { tint: [1.03, 0.98, 0.92], vig: 0.32 };

export const SHOTS = [
  { name: 'pooja',        start: 0.00,  end: 6.15,  Comp: S1,  grade: warmInterior },
  { name: 'question',     start: 6.15,  end: 9.85,  Comp: S2,  grade: warmInterior, tin: 'whip', whipIn: [0.6, 0] },
  { name: 'famine',       start: 9.85,  end: 18.10, Comp: S3,  tin: 'flash', grade: { tint: [1.05, 0.95, 0.84], sat: 0.88, contrast: 1.06, vig: 0.36 } },
  { name: 'river',        start: 18.10, end: 23.68, Comp: S4,  whipIn: [0, 1], grade: { tint: [0.99, 1.00, 1.02], sat: 1.06 } },
  { name: 'dryfield',     start: 23.68, end: 26.15, Comp: S5,  whipIn: [-1, 0], grade: { tint: [1.05, 0.96, 0.85], sat: 0.92, vig: 0.34 } },
  { name: 'ride',         start: 26.15, end: 31.60, Comp: S6,  tin: 'flash', grade: { tint: [1.02, 1.00, 0.96] } },
  { name: 'sand',         start: 31.60, end: 37.10, Comp: S7,  whipIn: [1, 0], grade: { tint: [1.03, 0.99, 0.94] } },
  { name: 'kallanai',     start: 37.10, end: 45.35, Comp: S8,  whipIn: [0, 1], grade: { tint: [1.00, 1.01, 0.98] } },
  { name: 'construction', start: 45.35, end: 53.08, Comp: S9,  whipIn: [1, 0], grade: { tint: [1.02, 1.00, 0.95] } },
  { name: 'office',       start: 53.08, end: 57.42, Comp: S10, whipIn: [-1, 0], grade: { tint: [1.03, 0.98, 0.91], vig: 0.34 } },
  { name: 'anicut',       start: 57.42, end: 63.35, Comp: S11, tin: 'flash', grade: { tint: [1.00, 1.01, 1.00], sat: 1.08 } },
  { name: 'green',        start: 63.35, end: 70.18, Comp: S12, whipIn: [1, 0], grade: { tint: [1.00, 1.02, 0.97], sat: 1.10 } },
  { name: 'ricebowl',     start: 70.18, end: 74.30, Comp: S13, whipIn: [0, -1], grade: { tint: [1.04, 0.99, 0.91], sat: 1.08 } },
  { name: 'museum',       start: 74.30, end: 79.45, Comp: S14, whipIn: [1, 0], grade: { tint: [1.01, 1.00, 0.97] } },
  { name: 'dora',         start: 79.45, end: 82.68, Comp: S15, whipIn: [-1, 0], grade: { tint: [1.04, 0.99, 0.91], sat: 1.08 } },
  { name: 'meal',         start: 82.68, end: 87.95, Comp: S16, tin: 'flash', grade: { tint: [1.02, 0.98, 0.91], vig: 0.34 } },
  { name: 'viewer',       start: 0,     end: 1000,  Comp: Viewer, grade: { tint: [1, 1, 1], vig: 0.2 } },
];
export const FILM_END = 87.95;
