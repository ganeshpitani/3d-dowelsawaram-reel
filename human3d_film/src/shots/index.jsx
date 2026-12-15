// Edit decision list. Every boundary sits on a measured speech pause in the narration.
import { Viewer } from './viewer.jsx';
import { S1, S2, S3, S4, S5, S6, S7, S8 } from './shots_a.jsx';
import { S9, S10, S11, S12, S13, S14, S15, S16 } from './shots_b.jsx';
const warm = { tint: [1.04, 0.98, 0.9], vig: 0.38 };
export const SHOTS = [
  { name: 'pooja', start: 0.0, end: 6.24, Comp: S1, grade: warm },
  { name: 'question', start: 6.24, end: 10.21, Comp: S2, grade: warm, tin: 'whip', whipIn: [0.6, 0] },
  { name: 'famine', start: 10.21, end: 18.51, Comp: S3, tin: 'flash', grade: { tint: [1.06, 0.95, 0.82], sat: 0.85, contrast: 1.08, vig: 0.42, fn: (t, U) => { const k = Math.max(0, Math.min(1, (t - 6.2) / 1.2)); U.get('tint').value.multiplyScalar(1 - 0.22 * k); } } },
  { name: 'river', start: 18.51, end: 23.96, Comp: S4, whipIn: [0, 1], grade: { tint: [0.99, 1.0, 1.02], sat: 1.05 } },
  { name: 'dryfield', start: 23.96, end: 26.01, Comp: S5, whipIn: [-1, 0], grade: { tint: [1.06, 0.96, 0.84], sat: 0.9, vig: 0.4 } },
  { name: 'ride', start: 26.01, end: 31.83, Comp: S6, tin: 'flash', grade: { tint: [1.02, 1.0, 0.96] } },
  { name: 'sand', start: 31.83, end: 37.11, Comp: S7, whipIn: [1, 0], grade: { tint: [1.03, 0.99, 0.93] } },
  { name: 'kallanai', start: 37.11, end: 45.32, Comp: S8, whipIn: [0, 1], grade: { tint: [1.0, 1.01, 0.98] } },
  { name: 'construction', start: 45.32, end: 53.05, Comp: S9, whipIn: [1, 0], grade: { tint: [1.03, 1.0, 0.94] } },
  { name: 'office', start: 53.05, end: 57.44, Comp: S10, whipIn: [-1, 0], grade: { tint: [1.05, 0.97, 0.88], vig: 0.45 } },
  { name: 'anicut', start: 57.44, end: 63.59, Comp: S11, tin: 'flash', grade: { tint: [1.0, 1.01, 1.0], sat: 1.1 } },
  { name: 'green', start: 63.59, end: 70.18, Comp: S12, whipIn: [1, 0], grade: { tint: [1.0, 1.02, 0.97], sat: 1.12 } },
  { name: 'ricebowl', start: 70.18, end: 74.34, Comp: S13, whipIn: [0, -1], grade: { tint: [1.05, 0.99, 0.9], sat: 1.1 } },
  { name: 'museum', start: 74.34, end: 79.56, Comp: S14, whipIn: [1, 0], grade: { tint: [1.01, 1.0, 0.97] } },
  { name: 'dora', start: 79.56, end: 83.07, Comp: S15, whipIn: [-1, 0], grade: { tint: [1.05, 0.99, 0.9], sat: 1.08 } },
  { name: 'meal', start: 83.07, end: 87.95, Comp: S16, tin: 'flash', grade: { tint: [1.0, 0.97, 0.9], vig: 0.4 } },
];
if (new URLSearchParams(location.search).get('shot') === 'viewer') SHOTS.push({ name: 'viewer', start: 0, end: 1000, Comp: Viewer });
export const FILM_END = 87.95;
