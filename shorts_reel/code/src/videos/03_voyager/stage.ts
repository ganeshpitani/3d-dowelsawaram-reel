// Voyager staging (identity timeline). SPACE beats show the spacecraft parts; ROOM beats are the engineer + curious kid at mission control.
// Every entrance is a spring (motion.ts); a visual beat lands at least every 2 s.
import {TOTAL, shotAt, T, SHOT_REAL, type V3} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq, type ActName} from '../../engine/chars/rig';
import type {Expr, Who} from '../../engine/chars/charparts';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {noProps, S, BUS_Z, CRS, LOUVER, TANK, PHONE, THERMOS, EARTH, R, LEVER, type Board, type Props} from './props';
import {popIn, popInOut, spring, clamp} from './motion';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; props: Props};

const at = (shot: string, word: string, n = 1) => Math.round((T(shot, word, n) - SHOT_REAL[shot]) * 30);
const B = (id: string, lines: [string, number, string?][], p: V3, w: number, h: number, k: number, o: Partial<Board> = {}): Board => ({id, lines, p, w, h, k, ...o});
const RED = '#c8432a', CREAM = '#f6e7b4', INKC = '#241726', NAVY = '#1c2a4a', GOLD = '#f2b234', ICE = '#bfe6ff', CYAN = '#7fe0ff';
type Q = [number, ActName, Expr?][];
const who = (w: Who, p: V3, lf: number, q: Q, o: Partial<PersonP> = {}): PersonP => ({who: w, p, ...seq(lf, q), ...o});
const deg = Math.PI / 180;
/** mission-control big screen */
const screen = (id: string, lines: [string, number, string?][], k: number): Board => B('scr_' + id, lines, [R[0], 2.45, R[2] - 2.97], 4.2, 2.0, k, {bg: NAVY, border: CYAN, glow: true});
const sign = (): Board => B('mc', [['MISSION CONTROL', 1, CREAM]], [R[0], 3.75, R[2] - 2.97], 3.0, 0.42, 1, {bg: INKC, border: GOLD});

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, n = s.name, P: PersonP[] = [], pr = noProps(), Bd = pr.boards;
  const W = (w: string, k = 1) => at(n, w, k);
  const room = ['vacuum', 'newheat', 'twist', 'end'].includes(n);
  pr.space = !room;
  if (room) Bd.push(sign());
  const eng = (q: Q, o: Partial<PersonP> = {}, p: V3 = [R[0] - 1.2, 0, R[2] + 0.6]) => P.push(who('teacher', p, lf, q, o));
  const kid = (q: Q, o: Partial<PersonP> = {}) => P.push(who('kid', [R[0] + 0.9, 0, R[2] + 1.0], lf, q, o));
  switch (n) {
    // ---------------- SPACE ----------------
    case 'hook': {
      pr.phone = popIn(lf, 0, 16); pr.phoneFrost = clamp((lf - W('konni')) / 40); pr.phoneDead = lf >= W('dead') ? 1 : 0;
      Bd.push(B('m270', [['-270°C', 1, ICE]], [PHONE[0] - 0.05, PHONE[1] + 0.78, PHONE[2] + 0.05], 0.95, 0.38, popIn(lf, W('Minus'), 16), {bg: NAVY, border: ICE, roll: 0.06}));
      Bd.push(B('hours', [['KONNI GANTALLO', 1, CREAM]], [PHONE[0] + 0.05, PHONE[1] - 0.68, PHONE[2] + 0.1], 1.0, 0.24, popIn(lf, W('konni'), 14), {bg: INKC, border: CREAM}));
      Bd.push(B('dead', [['DEAD!', 1, '#ffffff']], [PHONE[0] + 0.5, PHONE[1] + 0.2, PHONE[2] + 0.2], 0.6, 0.28, popIn(lf, W('dead'), 12), {bg: RED, border: '#ffffff', roll: -0.25}));
      break; }
    case 'ela': {
      pr.phone = popInOut(lf, -30, W('Voyager') - 6, 14); pr.phoneDead = 1; pr.phoneFrost = 1;
      Bd.push(B('49', [['49 YEARS', 1, GOLD], ['1977 → 2026', 0.6, CREAM]], [S[0] - 0.75, S[1] + 2.15, S[2] + 1.4], 2.2, 0.95, popIn(lf, W('forty-nine'), 16), {bg: NAVY, border: GOLD, roll: 0.05}));
      Bd.push(B('ela', [['ELA?', 1, INKC]], [S[0] + 1.35, S[1] - 1.55, S[2] + 1.4], 1.5, 0.75, popIn(lf, W('ela?'), 12), {bg: GOLD, border: INKC, roll: -0.12}));
      break; }
    case 'thermos': {
      pr.thermos = popIn(lf, W('thermos'), 18);
      pr.blankets = [popIn(lf, W('gold'), 14), popIn(lf, W('gold') + 6, 14), popIn(lf, W('gold') + 12, 14)];
      Bd.push(B('tlaa', [['THERMOS LAA', 1, CREAM]], [THERMOS[0] - 0.1, THERMOS[1] + 1.15, THERMOS[2] - 0.2], 1.3, 0.32, popIn(lf, W('flask'), 14), {bg: RED, border: CREAM, ry: Math.PI + 0.35}));
      Bd.push(B('gold', [['GOLD BLANKETS', 0.8, INKC], ['VEDI LOPALE!', 0.7, RED]], [S[0] + 1.6, S[1] + 1.4, S[2] + BUS_Z - 0.7], 1.4, 0.55, popIn(lf, W('blankets'), 14), {bg: GOLD, border: INKC, ry: Math.PI + 0.35}));
      break; }
    case 'plutonium': {
      const el = W('electronics,');
      pr.rtg = 0.4 + 0.6 * spring((lf - W('plutonium')) / 20); pr.heat = clamp((lf - W('decay')) / 10); pr.pipeHeat = 0.3 + 0.7 * spring((lf - el) / 18);
      Bd.push(B('pu', [['PLUTONIUM', 0.9, CREAM], ['= VEDI', 0.9, GOLD]], [S[0] - 2.7, S[1] + 0.55, S[2] + BUS_Z + 0.45], 1.2, 0.55, popIn(lf, W('plutonium'), 14), {bg: RED, border: CREAM, ry: -40 * deg}));
      Bd.push(B('pipes', [['FUEL PIPES', 0.8, CREAM], ['VECHAGA ✓', 0.8, GOLD]], [TANK[0] + 1.1, TANK[1] - 0.25, TANK[2] - 0.6], 1.1, 0.5, popIn(lf, W('pipes'), 14), {bg: NAVY, border: GOLD, ry: 155 * deg}));
      break; }
    case 'louver': {
      const op = W('open...'), cl = W('close!');
      pr.louver = lf < cl ? spring((lf - W('automatic')) / 16) : 1 - spring((lf - cl) / 14); void op;
      Bd.push(B('hot', [['VEDI ↑', 0.9, '#ffffff'], ['OPEN', 1, GOLD]], [LOUVER[0] + 0.3, LOUVER[1] + 0.68, LOUVER[2] + 0.15], 0.7, 0.45, popInOut(lf, W('Vedi'), W('chali') - 2, 12), {bg: RED, border: '#ffffff', ry: Math.PI / 2 - 0.3}));
      Bd.push(B('cold', [['CHALI ↓', 0.9, INKC], ['CLOSE', 1, NAVY]], [LOUVER[0] + 0.3, LOUVER[1] + 0.68, LOUVER[2] + 0.15], 0.7, 0.45, popIn(lf, W('chali'), 12), {bg: ICE, border: NAVY, ry: Math.PI / 2 - 0.3}));
      break; }
    case 'weak': {
      const u = clamp(lf / (s.len - 6)); pr.rtg = 1 - 0.8 * u; pr.heat = 0.6 * (1 - u);
      Bd.push(B('yr', [[String(1977 + Math.round(49 * u)), 1, CREAM]], [S[0] - 2.7, S[1] + 0.6, S[2] + BUS_Z + 0.45], 0.9, 0.34, popIn(lf, 2, 12), {bg: INKC, border: CREAM, ry: -55 * deg}));
      Bd.push(B('pdown', [['POWER ↓', 1, '#ffffff']], [S[0] - 2.5, S[1] - 0.05, S[2] + BUS_Z + 0.65], 0.9, 0.3, popIn(lf, W('weak'), 12), {bg: RED, border: '#ffffff', ry: -55 * deg, roll: -0.08}));
      break; }
    case 'survive': {
      pr.crsHeater = 0; pr.crsFrost = clamp(lf / 45); pr.crsBlink = lf >= W('aagaledu.') && Math.floor(lf / 7) % 2 === 0 ? 1 : 0; pr.rtg = 0.25;
      Bd.push(B('m59', [['-59°C', 1, ICE]], [CRS[0] - 0.1, CRS[1] + 0.62, CRS[2] + 0.25], 0.8, 0.34, popIn(lf, W('minus'), 14), {bg: NAVY, border: ICE, ry: 25 * deg, roll: 0.06}));
      Bd.push(B('works', [['INKA PANI', 0.9, '#ffffff'], ['CHESTONDI!', 0.9, GOLD]], [CRS[0] + 0.35, CRS[1] - 0.6, CRS[2] + 0.3], 0.95, 0.45, popIn(lf, W('aagaledu.'), 12), {bg: '#2f8a5a', border: '#ffffff', ry: 25 * deg, roll: -0.06}));
      break; }
    case 'signal': {
      pr.rings = popIn(lf, W('signal'), 18); pr.rtg = 0.25;
      Bd.push(B('roju', [['~ 1 ROJU', 1, CYAN], ['SIGNAL TRAVEL', 0.5, CREAM]], [S[0] + 4.6, S[1] + 3.4, S[2] + 20], 3.2, 1.3, popIn(lf, W('roju'), 16), {bg: NAVY, border: CYAN, ry: Math.PI + 10 * deg}));
      Bd.push(B('earth', [['EARTH', 1, CREAM]], [EARTH[0], EARTH[1] + 2.6, EARTH[2] - 1], 2.2, 0.7, popIn(lf, W('manaku'), 14), {bg: INKC, border: CYAN, ry: Math.PI}));
      break; }
    // ---------------- ROOM ----------------
    case 'vacuum': {
      const an = W('anduke');
      Bd.push(lf < an ? screen('air', [['SPACE LO', 0.7, CREAM], ['GAALI LEDU', 1, CYAN]], popIn(lf, W('gaali'), 14)) : screen('heat', [['VEDI', 0.8, GOLD], ['TWARAGA PODU', 1, CYAN]], popIn(lf, an, 14)));
      eng([[0, 'present', 'happy'], [an, 'point', 'smug']], {gaze: lf < an ? 'cam' : [R[0], 2.4, -3], talk: true, pointUp: true});
      kid([[0, 'think', 'neutral'], [an, 'idle', 'surprised']], {gaze: [R[0] - 1.2, 1.1, 0.6]});
      break; }
    case 'newheat': {
      Bd.push(screen('q', [['KOTHA VEDI', 1, GOLD], ['EKKADA NUNCHI?', 0.8, CREAM]], popIn(lf, W('kotha'), 14)));
      kid([[0, 'think', 'worried'], [W('ekkada'), 'point', 'surprised']], {gaze: [R[0] - 1.2, 1.1, 0.6], talk: true, pointUp: true});
      eng([[0, 'idle', 'happy'], [W('nunchi?'), 'think', 'smirk']], {gaze: [R[0] + 0.9, 0.9, 1.0]});
      break; }
    case 'twist': {
      const off = W('off');
      pr.lever = spring((lf - off) / 12);
      Bd.push(screen('save', [['POWER', 0.8, CREAM], ['SAVE MODE', 1, GOLD]], popIn(lf, W('power'), 14)));
      Bd.push(B('hoff', [['HEATER OFF', 1, '#ffffff']], [LEVER[0], 1.55, LEVER[2] + 0.1], 1.1, 0.3, popIn(lf, W('heater'), 12), {bg: RED, border: '#ffffff', ry: -0.2, roll: 0.05}));
      eng([[0, 'idle', 'smug'], [W('Twist'), 'wink', 'wink'], [W('NASA'), 'point', 'happy']], {gaze: lf < W('NASA') ? 'cam' : [LEVER[0], 0.9, LEVER[2]]}, [R[0] + 1.6, 0, R[2] + 0.45]);
      kid([[0, 'idle', 'surprised'], [off, 'shrug', 'worried']], {gaze: [R[0] + 1.6, 1.1, 0.45]});
      break; }
    case 'end': {
      const bp = Math.floor(lf / 9) % 2 === 0;
      Bd.push(screen('beep', [['VOYAGER 1', 0.7, CREAM], [bp ? 'BEEP... BEEP' : 'BEEP...', 1, '#6ae08a']], popIn(lf, 0, 12)));
      eng([[0, 'present', 'happy'], [W('manatho'), 'cheer', 'grin']], {gaze: 'cam'});
      kid([[0, 'cheer', 'grin'], [W('matladutoone'), 'bounce', 'grin']], {gaze: 'cam'});
      break; }
  }
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 9, nStoryCars: 0, props: pr};
}
