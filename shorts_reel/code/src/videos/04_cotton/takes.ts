// 04_cotton camera: hook = push in on amma at her pooja shelf; pooja = continuous orbit to the photo and the deity;
// twist = hard cut to a 45-deg wide of the room as the farmer walks in, push to the photo, pull back on "enti?".
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R0} from './timeline';
import {SHRINE, PHOTO, DEITY} from './props';
export const PROPS: Props = {
  shrine: [[SHRINE[0], 1.45, SHRINE[2]], [2.0, 2.1, 0.5]],
  photo: [[PHOTO[0], PHOTO[1], PHOTO[2] + 0.05], [0.62, 0.8, 0.05]],
  deity: [[DEITY[0], DEITY[1], DEITY[2] + 0.05], [0.62, 0.8, 0.05]],
  frames: [[SHRINE[0], 1.78, SHRINE[2]], [1.5, 0.9, 0.1]],
};
const a = (shot: string, w: string, n = 1, d = 0) => T(shot, w, n) + d;
export const TAKES: Take[] = [
  {name: 'hook', why: 'in the pooja room: amma beside her shelf, fast push in as the room builds', keys: [
    K(R0.hook, 'amma', 'FS', 18, 6, 44, {push: 1.08, settle: [0.18, 0.6]}),
    K(a('hook', 'chala'), 'amma', 'MS', 8, 5, 42, {move: 'arc', push: 1.05}),
    K(a('hook', 'intlo,'), 'amma', 'MS', -6, 4, 40, {move: 'arc', push: 1.05})]},
  {name: 'pooja', why: 'orbit (power2 in-out) from amma to the British engineer photo, then the deity beside it', keys: [
    K(R0.pooja, ['amma', 'prop:frames'], 'MS', -12, 6, 42, {push: 1.04}),
    K(a('pooja', 'photo'), 'prop:photo', 'MCU', 14, 4, 38, {move: 'arc', ease: 'io', push: 1.05}),
    K(a('pooja', 'Devudi'), 'prop:frames', 'MS', 20, 6, 40, {move: 'arc', ease: 'io', push: 1.04}),
    K(a('pooja', 'pakkane.'), ['amma', 'prop:frames'], 'MS', 24, 7, 42, {move: 'arc', push: 1.03})]},
  {name: 'twist', why: 'snap cut to the 45-deg wide; push to the photo on Britisher; pull back on enti?', keys: [
    K(R0.twist, ['amma', 'raithu', 'prop:shrine'], 'FS', 45, 6, 46, {settle: [0.2, 0.5]}),
    K(a('twist', 'Britisher'), 'prop:photo', 'MCU', -15, 4, 38, {move: 'pullpush', bump: 0.12, dur: 0.7}),
    K(a('twist', 'enti?', 1, -0.1), ['amma', 'raithu', 'prop:frames'], 'FS', 40, 6, 44, {move: 'arc', dur: 0.8, push: 1.03})]},
];
const k = (shot: string, w: string, n = 1) => ({t: T(shot, w, n), a: 1, z: 0.02});
export const KICKS: Kick[] = [k('twist', 'Enduku?'), k('twist', 'enti?')];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
