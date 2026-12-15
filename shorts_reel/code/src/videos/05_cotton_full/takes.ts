// 05_cotton_full camera: one continuous take per script line; keys land on the narration words (spring/back eases in the
// engine, no linear moves); hard cuts between lines, push-ins / arcs / pull-pushes inside them.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R0} from './timeline';
import {SHRINE, PHOTO, DEITY, BANK_Z, FIELDS, ANICUT_X, SEA_X, BOWL, KA, MODEL, CASE, PORTRAIT, RIVER, MEAL} from './props';
const rz = (RIVER.z0 + RIVER.z1) / 2;
export const PROPS: Props = {
  shrine: [[SHRINE[0], 1.45, SHRINE[2]], [2.0, 2.1, 0.5]],
  photo: [[PHOTO[0], PHOTO[1], PHOTO[2] + 0.05], [0.62, 0.8, 0.05]],
  deity: [[DEITY[0], DEITY[1], DEITY[2] + 0.05], [0.62, 0.8, 0.05]],
  frames: [[SHRINE[0], 1.78, SHRINE[2]], [1.5, 0.9, 0.1]],
  meal: [[MEAL[0], 0.3, MEAL[2]], [2.6, 0.6, 1.1]],
  dead: [[-3.2, 1.3, BANK_Z + 1.2], [2.6, 2.6, 1.0]],
  river: [[2, 0, rz], [4, 0.6, 4]], sea: [[SEA_X - 4, 0.4, rz], [4, 1, 4]], fields: [[4, 0.3, FIELDS.z0 + 3], [10, 1, 5]],
  bank: [[-8, 1.2, BANK_Z], [6, 2.4, 1]], sandbar: [[-2, 0, 2.3], [3, 1.6, 1.6]],
  anicut: [[ANICUT_X, 0.3, rz + 1.2], [1.6, 1.0, 3.5]], site: [[ANICUT_X + 5.2, 0.6, BANK_Z - 0.2], [3.0, 1.4, 1.4]],
  canal: [[ANICUT_X + 5, 0.2, FIELDS.z0 - 0.9], [4.5, 0.4, 1]], bowl: [[BOWL[0], 1.8, BOWL[2]], [3.6, 3.4, 3.6]],
  dam: [[KA[0], 0.4, rz + 1.5], [2.2, 1.2, 3]],
  model: [[MODEL[0], MODEL[1] + 0.2, MODEL[2]], [2.0, 0.6, 1.1]], case: [[CASE[0], 1.3, CASE[2]], [1.4, 1.0, 0.8]], portrait: [[PORTRAIT[0], PORTRAIT[1], PORTRAIT[2]], [1.0, 1.3, 0.1]],
};
const a = (shot: string, w: string, n = 1, d = 0) => T(shot, w, n) + d;
export const TAKES: Take[] = [
  {name: 'hook', why: 'pooja room: push in on amma as the room builds, orbit to the photo and the deity', keys: [
    K(R0.hook, 'amma', 'FS', 18, 6, 44, {push: 1.08, settle: [0.18, 0.6]}),
    K(a('hook', 'chala'), 'amma', 'MS', 8, 5, 42, {move: 'arc', push: 1.05}),
    K(a('hook', 'British'), ['amma', 'prop:frames'], 'MS', -12, 6, 42, {move: 'arc', ease: 'io'}),
    K(a('hook', 'photo'), 'prop:photo', 'MCU', 14, 4, 38, {move: 'arc', ease: 'io', push: 1.05}),
    K(a('hook', 'Devudi'), ['amma', 'prop:frames'], 'MS', 20, 6, 40, {move: 'arc', ease: 'io', push: 1.04})]},
  {name: 'why', why: 'cut to the room wide as the farmer walks in; push to the photo on Britisher', keys: [
    K(R0.why, ['amma', 'raithu', 'prop:shrine'], 'FS', 24, 6, 46, {settle: [0.2, 0.5]}),
    K(a('why', 'Britisher'), 'prop:photo', 'MCU', -15, 4, 38, {move: 'pullpush', bump: 0.12, dur: 0.7}),
    K(a('why', 'enti?', 1, -0.1), ['amma', 'raithu', 'prop:frames'], 'FS', 20, 6, 44, {move: 'arc', dur: 0.8, push: 1.03})]},
  {name: 'famine', why: '1833: cracked fields, a dead tree, starving family on the bank', keys: [
    K(R0.famine, ['famine', 'famineW', 'elder'], 'FS', 10, 6, 44, {push: 1.05, settle: [0.15, 0.6]}),
    K(a('famine', 'Dokkala'), ['famine', 'famineW', 'child'], 'FS', -8, 6, 44, {move: 'arc', push: 1.05}),
    K(a('famine', 'Lakshala'), ['famineW', 'child'], 'MS', 6, 4, 40, {move: 'arc', push: 1.06})]},
  {name: 'river', why: 'the full Godavari runs past the dry fields into the sea', keys: [
    K(R0.river, 'prop:river', 'FS', 160, 26, 46, {push: 1.04}),
    K(a('river', 'samudram'), 'prop:sea', 'FS', 120, 22, 46, {move: 'arc', ease: 'io', dur: 1.0}),
    K(a('river', 'Polalaki'), ['raithu', 'prop:fields'], 'FS', -10, 10, 44, {move: 'whip', dur: 0.4}),
    K(a('river', 'chukka'), 'raithu', 'MS', -4, 5, 40, {move: 'arc', push: 1.05})]},
  {name: 'cotton', why: 'Sir Arthur Cotton rides along the river bank surveying', keys: [
    K(R0.cotton, 'prop:bank', 'FS', 12, 8, 46, {push: 1.03}),
    K(a('cotton', 'Sir'), 'cotton', 'WS', 10, 6, 44, {move: 'arc', dur: 1.0}),
    K(a('cotton', 'survey'), 'cotton', 'MS', 20, 6, 42, {move: 'arc', push: 1.04})]},
  {name: 'sand', why: 'the river bed is all sand: how to build on it?', keys: [
    K(R0.sand, ['cotton', 'prop:sandbar'], 'FS', 20, 12, 44, {push: 1.05, settle: [0.15, 0.5]}),
    K(a('sand', 'isuka.'), 'prop:sandbar', 'MS', 10, 30, 42, {move: 'arc', push: 1.05}),
    K(a('sand', 'Isuka', 2), 'cotton', 'MS', -10, 6, 40, {move: 'pullpush', bump: 0.12, dur: 0.6})]},
  {name: 'kallanai', why: 'golden Kaveri: the 2000-year-old Kallanai still standing on sand', keys: [
    K(R0.kallanai, ['cotton', 'prop:dam'], 'FS', 10, 8, 44, {push: 1.04}),
    K(a('kallanai', 'Karikala'), 'prop:dam', 'MS', 40, 12, 44, {move: 'arc', ease: 'io'}),
    K(a('kallanai', 'Kallanai.'), 'prop:dam', 'FS', 20, 10, 44, {move: 'arc', push: 1.05}),
    K(a('kallanai', 'nilabadi'), 'cotton', 'MS', 8, 6, 42, {move: 'arc', push: 1.04})]},
  {name: 'build', why: '1847 Dowleswaram: workers carry stones, the weir rises', keys: [
    K(R0.build, ['cotton', 'prop:anicut'], 'FS', 10, 12, 46, {push: 1.04, settle: [0.15, 0.5]}),
    K(a('build', 'Velalla'), 'prop:site', 'WS', 15, 10, 44, {move: 'arc'}),
    K(a('build', 'raallu,'), 'prop:site', 'FS', 30, 14, 44, {move: 'arc', push: 1.05})]},
  {name: 'officers', why: 'officers call it a waste of money; Cotton does not stop', keys: [
    K(R0.officers, ['officer', 'officer2'], 'MS', -8, 4, 42, {push: 1.05, settle: [0.15, 0.5]}),
    K(a('officers', 'Kani'), 'cotton', 'MS', -28, 4, 40, {move: 'whip', dur: 0.35}),
    K(a('officers', 'aagaledu.'), 'cotton', 'FS', 10, 8, 44, {move: 'arc', push: 1.04})]},
  {name: 'ready', why: '1852: the anicut is done, water runs into the canals', keys: [
    K(R0.ready, ['cotton', 'prop:anicut'], 'FS', 10, 12, 44, {push: 1.04}),
    K(a('ready', 'ready.'), ['cotton', 'worker', 'worker3'], 'FS', 10, 6, 44, {move: 'pullpush', bump: 0.15, dur: 0.6}),
    K(a('ready', 'canals'), 'prop:canal', 'MS', 20, 18, 44, {move: 'arc', ease: 'io'})]},
  {name: 'green', why: 'the dry land turns into green paddy', keys: [
    K(R0.green, ['raithu', 'amma'], 'FS', 5, 12, 46, {push: 1.04}),
    K(a('green', 'pachani'), ['prop:fields', 'raithu'], 'FS', 12, 18, 46, {move: 'arc', ease: 'io'}),
    K(a('green', '10'), ['raithu', 'amma'], 'MS', -6, 6, 42, {move: 'pullpush', bump: 0.12, dur: 0.6})]},
  {name: 'ricebowl', why: 'a giant rice bowl rises out of the green delta', keys: [
    K(R0.ricebowl, ['amma', 'prop:bowl'], 'FS', 10, 10, 46, {push: 1.04}),
    K(a('ricebowl', 'Bowl'), ['prop:bowl', 'child'], 'MS', 18, 12, 44, {move: 'arc', push: 1.06})]},
  {name: 'museum', why: 'Cotton museum: his tools and the anicut model', keys: [
    K(R0.museum, ['raithu', 'child', 'prop:portrait'], 'FS', 10, 6, 46, {push: 1.04, settle: [0.15, 0.5]}),
    K(a('museum', 'tools,'), 'prop:case', 'MS', 20, 10, 40, {move: 'arc', ease: 'io'}),
    K(a('museum', 'model'), ['prop:model', 'child'], 'MS', -10, 18, 42, {move: 'arc', ease: 'io', push: 1.04})]},
  {name: 'dora', why: 'farmers bow to his photo: Cotton Dora', keys: [
    K(R0.dora, ['elder', 'raithu', 'prop:frames'], 'FS', 14, 6, 44, {push: 1.05, settle: [0.15, 0.5]}),
    K(a('dora', 'Cotton'), 'prop:photo', 'MCU', 4, 4, 38, {move: 'pullpush', bump: 0.1, dur: 0.6}),
    K(a('dora', 'pilustharu.'), ['raithu', 'amma'], 'MS', 10, 5, 42, {move: 'arc'})]},
  {name: 'meal', why: 'family meal: remember Cotton in every grain', keys: [
    K(R0.meal, ['amma', 'child'], 'MS', 6, 6, 42, {push: 1.05, settle: [0.15, 0.5]}),
    K(a('meal', 'annam'), ['child', 'prop:meal'], 'MS', 12, 12, 40, {move: 'arc'}),
    K(a('meal', 'Cotton'), 'prop:photo', 'MCU', 6, 4, 38, {move: 'pullpush', bump: 0.12, dur: 0.7}),
    K(a('meal', 'kastam'), 'prop:photo', 'CU', 14, 2, 36, {move: 'arc', push: 1.06})]},
];
const k = (shot: string, w: string, n = 1) => ({t: T(shot, w, n), a: 1, z: 0.02});
export const KICKS: Kick[] = [k('why', 'Enduku?'), k('why', 'enti?'), k('famine', 'Dokkala'), k('officers', '"idi'), k('ready', 'ready.'), k('ricebowl', 'Bowl')];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
