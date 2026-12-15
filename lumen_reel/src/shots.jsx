// Shot list: each shot starts ON a script word's onset frame; ends where the next begins. 33 beats, 2.0-3.3 s each.
import { T, fr, FRAMES } from './timeline.js';
import * as A from './shots_a.jsx';
import * as B from './shots_b.jsx';

const DEF = [
  ['s01', [1, 'Godavari'], A.S01], ['s02', [1, 'oka'], A.S02], ['s03', [1, 'Devudi'], A.S03], ['s04', [2, 'Oka'], A.S04],
  ['s05', [3, '1833'], A.S05], ['s06', [3, 'karuvu', 0], A.S06, { tin: 'flash' }], ['s07', [3, 'Lakshala'], A.S07],
  ['s08', [4, 'Godavari'], A.S08], ['s09', [4, 'kani'], A.S09], ['s10', [4, 'Polalaki'], A.S10],
  ['s11', [5, 'Appudu'], A.S11, { tin: 'flash' }], ['s12', [5, 'Gurram'], A.S12], ['s13', [6, 'Kani'], A.S13], ['s14', [6, 'Isuka', 1], A.S14],
  ['s15', [7, 'Answer'], A.S15], ['s16', [7, 'Karikala'], A.S16], ['s17', [7, 'Isuka'], A.S17],
  ['s18', [8, 'Ade'], B.S18], ['s19', [8, 'Dowleswaram'], B.S19], ['s20', [8, 'Velalla'], B.S20],
  ['s21', [9, 'Chala'], B.S21], ['s22', [9, 'Kani'], B.S22], ['s23', [10, 'anicut'], B.S23, { tin: 'flash' }], ['s24', [10, 'canals'], B.S24],
  ['s25', [11, 'Endipoyina'], B.S25], ['s26', [11, 'Ippudu'], B.S26], ['s27', [11, 'neetitho'], B.S27], ['s28', [12, 'Rice'], B.S28, { tin: 'flash' }],
  ['s29', [13, 'Dowleswaram'], B.S29], ['s30', [13, 'tools'], B.S30], ['s31', [14, 'Raithulu'], B.S31, { tin: 'flash' }],
  ['s32', [15, 'Next'], B.S32], ['s33', [15, 'aa'], B.S33],
];
const WHIPS = [[1, 0], [-1, 0], [0, 1], [0.7, 0.7], [-0.7, 0.7]];
export const SHOTS = DEF.map(([name, cue, Comp, o = {}], i) => {
  const f0 = i === 0 ? 0 : fr(T(...cue));
  return { name, cue, Comp, f0, start: f0 / 30, whip: WHIPS[i % WHIPS.length], filmFrames: FRAMES, ...o };
});
SHOTS.forEach((s, i) => { s.f1 = i + 1 < SHOTS.length ? SHOTS[i + 1].f0 : FRAMES; s.end = s.f1 / 30; });
