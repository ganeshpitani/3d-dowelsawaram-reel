// Voyager camera: one take per beat, keys land on the narration word; space beats orbit the spacecraft part being explained.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R0} from './timeline';
import {S, BUS_Z, CRS, LOUVER, TANK, PHONE, THERMOS, EARTH, R} from './props';
export const PROPS: Props = {
  phone: [[PHONE[0], PHONE[1] + 0.05, PHONE[2]], [0.3, 0.55, 0.05]], phoneB: [[PHONE[0] + 0.1, PHONE[1] + 0.1, PHONE[2]], [0.6, 0.85, 0.1]],
  voy: [[S[0], S[1] + 0.3, S[2] - 0.3], [2.4, 2.1, 0.7]], voyB: [[S[0], S[1] + 0.3, S[2] + 0.65], [2.0, 2.0, 0.5]], voyR: [[S[0], S[1] + 0.3, S[2] + BUS_Z - 0.35], [2.4, 2.1, 0.3]],
  bus: [[S[0] - 0.6, S[1] + 0.2, S[2] + BUS_Z - 0.6], [1.5, 1.2, 0.6]], thermos: [[THERMOS[0], THERMOS[1] + 0.3, THERMOS[2]], [0.45, 0.8, 0.4]],
  rtg: [[S[0] - 2.6, S[1] - 0.1, S[2] + BUS_Z + 0.2], [0.95, 0.6, 0.4]], tank: [[TANK[0] + 0.5, TANK[1] - 0.1, TANK[2] + 0.2], [1.0, 0.5, 0.3]],
  louver: [[LOUVER[0] + 0.15, LOUVER[1] + 0.3, LOUVER[2]], [0.3, 0.65, 0.3]], crs: [[CRS[0], CRS[1] + 0.05, CRS[2] + 0.1], [0.75, 0.8, 0.3]],
  roju: [[S[0] + 4.6, S[1] + 3.4, S[2] + 20], [1.6, 0.65, 0.1]], earth: [EARTH, [2.2, 2.4, 2.0]],
  screen: [[R[0], 2.45, R[2] - 2.97], [2.1, 1.0, 0.05]], lever: [[R[0] + 2.3, 0.9, R[2] - 0.2], [0.3, 0.6, 0.2]],
};
const a = (shot: string, w: string, n = 1, d = 0) => T(shot, w, n) + d;
export const TAKES: Take[] = [
  {name: 'hook', why: 'a phone floating in space freezes and dies', keys: [
    K(R0.hook, 'prop:phoneB', 'MS', 8, 4, 40, {push: 1.06, settle: [0.15, 0.6]}),
    K(a('hook', 'konni'), 'prop:phoneB', 'MS', -10, 2, 40, {move: 'arc', push: 1.04}),
    K(a('hook', 'dead'), 'prop:phoneB', 'MS', 4, 3, 40, {move: 'arc', dur: 0.5, push: 1.06})]},
  {name: 'ela', why: 'pull back past the dead phone: Voyager, still working after 49 years', keys: [
    K(R0.ela, 'prop:phoneB', 'MS', 6, 3, 42, {push: 1.02}),
    K(a('ela', 'Voyager'), 'prop:voyB', 'MCU', 14, 8, 46, {move: 'pullpush', bump: 0.15, dur: 1.0}),
    K(a('ela', 'chestondi'), 'prop:voyB', 'MCU', 4, 4, 42, {move: 'arc', push: 1.04}),
    K(a('ela', 'ela?'), 'prop:voyB', 'MCU', -6, 6, 44, {move: 'arc', push: 1.05})]},
  {name: 'vacuum', why: 'mission control: no air in space', keys: [
    K(R0.vacuum, ['teacher', 'kid'], 'MS', 10, 6, 46, {push: 1.05, settle: [0.15, 0.5]}),
    K(a('vacuum', 'anduke'), ['teacher', 'prop:screen'], 'MS', -8, 6, 48, {move: 'arc'})]},
  {name: 'thermos', why: 'behind the dish: the gold blankets wrap the bus, a giant thermos for scale', keys: [
    K(R0.thermos, 'prop:bus', 'MS', 205, 10, 44, {push: 1.05}),
    K(a('thermos', 'thermos'), ['prop:bus', 'prop:thermos'], 'FS', 195, 8, 46, {move: 'arc'}),
    K(a('thermos', 'gold'), 'prop:bus', 'MS', 160, 12, 42, {move: 'arc', push: 1.06}),
    K(a('thermos', 'aapestundi.'), 'prop:bus', 'MCU', 175, 8, 40, {move: 'arc', push: 1.05})]},
  {name: 'newheat', why: 'the kid asks the next question', keys: [
    K(R0.newheat, 'kid', 'MCU', -12, 3, 40, {push: 1.06, settle: [0.15, 0.5]}),
    K(a('newheat', 'ekkada'), ['kid', 'prop:screen'], 'MS', 8, 6, 46, {move: 'pullpush', bump: 0.2})]},
  {name: 'plutonium', why: 'RTGs glow and heat flows to the bus, then the warm fuel pipes', keys: [
    K(R0.plutonium, 'prop:rtg', 'MS', -40, 4, 44, {push: 1.06}),
    K(a('plutonium', 'decay'), 'prop:rtg', 'MS', -20, -6, 42, {move: 'arc', push: 1.04}),
    K(a('plutonium', 'electronics,'), 'prop:tank', 'MS', 155, -22, 44, {move: 'pullpush', bump: 0.2}),
    K(a('plutonium', 'unchutundi.'), 'prop:tank', 'MCU', 170, -16, 40, {move: 'arc', push: 1.05})]},
  {name: 'louver', why: 'louver slats open with heat, close with cold', keys: [
    K(R0.louver, 'prop:louver', 'MS', 75, 6, 40, {push: 1.06}),
    K(a('louver', 'open...'), 'prop:louver', 'MCU', 95, 4, 38, {move: 'arc', push: 1.04}),
    K(a('louver', 'chali'), 'prop:louver', 'MS', 70, 10, 40, {move: 'arc'})]},
  {name: 'weak', why: 'the RTG glow fades year by year', keys: [
    K(R0.weak, 'prop:rtg', 'MS', -55, 6, 44, {push: 1.08}),
    K(a('weak', 'weak'), 'prop:rtg', 'MCU', -48, 3, 40, {move: 'arc'})]},
  {name: 'twist', why: 'the engineer pulls the heater lever', keys: [
    K(R0.twist, ['teacher', 'kid'], 'MS', 14, 5, 46, {push: 1.05}),
    K(a('twist', 'power'), ['teacher', 'prop:lever'], 'MS', 28, 6, 44, {move: 'arc'}),
    K(a('twist', 'off'), 'prop:lever', 'MS', 20, 14, 40, {move: 'pullpush', bump: 0.15, dur: 0.6})]},
  {name: 'survive', why: 'the frozen instrument keeps blinking', keys: [
    K(R0.survive, 'prop:crs', 'MS', 25, 8, 42, {push: 1.07}),
    K(a('survive', 'aagaledu.'), 'prop:crs', 'MCU', 10, 4, 38, {move: 'arc', push: 1.05})]},
  {name: 'signal', why: 'from behind Voyager: the signal rings travel almost a day to Earth', keys: [
    K(R0.signal, 'prop:voyR', 'FS', 200, 8, 46, {push: 1.03}),
    K(a('signal', 'manaku'), 'prop:roju', 'FS', 192, 6, 48, {move: 'whip', dur: 0.4})]},
  {name: 'end', why: 'mission control: BEEP... still talking', keys: [
    K(R0.end, ['teacher', 'kid', 'prop:screen'], 'MS', 6, 8, 50, {push: 1.04}),
    K(a('end', 'manatho'), ['teacher', 'kid'], 'MS', -6, 4, 44, {move: 'arc', push: 1.06})]},
];
const k = (shot: string, w: string, n = 1) => ({t: T(shot, w, n), a: 1, z: 0.02});
export const KICKS: Kick[] = [k('hook', 'dead'), k('louver', 'close!'), k('twist', 'off'), k('survive', 'aagaledu.')];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
