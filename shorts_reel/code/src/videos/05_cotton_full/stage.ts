// 05_cotton_full staging (identity timeline, one shot per script line). Every pop / act / expression change is cued on a
// spoken word (W('word')), entrances are springs (motion.ts), and a visual beat lands at least every 2 s.
import {TOTAL, shotAt, T, SHOT_REAL, type V3} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq, type ActName} from '../../engine/chars/rig';
import type {Expr, Who} from '../../engine/chars/charparts';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {noProps, AMMA, PHOTO, DEITY, FARMER0, FARMER1, R, BANK_Z, FIELDS, ANICUT_X, SEA_X, BOWL, KA, MU, MODEL, CASE, PORTRAIT, RIVER, MEAL, type Board, type Props} from './props';
import {MOOD} from './look';
import {popIn, popInOut, clamp} from './motion';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; props: Props};

const at = (shot: string, word: string, n = 1) => Math.round((T(shot, word, n) - SHOT_REAL[shot]) * 30);
type Q = [number, ActName, Expr?][];
const who = (w: Who, p: V3, lf: number, q: Q, o: Partial<PersonP> = {}): PersonP => ({who: w, p, ...seq(lf, q), ...o});
const INKC = '#241726', GOLD = '#f2b234', RED = '#c8432a', CREAM = '#f6e7b4', NAVY = '#1c2a4a', GREEN = '#2f7a4a', WHITE = '#ffffff';
const easeOut3 = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const lerpV = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const B = (id: string, lines: [string, number, string?][], p: V3, w: number, h: number, k: number, o: Partial<Board> = {}): Board => ({id, lines, p, w, h, k, bg: CREAM, border: INKC, ...o});

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, n = s.name, P: PersonP[] = [], pr = noProps(), Bd: Board[] = pr.boards, cx: NonNullable<Props['cx']> = {};
  pr.cx = cx;
  const W = (w: string, k = 1) => at(n, w, k);
  pr.cool = MOOD(f);
  const bank = (x: number, dz = 0): V3 => [x, 0, BANK_Z + dz];
  switch (n) {
    // ================= ROOM =================
    case 'hook': {
      pr.set = 'room'; pr.diyas = [0, 0, 0]; pr.halo = 0;
      pr.shrine = popIn(lf, -4, 14); pr.deity = popIn(lf, W('jillallo'), 14); pr.kalash = popIn(lf, W('chala'), 12); pr.rangoli = popIn(lf, W('intlo,'), 14);
      pr.photo = popIn(lf, W('British'), 14); pr.photoGlow = 0.6 * popIn(lf, W('photo'), 12);
      pr.diyas = [popIn(lf, W('pooja'), 10), popIn(lf, W('pooja') + 4, 10), popIn(lf, W('pooja') + 8, 10)];
      pr.garland = popIn(lf, W('untundi.'), 14); pr.halo = popIn(lf, W('Devudi'), 14);
      P.push(who('amma', AMMA, lf, [[0, 'idle', 'happy'], [W('chala'), 'present', 'happy'], [W('British'), 'point', 'proud'], [W('Devudi'), 'proud', 'closed']],
        {gaze: lf < W('chala') ? DEITY : lf < W('British') ? 'cam' : lf < W('Devudi') ? PHOTO : DEITY, pointUp: true}));
      break; }
    case 'why': {
      pr.set = 'room'; pr.open = false; pr.photoGlow = 0.8 * popIn(lf, W('Britisher'), 12) + 0.4 * popIn(lf, W('gauravam'), 12); pr.shake = popIn(lf, W('enti?'), 20);
      Bd.push({id: 'q', lines: [['?', 1, INKC]], p: [PHOTO[0] + 0.62, 2.45, PHOTO[2] + 0.45], w: 0.42, h: 0.42, k: popIn(lf, W('Enduku?'), 12), bg: GOLD, border: INKC, roll: -0.1});
      const arrive = 40, u = easeOut3(lf / arrive);
      P.push(who('amma', AMMA, lf, [[0, 'proud', 'closed'], [W('Enduku?'), 'think', 'worried'], [W('enti?'), 'shrug', 'surprised']], {gaze: lf < W('Enduku?') ? DEITY : lf < W('gauravam') ? 'cam' : PHOTO}));
      P.push(who('raithu', lerpV(FARMER0, FARMER1, u), lf, [[0, 'walk', 'neutral'], [arrive, 'lookSide', 'worried'], [W('enti?'), 'shrug', 'shock']], {gaze: lf < W('Britisher') ? PHOTO : 'cam', view: 'auto'}));
      break; }
    case 'dora': {
      pr.set = 'room'; pr.photoGlow = 0.5 + 0.5 * popIn(lf, W('Cotton'), 12); pr.shake = popIn(lf, W('Dora"'), 18);
      Bd.push(B('dora', [['"COTTON DORA"', 1, RED]], [PHOTO[0] + 0.1, 2.62, PHOTO[2] + 0.5], 1.5, 0.36, popIn(lf, W('Cotton'), 12), {roll: 0.04}));
      P.push(who('elder', [R[0] + 0.15, 0, R[2] - 1.0], lf, [[0, 'idle', 'happy'], [W('Raithulu'), 'proud', 'closed']], {gaze: PHOTO}));
      P.push(who('raithu', [R[0] + 1.55, 0, R[2] - 0.75], lf, [[0, 'idle', 'happy'], [W('aayanni'), 'proud', 'closed'], [W('pilustharu.'), 'present', 'proud']], {gaze: lf < W('pilustharu.') ? PHOTO : 'cam'}));
      P.push(who('amma', AMMA, lf, [[0, 'proud', 'happy'], [W('ani'), 'present', 'happy']], {gaze: lf < W('ani') ? PHOTO : 'cam'}));
      break; }
    case 'meal': {
      pr.set = 'room'; pr.meal = popIn(lf, W('annam'), 14); pr.photoGlow = 0.3 + 0.7 * popIn(lf, W('Cotton'), 12); pr.shake = popIn(lf, W('kastam'), 18);
      cx.amma = {hold: 'rice'}; cx.child = {hold: 'rice'};
      P.push(who('amma', [MEAL[0] - 1.3, 0, MEAL[2] + 0.5], lf, [[0, 'present', 'happy'], [W('gurthupettukondi...'), 'talk', 'proud'], [W('Cotton'), 'proud', 'closed']], {gaze: lf < W('Cotton') ? 'cam' : PHOTO}));
      P.push(who('child', [MEAL[0] + 0.4, 0, MEAL[2] + 0.9], lf, [[0, 'idle', 'happy'], [W('tinetappudu'), 'cheer', 'grin'], [W('konchem'), 'idle', 'happy']], {gaze: 'cam'}));
      P.push(who('raithu', [MEAL[0] + 1.5, 0, MEAL[2] + 0.4], lf, [[0, 'idle', 'happy'], [W('Cotton'), 'point', 'proud']], {gaze: PHOTO, pointUp: true}));
      break; }
    // ================= WORLD: famine, river, Cotton =================
    case 'famine': {
      pr.set = 'world'; pr.green = 0; pr.water = 0.55; pr.dead = popIn(lf, W('karuvu'), 16);
      Bd.push(B('1833', [['1833', 1, RED]], [-1.6, 2.7, BANK_Z + 1.4], 1.3, 0.5, popInOut(lf, W('1833'), W('Dokkala') - 4, 14), {roll: -0.05}));
      Bd.push(B('dk', [['DOKKALA KARUVU', 1, WHITE]], [-0.6, 2.75, BANK_Z + 1.4], 2.4, 0.45, popInOut(lf, W('Dokkala'), W('Lakshala') - 4, 14), {bg: RED, border: INKC}));
      Bd.push(B('lk', [['LAKSHALA MANDI', 0.8, CREAM], ['AAKALITHO...', 0.7, GOLD]], [-0.6, 2.75, BANK_Z + 1.4], 2.2, 0.7, popIn(lf, W('Lakshala'), 14), {bg: NAVY, border: CREAM}));
      cx.famineW = {tears: lf >= W('Lakshala')};
      P.push(who('famine', bank(-1.6, 1.5), lf, [[0, 'tired', 'sad'], [W('chanipoyaru.'), 'slump', 'sad']], {gaze: 'cam'}));
      P.push(who('famineW', bank(-0.5, 1.8), lf, [[0, 'idle', 'worried'], [W('coast'), 'think', 'sad'], [W('Lakshala'), 'tired', 'sad']], {gaze: [-1.6, 1.2, BANK_Z + 1.5]}));
      P.push(who('child', bank(0.35, 2.0), lf, [[0, 'idle', 'sad'], [W('Andhra'), 'slump', 'worried'], [W('bhayankaramaina'), 'idle', 'sad']], {gaze: [-0.5, 1.2, BANK_Z + 1.8]}));
      P.push(who('elder', bank(1.5, 1.6), lf, [[0, 'idle', 'worried'], [W('karuvu'), 'tired', 'sad']], {gaze: [0, 0.2, 14]}));
      break; }
    case 'river': {
      pr.set = 'world'; pr.green = 0; pr.dead = 0.5; pr.water = 1; pr.flow = popIn(lf, W('pravahisthundi...'), 18); pr.sea = popIn(lf, W('samudram'), 14);
      Bd.push(B('sam', [['SAMUDRAM LOKI', 1, WHITE], ['→ →', 0.8, GOLD]], [SEA_X - 6, 2.4, 3.0], 3.0, 1.0, popIn(lf, W('samudram'), 14), {bg: '#2f7fb0', border: WHITE}));
      Bd.push(B('chk', [['OKKA CHUKKA', 0.9, INKC], ['KOODA LEDU!', 0.9, RED]], [5.2, 2.5, FIELDS.z0 + 2.2], 1.9, 0.75, popIn(lf, W('chukka'), 12), {roll: 0.06}));
      P.push(who('raithu', [6.4, 0, FIELDS.z0 + 1.8], lf, [[0, 'idle', 'neutral'], [W('neeru'), 'lookSide', 'worried'], [W('antha'), 'think', 'worried'], [W('Polalaki'), 'shrug', 'sad'], [W('raaledu.'), 'tired', 'worried']], {gaze: lf < W('Polalaki') ? [12, 0, 2] : 'cam'}));
      break; }
    case 'cotton': {
      pr.set = 'world'; pr.green = 0; pr.dead = 0.3; pr.water = 1; pr.flow = 0.6;
      const ride = W('vacharu') - 6, stop = W('survey'), x0 = -16, x1 = -3.5;
      const u = easeOut3((lf - ride) / Math.max(1, stop - ride)), hx = x0 + (x1 - x0) * clamp(u);
      const moving = lf < stop - 3;
      pr.horse = {p: [hx, 0, BANK_Z], ry: 0, walk: moving ? lf * 0.35 : 0};
      Bd.push(B('sac', [['SIR ARTHUR COTTON', 0.9, CREAM], ['1803 - 1899', 0.6, GOLD]], [hx + 0.2, 3.15, BANK_Z + 0.3], 2.4, 0.7, popIn(lf, W('Sir'), 14), {bg: NAVY, border: GOLD}));
      if (lf < stop + 4) { cx.cotton = {y: 0.62}; P.push(who('cotton', [hx - 0.05, 0, BANK_Z + 0.02], lf, [[0, 'idle', 'proud'], [W('nadi'), 'point', 'happy']], {gaze: [hx + 4, 0, 2], pointUp: false})); }
      else { cx.cotton = {hold: 'staff'}; P.push(who('cotton', [x1 + 0.9, 0, BANK_Z + 1.0], lf, [[0, 'eureka', 'proud'], [stop + 14, 'think', 'smug']], {gaze: [x1 + 3, 0, 2]})); }
      break; }
    case 'sand': {
      pr.set = 'world'; pr.green = 0; pr.dead = 0.3; pr.water = 1 - 0.85 * popIn(lf, W('adugu'), 22); pr.flow = 0.3;
      Bd.push(B('isk', [['ISUKA!', 1, INKC]], [-2.2, 1.9, 2.4], 1.2, 0.45, popIn(lf, W('isuka.'), 12), {bg: GOLD, roll: -0.08}));
      Bd.push(B('ela', [['ANICUT ELA?', 1, WHITE]], [-0.4, 2.5, 2.8], 2.0, 0.45, popIn(lf, W('ela'), 12), {bg: RED}));
      cx.cotton = {y: -0.28 + 0.28 * (1 - popIn(lf, W('adugu'), 22)), hold: 'staff'};
      P.push(who('cotton', [-2.0, 0, 2.3], lf, [[0, 'idle', 'neutral'], [W('problem'), 'think', 'worried'], [W('Isuka', 2), 'shrug', 'surprised'], [W('kadataru?'), 'think', 'worried']], {gaze: lf < W('Isuka', 2) ? [-2, -0.4, 2.3] : 'cam'}));
      P.push(who('raithu', bank(0.8, 0.2), lf, [[0, 'idle', 'worried'], [W('ela'), 'shrug', 'worried']], {gaze: [-2, 1, 2.3]}));
      break; }
    // ================= KALLANAI =================
    case 'kallanai': {
      pr.set = 'kallanai';
      const kx = (x: number): V3 => [KA[0] + x, 0, BANK_Z + 0.4];
      Bd.push(B('tn', [['TAMIL NADU', 1, CREAM]], [KA[0] - 2.6, 2.7, BANK_Z + 0.6], 1.9, 0.42, popInOut(lf, W('Tamil'), W('Karikala') - 4, 12), {bg: GREEN, border: CREAM}));
      Bd.push(B('kc', [['KARIKALA CHOLA', 0.9, INKC], ['2,000 YEARS OLD', 0.7, RED]], [KA[0] - 2.4, 2.8, BANK_Z + 0.6], 2.3, 0.7, popInOut(lf, W('Karikala'), W('Kallanai.') - 4, 12), {bg: GOLD}));
      Bd.push(B('kn', [['KALLANAI', 1, CREAM], ['ISUKA MEEDA ✓', 0.6, GOLD]], [KA[0] + 0.2, 2.6, 1.4], 2.6, 0.8, popIn(lf, W('Kallanai.'), 14), {bg: NAVY, border: GOLD}));
      P.push(who('cotton', kx(-0.4), lf, [[0, 'walk', 'happy'], [20, 'eureka', 'grin'], [W('Karikala'), 'present', 'proud'], [W('kattina'), 'think', 'smug'], [W('years'), 'present', 'happy'], [W('Isuka'), 'think', 'surprised'], [W('kuda'), 'cheer', 'grin'], [W('nilabadi'), 'point', 'happy']], {gaze: lf < W('nilabadi') ? 'cam' : [KA[0], 0, 2], pointUp: false}));
      cx.cotton = {hold: lf >= W('nilabadi') ? undefined : 'paper'};
      break; }
    // ================= WORLD: building the anicut =================
    case 'build': {
      pr.set = 'world'; pr.green = 0; pr.dead = 0; pr.water = 0.7; pr.flow = 0.3; pr.site = popIn(lf, W('pani'), 16);
      pr.anicut = 0.5 * clamp((lf - W('start')) / Math.max(1, s.len - W('start')));
      Bd.push(B('1847', [['1847', 1, RED], ['DOWLESWARAM', 0.55, INKC]], [ANICUT_X + 1.4, 2.8, BANK_Z + 0.4], 1.8, 0.8, popInOut(lf, W('1847'), W('Velalla') - 4, 14)));
      Bd.push(B('rs', [['RAALLU + SUNNAM', 0.9, INKC]], [ANICUT_X + 4.6, 2.2, BANK_Z + 1.4], 2.2, 0.42, popIn(lf, W('raallu,'), 12), {bg: GOLD, roll: 0.05}));
      P.push(who('cotton', [ANICUT_X + 2.3, 0, BANK_Z + 1.2], lf, [[0, 'idle', 'proud'], [W('technique'), 'point', 'happy'], [W('Velalla'), 'present', 'proud']], {gaze: [ANICUT_X, 0, 2]}));
      // workers: a line carrying stones on their heads along the bank to the weir (loop)
      const crew: Who[] = ['worker', 'worker2', 'worker3', 'worker4'];
      crew.forEach((c, i) => { const k = popIn(lf, W('kooleelu,') - 6 + i * 3, 12); if (k < 0.02) return;
        const u = ((lf * 0.012 + i * 0.25) % 1), x = ANICUT_X + 9 - u * 7.5;
        cx[c] = {hold: 'stone', walk: true}; P.push(who(c, [x, 0, BANK_Z + 0.2 + (i % 2) * 0.5], lf, [[0, 'walk', i % 2 ? 'tired' : 'neutral']], {act: 'push', expr: i % 2 ? 'tired' : 'neutral', view: 'auto'})); });
      break; }
    case 'officers': {
      pr.set = 'world'; pr.green = 0; pr.water = 0.7; pr.flow = 0.3; pr.site = 1; pr.anicut = 0.5 + 0.25 * clamp(lf / s.len);
      Bd.push(B('waste', [['"IDI DABBU', 0.9, WHITE], ['WASTE!"', 1, GOLD]], [ANICUT_X + 6.6, 2.75, BANK_Z + 1.2], 1.7, 0.75, popIn(lf, W('"idi'), 12), {bg: RED, roll: -0.06}));
      cx.officer = {hold: 'paper'};
      P.push(who('officer', [ANICUT_X + 6.0, 0, BANK_Z + 1.5], lf, [[0, 'cross', 'angry'], [W('"idi'), 'point', 'angry'], [W('annaru.'), 'cross', 'smug']], {gaze: [ANICUT_X + 3.4, 1, BANK_Z + 1.6]}));
      P.push(who('officer2', [ANICUT_X + 7.1, 0, BANK_Z + 1.2], lf, [[0, 'idle', 'smug'], [W('dabbu'), 'shrug', 'angry']], {gaze: [ANICUT_X + 3.4, 1, BANK_Z + 1.6]}));
      P.push(who('cotton', [ANICUT_X + 2.3, 0, BANK_Z + 1.2], lf, [[0, 'idle', 'worried'], [W('Kani'), 'flex', 'proud'], [W('aagaledu.'), 'point', 'smug']], {gaze: lf < W('Kani') ? [ANICUT_X + 6, 1, BANK_Z + 1.5] : [ANICUT_X, 0, 2]}));
      break; }
    case 'ready': {
      pr.set = 'world'; pr.green = 0; pr.site = 1 - popIn(lf, W('ready.'), 14); pr.water = 1; pr.flow = 0.7;
      pr.anicut = 0.75 + 0.25 * popIn(lf, W('anicut'), 14); pr.foam = popIn(lf, W('ready.'), 16);
      pr.canal = clamp((lf - W('canals')) / Math.max(1, W('parugettindi.') + 20 - W('canals')));
      Bd.push(B('1852', [['1852', 1, GREEN], ['ANICUT READY ✓', 0.6, INKC]], [ANICUT_X + 1.2, 2.8, BANK_Z + 0.4], 2.0, 0.8, popIn(lf, W('1852'), 14)));
      P.push(who('cotton', [ANICUT_X + 2.3, 0, BANK_Z + 1.2], lf, [[0, 'idle', 'proud'], [W('ready.'), 'cheer', 'grin'], [W('canals'), 'point', 'happy']], {gaze: lf < W('canals') ? 'cam' : [6, 0, FIELDS.z0]}));
      P.push(who('worker', [ANICUT_X + 5.0, 0, BANK_Z + 1.0], lf, [[0, 'idle', 'happy'], [W('ready.') + 3, 'cheer', 'grin']], {gaze: 'cam'}));
      P.push(who('worker3', [ANICUT_X + 1.8, 0, BANK_Z + 0.9], lf, [[0, 'idle', 'happy'], [W('ready.') + 6, 'cheer', 'grin']], {gaze: 'cam'}));
      break; }
    case 'green': {
      pr.set = 'world'; pr.water = 1; pr.flow = 0.5; pr.anicut = 1; pr.foam = 1; pr.canal = 1;
      pr.green = clamp((lf - W('pachani')) / 45);
      Bd.push(B('10l', [['10 LAKH', 1, GREEN], ['EKARALU', 0.8, INKC]], [1.0, 2.6, FIELDS.z0 + 2.4], 1.7, 0.8, popIn(lf, W('10'), 14), {roll: -0.04}));
      P.push(who('raithu', [2.0, 0, FIELDS.z0 + 2.0], lf, [[0, 'idle', 'worried'], [W('pachani'), 'shrug', 'surprised'], [W('maarindi.'), 'cheer', 'grin']], {gaze: lf < W('maarindi.') ? [2, 0, FIELDS.z0 + 6] : 'cam'}));
      P.push(who('amma', [3.3, 0, FIELDS.z0 + 2.3], lf, [[0, 'idle', 'neutral'], [W('vari'), 'present', 'happy'], [W('pandutunnayi.'), 'cheer', 'grin']], {gaze: 'cam'}));
      break; }
    case 'ricebowl': {
      pr.set = 'world'; pr.water = 1; pr.flow = 0.5; pr.anicut = 1; pr.foam = 1; pr.canal = 1; pr.green = 1; pr.bowl = popIn(lf, W('"Rice'), 16);
      Bd.push(B('rb', [['RICE BOWL', 1, RED], ['OF ANDHRA PRADESH', 0.55, INKC]], [BOWL[0], 4.4, BOWL[2] + 0.5], 2.8, 1.0, popIn(lf, W('Bowl'), 14), {bg: GOLD}));
      P.push(who('raithu', [BOWL[0] - 2.4, 0, BOWL[2] + 1.6], lf, [[0, 'idle', 'happy'], [W('"Rice'), 'cheer', 'grin']], {gaze: [BOWL[0], 2, BOWL[2]]}));
      P.push(who('amma', [BOWL[0] + 2.4, 0, BOWL[2] + 1.6], lf, [[0, 'idle', 'happy'], [W('Andhra'), 'present', 'proud']], {gaze: 'cam'}));
      P.push(who('child', [BOWL[0] + 1.3, 0, BOWL[2] + 2.4], lf, [[0, 'idle', 'surprised'], [W('Bowl'), 'cheer', 'grin']], {gaze: [BOWL[0], 2, BOWL[2]]}));
      break; }
    // ================= MUSEUM =================
    case 'museum': {
      pr.set = 'museum'; pr.tools = popIn(lf, W('tools,'), 14); pr.model = popIn(lf, W('model'), 16);
      Bd.push(B('mus', [['SIR ARTHUR COTTON', 0.7, CREAM], ['MUSEUM', 1, GOLD]], [MU[0] - 1.2, 2.75, MU[2] - 2.95], 2.6, 0.8, popIn(lf, W('Museum'), 14), {bg: NAVY, border: GOLD, ry: 0}));
      P.push(who('child', [MU[0] + 0.7, 0, MU[2] + 0.9], lf, [[0, 'idle', 'surprised'], [W('tools,'), 'point', 'happy'], [W('chudochu.'), 'cheer', 'grin']], {gaze: lf < W('model') ? CASE : MODEL}));
      P.push(who('raithu', [MU[0] - 0.6, 0, MU[2] + 1.3], lf, [[0, 'idle', 'happy'], [W('aayana'), 'present', 'proud']], {gaze: lf < W('aayana') ? PORTRAIT : 'cam'}));
      break; }
  }
  void RIVER; void ANICUT_X;
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 9, nStoryCars: 0, props: pr};
}
