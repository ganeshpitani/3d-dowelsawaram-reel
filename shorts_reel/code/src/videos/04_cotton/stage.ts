// 04_cotton staging (identity timeline): amma at her pooja shelf with Cotton's photo beside the deity; the twist brings
// the raithu in from the courtyard door. Every entrance is a spring (motion.ts); a visual beat lands at least every 2 s.
import {TOTAL, shotAt, T, SHOT_REAL, type V3} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq, type ActName} from '../../engine/chars/rig';
import type {Expr, Who} from '../../engine/chars/charparts';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {noProps, AMMA, PHOTO, DEITY, FARMER0, FARMER1, type Board, type Props} from './props';
import {MOOD} from './look';
import {popIn, clamp} from './motion';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; props: Props};

const at = (shot: string, word: string, n = 1) => Math.round((T(shot, word, n) - SHOT_REAL[shot]) * 30);
type Q = [number, ActName, Expr?][];
const who = (w: Who, p: V3, lf: number, q: Q, o: Partial<PersonP> = {}): PersonP => ({who: w, p, ...seq(lf, q), ...o});
const INKC = '#241726', GOLD = '#f2b234';
const easeOut3 = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, n = s.name, P: PersonP[] = [], pr = noProps(), Bd: Board[] = pr.boards;
  const W = (w: string, k = 1) => at(n, w, k);
  pr.cool = MOOD(f);
  switch (n) {
    case 'hook': {
      // the room builds on the opening words: shelf, deity, kalash, rangoli
      pr.shrine = popIn(lf, -4, 14); pr.deity = popIn(lf, W('jillallo'), 14); pr.kalash = popIn(lf, W('chala'), 12);
      pr.rangoli = popIn(lf, W('intlo,'), 14); pr.photo = 0; pr.garland = 0;
      P.push(who('amma', AMMA, lf, [[0, 'idle', 'happy'], [W('chala'), 'present', 'happy']], {gaze: lf < W('chala') ? DEITY : 'cam'}));
      break; }
    case 'pooja': {
      pr.photo = popIn(lf, W('British'), 14); pr.photoGlow = 0.6 * popIn(lf, W('photo'), 12);
      pr.diyas = [popIn(lf, W('pooja'), 10), popIn(lf, W('pooja') + 4, 10), popIn(lf, W('pooja') + 8, 10)];
      pr.garland = popIn(lf, W('untundi.'), 14); pr.halo = popIn(lf, W('Devudi'), 14);
      P.push(who('amma', AMMA, lf, [[0, 'point', 'proud'], [W('Devudi'), 'proud', 'closed']],
        {gaze: lf < W('Devudi') ? PHOTO : DEITY, pointUp: true}));
      break; }
    case 'twist': {
      pr.diyas = [1, 1, 1]; pr.halo = 1; pr.open = true;
      pr.photoGlow = 0.8 * popIn(lf, W('Britisher'), 12) + 0.4 * popIn(lf, W('gauravam'), 12);
      pr.shake = popIn(lf, W('enti?'), 20);
      Bd.push({id: 'q', lines: [['?', 1, INKC]], p: [PHOTO[0] + 0.62, 2.45, PHOTO[2] + 0.45], w: 0.42, h: 0.42, k: popIn(lf, W('Enduku?'), 12), bg: GOLD, border: INKC, roll: -0.1});
      // the farmer walks in from the courtyard door and stops beside the shelf
      const arrive = 40, u = easeOut3(lf / arrive);
      const fp: V3 = [FARMER0[0] + (FARMER1[0] - FARMER0[0]) * u, 0, FARMER0[2] + (FARMER1[2] - FARMER0[2]) * u];
      P.push(who('amma', AMMA, lf, [[0, 'idle', 'closed'], [W('Enduku?'), 'think', 'worried'], [W('enti?'), 'shrug', 'surprised']],
        {gaze: lf < W('Enduku?') ? DEITY : lf < W('gauravam') ? 'cam' : PHOTO}));
      P.push(who('raithu', fp, lf, [[0, 'walk', 'neutral'], [arrive, 'lookSide', 'worried'], [W('enti?'), 'shrug', 'shock']],
        {gaze: lf < W('Britisher') ? PHOTO : 'cam', view: 'auto'}));
      break; }
  }
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 9, nStoryCars: 0, props: pr};
}
