// King Kullen staging: who / what is where per frame (identity timeline: staging frame = real frame).
// Every prop entrance is a spring (motion.ts popIn); a new visual beat lands at least every 2 s inside each shot.
import {TOTAL, shotAt, T, SHOT_REAL, type V3} from '../../engine/core/clock';
import {autoGaze, pathAt, carOn, type Key} from '../../engine/core/staging';
import {PersonP, seq, type ActName} from '../../engine/chars/rig';
import type {Expr, Who} from '../../engine/chars/charparts';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {noProps, GX, type Board, type Props} from './props';
import {popIn, popInOut, spring} from './motion';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; props: Props};

/** local frame (in shot) where the n-th `word` of the shot starts */
const at = (shot: string, word: string, n = 1) => Math.round((T(shot, word, n) - SHOT_REAL[shot]) * 30);
const B = (id: string, lines: [string, number, string?][], p: V3, w: number, h: number, k: number, o: Partial<Board> = {}): Board => ({id, lines, p, w, h, k, ...o});
const RED = '#b2391f', CREAM = '#f6e7b4', INKC = '#241726', TEAL = '#27493f', GOLD = '#e9b64a';
type Q = [number, ActName, Expr?][];
const who = (w: Who, p: V3, lf: number, q: Q, o: Partial<PersonP> = {}): PersonP => ({who: w, p, ...seq(lf, q), ...o});
const walker = (w: Who, keys: Key[], lf: number, q: Q, o: Partial<PersonP> = {}): PersonP => { const [x, z] = pathAt(keys, lf); const moving = lf > keys[0][0] && lf < keys[keys.length - 1][0];
  return {who: w, p: [x, 0, z], ...seq(lf, q), ...(moving ? {act: o.act ?? 'walk', from: undefined, k: 1} : {}), ...o}; };

// ---------- shared pieces ----------
/** six pages of the letter pinned on the workshop pegboard (pop one by one from frame f0) */
const pages = (lf: number, f0: number, all = false): Board[] => Array.from({length: 6}, (_, i) => B('page' + i, [['PAGE', 0.7, INKC], [String(i + 1), 1.6, RED]],
  [10.45 + (i % 3) * 0.48, 2.05 - Math.floor(i / 3) * 0.55, -1.38], 0.4, 0.5, all ? 1 : popIn(lf, f0 + i * 4, 18), {paper: true, roll: ((i * 37) % 7 - 3) * 0.03}));
const noReply = (k: number) => B('noreply', [['NO REPLY', 1, RED]], [10.93, 1.82, -1.3], 1.25, 0.42, k, {bg: '#fbf6ea', border: RED, roll: -0.18});
const kingSign = (k: number) => B('kksign', [['KING KULLEN', 1.6, CREAM], ['GROCERY · MEATS · EVERYTHING', 0.55, GOLD]], [GX, 4.62, 0.2], 5.2, 1.3, k, {bg: TEAL, border: RED, inner: GOLD});
/** parked cars on the street in front of the grocery (static) */
const streetCars = (): CarP[] => [{p: [6.75, 0, 9.45], ry: Math.PI, col: '#2f4f6a'}, {p: [-6.75, 0, 9.45], ry: Math.PI, col: '#a8443a'}, {p: [11.25, 0, 9.45], ry: Math.PI, col: '#c9a24a'}];

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, n = s.name, P: PersonP[] = [], K: CarP[] = [], C: CartP[] = [], pr = noProps(), Bd = pr.boards;
  const W = (w: string, k = 1) => at(n, w, k);
  switch (n) {
    // ================= WORKSHOP: the letter =================
    case 'hook': {
      P.push(who('goldman', [12.4, 0, 0.0], lf, [[0, 'think', 'neutral'], [W('cheap'), 'eureka', 'grin'], [W('six') - 4, 'point', 'happy'], [W('evaru'), 'idle', 'worried'], [W('ivvaledu.'), 'slump', 'sad']], {gaze: lf < W('six') - 4 ? 'cam' : lf < W('evaru') ? [10.93, 1.8, -1.4] : 'cam', pointUp: false, dir: -1}));
      Bd.push(...pages(lf, W('six')), noReply(popIn(lf, W('ivvaledu.'), 16)));
      Bd.push(B('boss', [['TO:', 0.6, INKC], ['THE BOSS', 1, RED]], [10.93, 1.08, -1.36], 0.7, 0.32, popIn(lf, W('boss'), 16), {paper: true, roll: 0.05}));
      break; }
    case 'promise': {
      P.push(who('goldman', [12.4, 0, 0.0], lf, [[0, 'present', 'happy'], [W('ten'), 'cheer', 'grin'], [W('promise'), 'proud', 'smug']], {gaze: 'cam'}));
      Bd.push(...pages(lf, 0, true), B('x10', [['SALES', 0.8, CREAM], ['× 10', 1.6, GOLD]], [11.5, 0, 0.25], 0.9, 0.7, popIn(lf, W('ten'), 18), {post: 0.75, bg: RED, border: CREAM}));
      break; }
    case 'reply': {
      const d = lf < 10 ? 1 : lf < 18 ? 9 : lf < 26 ? 20 : 30;
      P.push(who('goldman', [12.4, 0, 0.0], lf, [[0, 'lookSide', 'worried'], [W('Ledu.'), 'slump', 'sad']], {gaze: lf < W('Ledu.') ? [10.05, 1.7, 0.7] : 'cam', dir: -1}));
      Bd.push(...pages(lf, 0, true), noReply(1), B('cal', undefined, [10.05, 1.7, 0.7], 0.5, 0.62, 0.92 + 0.08 * spring(((lf % 8) + 1) / 8), {cal: d, ry: Math.PI / 2}));
      break; }
    case 'end': {
      P.push(who('goldman', [12.4, 0, 0.0], lf, [[0, 'cross', 'smug'], [W('reply'), 'shrug', 'smirk'], [W('Kaani'), 'proud', 'proud'], [W('stores'), 'present', 'happy'], [W('thousands'), 'wink', 'wink']], {gaze: lf < W('Kaani') ? [10.93, 1.8, -1.4] : 'cam', dir: -1}));
      Bd.push(...pages(lf, 0, true), noReply(1), B('today', [['TODAY', 0.7, CREAM], ['THOUSANDS', 1.1, GOLD], ['OF STORES', 0.8, CREAM]], [11.5, 0, 0.25], 0.9, 0.75, popIn(lf, W('ivvala,'), 18), {post: 0.75, bg: TEAL, border: GOLD}));
      break; }
    // ================= STREET in front of the grocery =================
    case 'intro': {
      K.push(...streetCars());
      P.push(who('goldman', [0.9, 0, 6.3], lf, [[0, 'proud', 'proud'], [W('ninety-four'), 'present', 'happy'], [W('chinna'), 'shrug', 'smirk'], [W('stores') + 6, 'proud', 'happy']], {gaze: lf < W('ninety-four') || lf > W('chinna') ? 'cam' : [-0.8, 1.2, 6.6]}));
      Bd.push(B('94', [['KROGER', 0.6, CREAM], ['94', 1.6, GOLD], ['SMALL STORES', 0.55, CREAM]], [-0.75, 0, 6.6], 0.9, 0.8, popIn(lf, W('ninety-four'), 18), {post: 0.9, bg: TEAL, border: GOLD, ry: 0.25}));
      P.push(walker('shopper', [[0, 6, 4.9], [120, -4, 4.9]], lf, [[0, 'walk', 'neutral']], {basket: true, bg: true}));
      break; }
    case 'road': {
      K.push({p: [-6.75, 0, 9.45], ry: Math.PI, col: '#a8443a'}, {p: [11.25, 0, 9.45], ry: Math.PI, col: '#c9a24a'});
      K.push(carOn([[W('Parking') - 34, 26, 11.7], [W('Parking') + 12, 9.5, 11.7], [W('Parking') + 34, 5.6, 9.45]], lf, '#3f6a4a'));
      P.push(who('goldman', [-0.9, 0, 6.5], lf, [[0, 'point', 'happy'], [W('rent'), 'present', 'smug'], [W('Parking'), 'point', 'grin'], [W('pettandi.', 2) , 'cheer', 'grin']], {gaze: 'cam', dir: 1}));
      Bd.push(B('rent', [['LOW', 1, CREAM], ['RENT', 1, GOLD]], [0.5, 0, 7.0], 0.75, 0.6, popIn(lf, W('rent'), 18), {post: 0.85, bg: RED, border: CREAM, ry: -0.2}));
      Bd.push(B('park', [['FREE', 0.8, INKC], ['PARKING', 1, RED]], [1.75, 0, 7.4], 0.95, 0.55, popIn(lf, W('Parking'), 18), {post: 1.1, bg: CREAM, border: RED, ry: -0.3}));
      Bd.push(B('away', [['← MAIN ROAD', 1, CREAM]], [-2.7, 0, 7.2], 1.1, 0.32, popIn(lf, W('Main'), 18), {post: 1.2, bg: INKC, border: CREAM, ry: 0.25}));
      break; }
    case 'quit': {
      K.push({p: [-11.25, 0, 9.45], ry: Math.PI, col: '#a8443a'});
      const kk: Key[] = [[0, 4.6, 6.2], [Math.round(s.len), -2.4, 6.2]];
      P.push(walker('goldman', kk, lf, [[0, 'walk', 'proud']], {basket: true}));
      P.push(walker('youngwoman', kk.map(([fr, x, z]) => [fr, x + 0.75, z + 0.45] as Key), lf, [[0, 'walk', 'worried']]));
      P.push(walker('kid', kk.map(([fr, x, z]) => [fr, x + 1.0, z + 0.1] as Key), lf, [[0, 'walk', 'happy']]));
      Bd.push(B('ny', [['NEW YORK', 1, CREAM], ['← 900 MILES', 0.7, GOLD]], [-3.3, 0, 7.4], 1.1, 0.55, popIn(lf, W('New'), 18), {post: 1.15, bg: TEAL, border: CREAM, ry: 0.2}));
      Bd.push(B('quitjob', [['I QUIT!', 1, CREAM]], [3.0, 1.2 + 0.25 * spring((lf - W('job')) / 20), 6.0], 0.8, 0.3, popInOut(lf, W('job'), W('family'), 14), {bg: RED, border: CREAM, paper: false}));
      break; }
    case 'why': {
      K.push(...streetCars());
      const cars = W('cars');
      K.push(carOn([[cars - 30, -30, 11.7], [cars + 60, 30, 11.7]], lf, '#5a3a5a', 0), carOn([[cars - 12, 34, 14.4], [cars + 70, -26, 14.4]], lf, '#c8432a'));
      P.push(who('woman', [0.6, 0, 6.4], lf, [[0, 'slump', 'sad'], [W('paisa'), 'present', 'worried'], [cars, 'point', 'happy']], {gaze: lf < cars ? [0.6, 1.2, 7.4] : [0, 1, 13]}));
      P.push(who('man', [-1.0, 0, 6.6], lf, [[0, 'tired', 'tired'], [cars, 'lookSide', 'surprised']], {gaze: lf < cars ? 'cam' : [0, 1, 13]}));
      Bd.push(B('dep', [['1930', 0.8, CREAM], ['GREAT', 1, GOLD], ['DEPRESSION', 0.8, CREAM]], [-1.9, 0, 6.9], 1.0, 0.8, popIn(lf, W('Great'), 18), {post: 0.9, bg: INKC, border: RED, ry: 0.25}));
      pr.coins.push(...[0, 1, 2].map((i) => ({p: [0.98 + i * 0.17, 0.72 + i * 0.12 + 0.03 * Math.sin(lf * 0.2 + i), 6.6] as V3, k: popIn(lf, W('paisa') + i * 5, 14), spin: lf * 0.15 + i})));
      P.push(walker('rancher', [[0, -7, 19.2], [Math.round(s.len), 1, 19.2]], lf, [[0, 'walk', 'neutral']], {bg: true}));
      break; }
    case 'stats': {
      K.push(...streetCars());
      K.push(carOn([[0, -34, 14.4], [Math.round(s.len), 26, 14.4]], lf, '#2a5f9a', 0), carOn([[0, 30, 11.7], [Math.round(s.len), -24, 11.7]], lf, '#f2b234'));
      Bd.push(B('s34', [['1934', 0.8, CREAM], ['94', 1.4, GOLD], ['SUPERMARKETS', 0.6, CREAM]], [-0.65, 0, 6.7], 1.0, 0.85, popIn(lf, W('Nineteen'), 18), {post: 0.9, bg: TEAL, border: GOLD, ry: 0.15}));
      Bd.push(B('s50', [['1950', 0.8, CREAM], ['15,000+', 1.4, GOLD], ['SUPERMARKETS', 0.6, CREAM]], [0.75, 0, 6.75], 1.15, 0.95, popIn(lf, W('fifty'), 18), {post: 0.9, bg: RED, border: GOLD, ry: -0.15}));
      P.push(walker('shopper', [[0, 5.5, 5.75], [Math.round(s.len), -3.5, 5.75]], lf, [[0, 'walk', 'happy']], {basket: true}));
      P.push(walker('grandma', [[0, -4.5, 5.1], [Math.round(s.len), 3.8, 5.1]], lf, [[0, 'walk', 'happy']], {basket: true}));
      P.push(walker('teacher', [[0, 7.5, 4.55], [Math.round(s.len), 0.2, 4.55]], lf, [[0, 'walk', 'happy']], {basket: true, bg: true}));
      break; }
    // ================= GROCERY: the tiny store, the big plan, King Kullen inside =================
    case 'tiny': {
      const t1 = W('athanu'), go = (a: number) => [[a, -1.15, 1.5], [a + 9, -1.15, 0.3], [a + 16, -1.5, -0.7], [a + 22, -1.5, -0.7], [a + 29, -1.15, 0.3], [a + 38, -1.15, 1.5]] as Key[];
      const trip1 = go(t1 - 4), trip2 = go(t1 + 40), key = lf < t1 + 38 ? trip1 : trip2;
      const [cx, cz] = pathAt(key, lf), moving = (lf > trip1[0][0] && lf < trip1[5][0]) || (lf > trip2[0][0] && lf < trip2[5][0]);
      P.push({who: 'youngman', p: [cx, 0, cz], ...seq(lf, [[0, 'idle', 'happy'], [t1 - 4, 'walk', 'tired']]), ...(moving ? {act: 'walk', from: undefined, k: 1, pace: 2.3} : {}), sweat: lf > t1 + 30, gaze: moving ? undefined : [-0.25, 1.1, 2.5]});
      P.push(who('woman', [-0.25, 0, 2.5], lf, [[0, 'idle', 'neutral'], [W('list'), 'present', 'smug'], [t1 + 10, 'cross', 'angry'], [W('ichevadu.') , 'tired', 'tired']], {gaze: [-1.3, 1.1, 1.5]}));
      Bd.push(B('list', [['LIST', 0.8, RED], ['SOAP · TEA', 0.5, INKC], ['BEANS · SALT', 0.5, INKC], ['FLOUR ...', 0.5, INKC]], [-0.55, 0.95, 2.75], 0.3, 0.42, popIn(lf, W('list'), 14), {paper: true, roll: 0.12}));
      pr.cans.push({p: [-1.78, 1.05, 1.72], c: '', k: popIn(lf, trip1[5][0] - 2, 12)}, {p: [-1.98, 1.05, 1.66], c: '', k: popIn(lf, trip2[5][0] - 2, 12)});
      Bd.push(B('small', [['TINY STORE', 1, CREAM]], [-0.2, 2.45, 0.6], 1.3, 0.34, popIn(lf, 2, 18), {bg: RED, border: CREAM}));
      break; }
    case 'plan': {
      P.push(who('goldman', [0, 0, -0.9], lf, [[0, 'talk', 'happy'], [W('emannadu'), 'think', 'smirk'], [W('pedda'), 'present', 'grin'], [W('Forty'), 'point', 'happy'], [W('Hundred'), 'cheer', 'grin']], {gaze: 'cam', talk: lf < W('emannadu') || (lf > W('ante:') && lf < W('pedda')), pointUp: true}));
      Bd.push(B('w40', [['40 FT', 1.2, GOLD], ['WIDE', 0.8, CREAM]], [0, 2.4, -3.0], 1.3, 0.62, popIn(lf, W('Forty'), 18), {bg: RED, border: CREAM}));
      Bd.push(B('d160', [['160 FT', 1.2, GOLD], ['DEEP', 0.8, CREAM]], [0, 2.45, -8.0], 1.5, 0.72, popIn(lf, W('Hundred'), 18), {bg: TEAL, border: GOLD}));
      Bd.push(B('monster', [['MONSTER STORES!', 1, CREAM]], [0, 1.65, -1.6], 1.7, 0.34, popInOut(lf, W('pedda'), W('Forty'), 16), {bg: INKC, border: GOLD}));
      break; }
    case 'self': {
      P.push(walker('shopper', [[0, -0.5, -2.6], [Math.round(s.len), -0.55, -5.2]], lf, [[0, 'walk', 'happy']], {basket: true}));
      P.push(who('grandma', [0.55, 0, -3.6], lf, [[0, 'point', 'happy'], [30, 'cheer', 'grin']], {basket: true, gaze: [1.2, 1.2, -3.6], pointUp: false}));
      P.push(walker('man', [[0, 0.45, -7.8], [Math.round(s.len), 0.45, -6.0]], lf, [[0, 'walk', 'happy']], {basket: true}));
      P.push(who('kid', [-0.7, 0, -1.7], lf, [[0, 'bounce', 'grin']], {gaze: 'cam'}));
      Bd.push(B('help', [['HELP', 1, CREAM], ['YOURSELF!', 1, GOLD]], [0, 2.4, -4.2], 1.3, 0.62, popIn(lf, 4, 18), {bg: RED, border: CREAM}));
      break; }
    case 'inside': {
      P.push(who('goldman', [0.45, 0, -0.4], lf, [[0, 'present', 'happy'], [W('prices,'), 'proud', 'smug'], [W("World's"), 'cheer', 'grin']], {gaze: 'cam'}));
      P.push(walker('shopper', [[0, 0.5, -6.5], [Math.round(s.len), 0.45, -2.4]], lf, [[0, 'walk', 'happy']], {basket: true}));
      P.push(walker('rancher', [[0, -0.4, -9.5], [Math.round(s.len), -0.5, -4.2]], lf, [[0, 'walk', 'happy']], {basket: true}));
      P.push(who('baker', [-0.1, 0, -2.0], lf, [[0, 'idle', 'surprised'], [W('prices,'), 'cheer', 'grin'], [W('Wrecker'), 'bounce', 'grin']], {basket: true, gaze: [1.2, 1.2, -3]}));
      Bd.push(B('k1000', [['1,000', 1.2, GOLD], ['ITEMS', 0.8, CREAM]], [0, 2.45, -7.0], 1.4, 0.66, popIn(lf, W('Veyyi'), 18), {bg: TEAL, border: GOLD}));
      Bd.push(B('p5', [['5¢', 1, RED]], [0.98, 1.25, -3.2], 0.32, 0.26, popIn(lf, W('prices,'), 12), {bg: CREAM, border: RED, ry: -Math.PI / 2}));
      Bd.push(B('p9', [['9¢', 1, RED]], [-1.05, 0.8, -2.6], 0.32, 0.26, popIn(lf, W('prices,') + 5, 12), {bg: CREAM, border: RED, ry: Math.PI / 2}));
      Bd.push(B('p3', [['3¢', 1, RED]], [1.05, 0.8, -4.6], 0.32, 0.26, popIn(lf, W('prices,') + 10, 12), {bg: CREAM, border: RED, ry: -Math.PI / 2}));
      Bd.push(B('wreck', [["WORLD'S GREATEST", 0.8, CREAM], ['PRICE WRECKER', 1.2, GOLD]], [0, 2.55, -2.4], 2.0, 0.66, popIn(lf, W("World's"), 18), {bg: RED, border: GOLD, inner: CREAM}));
      break; }
    // ================= GARAGE BLOCK (Jamaica Ave, Queens) =================
    case 'garage': case 'mock': case 'open': case 'drive': case 'grow': case 'copy': {
      const opened = n !== 'garage' && n !== 'mock';
      pr.stock = n !== 'garage' && n !== 'mock';
      pr.door = n === 'open' ? spring((lf - W('open')) / 26) : opened ? 1 : 0;
      if (n === 'garage') {
        const kk: Key[] = [[0, GX - 6.5, 2.7], [52, GX - 0.4, 2.7]];
        P.push(walker('goldman', kk, lf, [[0, 'walk', 'happy'], [52, 'present', 'grin']], {basket: true, gaze: lf > 52 ? 'cam' : undefined}));
        P.push(walker('youngwoman', kk.map(([fr, x, z]) => [fr, x - 0.8, z + 0.4] as Key), lf, [[0, 'walk', 'worried'], [52, 'idle', 'worried']], {gaze: lf > 52 ? [GX, 1.8, 0] : undefined}));
        P.push(walker('kid', kk.map(([fr, x, z]) => [fr, x - 1.05, z + 0.05] as Key), lf, [[0, 'walk', 'happy'], [52, 'bounce', 'grin']]));
        Bd.push(B('rent', [['FOR RENT', 1, RED], ['EMPTY GARAGE', 0.55, INKC]], [GX, 1.9, 0.16], 1.5, 0.62, popIn(lf, W('garage'), 18), {bg: CREAM, border: RED}));
      } else {
        Bd.push(B('rent', [['FOR RENT', 1, RED], ['EMPTY GARAGE', 0.55, INKC]], [GX, 1.9, 0.16], 1.5, 0.62, n === 'mock' ? 1 : n === 'open' ? popInOut(lf, -20, W('open') - 4, 12) : 0, {bg: CREAM, border: RED}));
      }
      if (n === 'mock') {
        const l2 = W('Beans');
        P.push(who('shopper2', [GX - 6.4, 0, 2.6], lf, [[0, 'point', 'grin'], [l2, 'bounce', 'grin']], {talk: lf < l2 - 4, gaze: lf < l2 ? [GX, 1.2, 2.6] : [GX - 5.2, 1.1, 2.9], pointUp: false}));
        P.push(who('banker', [GX - 5.2, 0, 2.9], lf, [[0, 'cross', 'smug'], [l2, 'point', 'grin']], {talk: lf >= l2, gaze: lf < l2 ? [GX - 6.4, 1.1, 2.6] : [GX, 1.2, 2.6]}));
        P.push(who('goldman', [GX + 0.4, 0, 2.7], lf, [[0, 'idle', 'worried'], [l2 + 20, 'cross', 'angry']], {gaze: [GX - 6, 1.1, 2.7]}));
        P.push(who('youngwoman', [GX + 1.3, 0, 3.0], lf, [[0, 'idle', 'worried']], {gaze: [GX - 6, 1.1, 2.7]}));
        Bd.push(B('ha1', [['HA HA!', 1, RED]], [GX - 6.2, 2.0 + 0.06 * Math.sin(lf * 0.4), 2.9], 0.8, 0.32, popInOut(lf, 10, l2 - 6, 12), {bg: CREAM, border: RED, roll: 0.15}));
        Bd.push(B('ha2', [['HA HA HA!', 1, RED]], [GX - 4.9, 2.05 + 0.06 * Math.sin(lf * 0.4 + 1), 3.2], 1.0, 0.32, popIn(lf, l2 + 14, 12), {bg: CREAM, border: RED, roll: -0.15}));
      }
      if (n === 'open') {
        const o = W('open');
        Bd.push(B('date', [['AUG 4', 1, GOLD], ['1930', 1, CREAM]], [GX - 2.1, 0, 3.2], 0.9, 0.7, popIn(lf, W('August'), 18), {post: 0.9, bg: INKC, border: GOLD, ry: 0.3}));
        Bd.push(kingSign(popIn(lf, W('King'), 22)));
        P.push(who('goldman', [GX - 0.9, 0, 2.5], lf, [[0, 'idle', 'happy'], [W('King'), 'present', 'grin'], [o + 10, 'cheer', 'grin']], {gaze: lf < o + 10 ? [GX, 4.6, 0] : 'cam'}));
        const crowd: [Who, number, number][] = [['woman', GX + 9, 3.2], ['shopper', GX + 10.5, 3.9], ['grandma', GX - 9.5, 3.6], ['man', GX - 11, 3.1], ['rancher', GX + 12, 3.0]];
        crowd.forEach(([w, x, z], i) => P.push(walker(w, [[W('King') + i * 4, x, z], [o + 40 + i * 4, GX + (x > GX ? 1.0 + i * 0.55 : -2.0 - i * 0.4), z - 0.4]], lf, [[0, 'idle', 'happy'], [o + 40, 'cheer', 'grin']], {basket: i % 2 === 0})));
      }
      if (n === 'drive') {
        const h = W('Hundred');
        Bd.push(kingSign(1));
        Bd.push(B('miles', [['100 MILES', 1, CREAM], ['TO KING KULLEN', 0.6, GOLD]], [GX + 2.4, 0, 3.4], 1.3, 0.6, popIn(lf, h, 18), {post: 1.2, bg: '#2a5f9a', border: CREAM, ry: -0.3}));
        const spot = (x: number, d: number, col: string) => carOn([[d, x + 26, 16.4], [d + 34, x + 3.5, 16.4], [d + 52, x, 12.5]], lf, col, Math.PI * 0.75);
        K.push(spot(GX - 4.5, h - 24, '#a8443a'), spot(GX, h - 6, '#2f4f6a'), spot(GX + 4.5, h + 12, '#3f6a4a'));
        P.push(who('goldman', [GX - 1.6, 0, 2.4], lf, [[0, 'wave', 'grin'], [h + 30, 'cheer', 'grin']], {gaze: [GX + 2, 1, 9]}));
      }
      if (n === 'grow') {
        const a = 0, b = W('eight'), c = W('seventeen');
        const lines: [string, number, string?][] = lf < b ? [['1', 1.6, GOLD], ['STORE', 0.7, CREAM]] : lf < c ? [['8', 1.6, GOLD], ['STORES', 0.7, CREAM]] : [['17', 1.6, GOLD], ['STORES', 0.7, CREAM]];
        const k = lf < b ? popIn(lf, a + 4, 16) : lf < c ? popIn(lf, b, 16) : popIn(lf, c, 16);
        Bd.push(kingSign(1), B('count' + (lf < b ? 1 : lf < c ? 8 : 17), lines, [GX + 1.25, 0, 2.9], 0.95, 0.85, k, {post: 0.9, bg: RED, border: GOLD, ry: -0.2}));
        P.push(who('goldman', [GX - 0.4, 0, 2.5], lf, [[0, 'present', 'happy'], [b, 'cheer', 'grin'], [c, 'bounce', 'grin']], {gaze: 'cam'}));
        K.push({p: [GX - 4.5, 0, 12.5], ry: Math.PI / 2, col: '#a8443a'}, {p: [GX, 0, 12.5], ry: Math.PI / 2, col: '#2f4f6a'}, {p: [GX + 4.5, 0, 12.5], ry: Math.PI / 2, col: '#3f6a4a'});
        P.push(walker('shopper', [[0, GX + 6, 3.6], [Math.round(s.len), GX + 2.6, 3.4]], lf, [[0, 'walk', 'happy']], {basket: true}));
        P.push(walker('woman', [[0, GX - 6.5, 3.5], [Math.round(s.len), GX - 2.6, 3.3]], lf, [[0, 'walk', 'happy']], {basket: true}));
      }
      if (n === 'copy') {
        const cp = W('copy');
        Bd.push(kingSign(1), B('chain', [['BIG CHAIN', 1, CREAM], ['GROCERY', 0.7, GOLD]], [GX - 10, 3.95, 0.2], 3.2, 0.9, 1, {bg: '#3a4a5a', border: CREAM}));
        Bd.push(B('copied', [['NOW', 0.6, INKC], ['SELF-SERVICE!', 1, RED]], [GX - 7.6, 1.9 + 0.1 * spring((lf - cp) / 20), 1.6], 1.5, 0.55, popIn(lf, cp, 18), {bg: CREAM, border: RED, roll: -0.08}));
        P.push(who('shopper2', [GX - 6.4, 0, 2.6], lf, [[0, 'lookSide', 'worried'], [cp, 'present', 'fake']], {sweat: true, gaze: lf < cp ? [GX, 1.5, 1] : 'cam', dir: 1}));
        P.push(who('banker', [GX - 5.2, 0, 2.9], lf, [[0, 'idle', 'surprised'], [cp + 8, 'shrug', 'worried']], {sweat: true, gaze: [GX, 1.5, 1]}));
        }
      if (n !== 'copy' && n !== 'mock') Bd.push(B('chain', [['BIG CHAIN', 1, CREAM], ['GROCERY', 0.7, GOLD]], [GX - 10, 3.95, 0.2], 3.2, 0.9, 1, {bg: '#3a4a5a', border: CREAM}));
      if (n === 'mock') Bd.push(B('chain', [['BIG CHAIN', 1, CREAM], ['GROCERY', 0.7, GOLD]], [GX - 10, 3.95, 0.2], 3.2, 0.9, 1, {bg: '#3a4a5a', border: CREAM}));
      break; }
  }
  autoGaze(P, []);
  return {people: P, carts: C, extra: [], cars: K, meters: [], things: {}, clock: 9 + f / 30 / 120, nStoryCars: K.length, props: pr};
}
