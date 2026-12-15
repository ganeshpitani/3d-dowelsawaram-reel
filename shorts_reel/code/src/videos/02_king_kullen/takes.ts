// King Kullen camera: one continuous take per beat; keys land ON the narration word (push-in default, pull-back reveals).
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {GX} from './props';
export const PROPS: Props = {
  pages: [[10.93, 1.78, -1.4], [0.75, 0.5, 0.1]], cal: [[10.05, 1.7, 0.7], [0.05, 0.32, 0.26]], x10: [[11.5, 1.1, 0.25], [0.45, 0.38, 0.05]],
  b94: [[-0.75, 1.3, 6.6], [0.45, 0.4, 0.05]], rent: [[0.5, 1.15, 7.0], [0.38, 0.3, 0.05]], park: [[1.75, 1.38, 7.4], [0.48, 0.28, 0.05]], ny: [[-3.3, 1.43, 7.4], [0.55, 0.28, 0.05]],
  dep: [[-1.9, 1.3, 6.9], [0.5, 0.4, 0.05]], s34: [[-0.65, 1.33, 6.7], [0.5, 0.43, 0.05]], s50: [[0.75, 1.43, 6.75], [0.58, 0.48, 0.05]],
  cans: [[-1.9, 1.15, 1.7], [0.3, 0.15, 0.1]], list: [[-0.55, 0.95, 2.75], [0.15, 0.21, 0.05]],
  w40: [[0, 2.4, -3.0], [0.65, 0.31, 0.05]], d160: [[0, 2.45, -8.0], [0.75, 0.36, 0.05]], help: [[0, 2.4, -4.2], [0.65, 0.31, 0.05]],
  k1000: [[0, 2.45, -7.0], [0.7, 0.33, 0.05]], wreck: [[0, 2.55, -2.4], [1.0, 0.33, 0.05]], p5: [[0.98, 1.25, -3.2], [0.03, 0.13, 0.16]],
  garage: [[GX, 2.8, 0], [5.2, 2.8, 0.3]], door: [[GX, 1.8, 0], [2.8, 1.8, 0.1]], date: [[GX - 2.1, 1.25, 3.2], [0.45, 0.35, 0.05]],
  miles: [[GX + 2.4, 1.5, 3.4], [0.65, 0.3, 0.05]], lot: [[GX, 2.2, 12.5], [6, 0.6, 1.2]], count: [[GX + 1.25, 1.32, 2.9], [0.48, 0.43, 0.05]],
  grent: [[GX, 1.9, 0.16], [0.75, 0.31, 0.05]], copied: [[GX - 7.6, 2.0, 1.6], [0.75, 0.28, 0.05]], chain: [[GX - 10, 3.95, 0.2], [1.6, 0.45, 0.05]],
};
const a = (shot: string, w: string, n = 1, d = 0) => T(shot, w, n) + d;
export const TAKES: Take[] = [
  {name: 'hook', why: 'office: he writes, the six pages pop onto the pegboard, NO REPLY stamps', keys: [
    K(R.hook, 'goldman', 'MS', -18, 4, 50, {push: 1.07, settle: [0.12, 0.6]}),
    K(a('hook', 'cheap'), 'goldman', 'MCU', -10, 2, 44, {move: 'arc', push: 1.05}),
    K(a('hook', 'six'), 'prop:pages', 'FS', 4, 5, 56, {move: 'pullpush', bump: 0.2, push: 1.04}),
    K(a('hook', 'evaru'), 'goldman', 'MCU', 20, 2, 42, {move: 'arc', push: 1.06}),
    K(a('hook', 'ivvaledu.'), 'prop:pages', 'FS', 8, 4, 56, {move: 'pullpush', bump: 0.15, dur: 0.6})]},
  {name: 'intro', why: 'street: Cullen in front of his small store, the 94 board pops', keys: [
    K(R.intro, 'goldman', 'FS', 12, 6, 40, {push: 1.06, settle: [0.15, 0.5]}),
    K(a('intro', 'ninety-four'), ['goldman', 'prop:b94'], 'MS', -8, 5, 40, {move: 'arc'}),
    K(a('intro', 'Kroger'), 'goldman', 'MCU', 16, 3, 38, {move: 'arc', push: 1.06})]},
  {name: 'tiny', why: 'counter: the clerk runs for one can at a time', keys: [
    K(R.tiny, ['youngman', 'woman'], 'FS', 2, 9, 60, {push: 1.05, settle: [0.15, 0.5]}),
    K(a('tiny', 'list'), ['woman', 'prop:list'], 'MS', 35, 4, 40, {move: 'arc'}),
    K(a('tiny', 'athanu'), ['youngman', 'prop:cans'], 'FS', 4, 16, 64, {move: 'pullpush', bump: 0.2, track: 6}),
    K(a('tiny', 'ichevadu.'), 'woman', 'MCU', 38, 3, 36, {move: 'arc', push: 1.06})]},
  {name: 'plan', why: 'aisle: monster stores - 40 ft, then pull back down the aisle to 160 ft', keys: [
    K(R.plan, 'goldman', 'MCU', -6, 2, 38, {push: 1.05}),
    K(a('plan', 'pedda'), 'goldman', 'MS', 6, 4, 42, {move: 'pullpush', bump: 0.3}),
    K(a('plan', 'Forty'), ['goldman', 'prop:w40'], 'MS', 0, 8, 44, {move: 'arc'}),
    K(a('plan', 'Hundred'), 'goldman', 'FS', 4, 14, 52, {move: 'pullpush', bump: 0.15, dur: 1.0})]},
  {name: 'road', why: 'street: low rent, free parking - a car parks on the word', keys: [
    K(R.road, 'goldman', 'MS', -14, 4, 40, {push: 1.05}),
    K(a('road', 'rent'), ['goldman', 'prop:rent'], 'MS', 10, 5, 40, {move: 'arc'}),
    K(a('road', 'Parking'), ['goldman', 'prop:park'], 'MS', 18, 14, 46, {move: 'pullpush', bump: 0.25})]},
  {name: 'self', why: 'aisle: shoppers serve themselves', keys: [
    K(R.self, ['kid', 'shopper'], 'MS', 12, 6, 42, {push: 1.06, settle: [0.15, 0.5]}),
    K(a('self', 'kavalsinavi'), ['grandma', 'prop:help'], 'MS', -10, 6, 44, {move: 'arc'})]},
  {name: 'promise', why: 'office: SALES x10', keys: [
    K(R.promise, 'goldman', 'MS', -12, 4, 50, {push: 1.05, settle: [0.15, 0.5]}),
    K(a('promise', 'ten'), ['goldman', 'prop:x10'], 'FS', 8, 5, 60, {move: 'pullpush', bump: 0.3}),
    K(a('promise', 'promise'), 'goldman', 'MCU', -4, 3, 42, {move: 'arc', push: 1.06})]},
  {name: 'reply', why: 'office: the calendar flips, no answer', keys: [
    K(R.reply, 'goldman', 'MCU', -22, 3, 42, {push: 1.04}),
    K(a('reply', 'Reply?', 1, 0.35), 'prop:cal', 'MS', 62, 2, 38, {move: 'pan', dur: 0.5}),
    K(a('reply', 'Ledu.'), 'goldman', 'CU', -14, 2, 40, {move: 'arc', dur: 0.5, push: 1.08})]},
  {name: 'quit', why: 'street: the family walks off to New York', keys: [
    K(R.quit, ['goldman', 'youngwoman', 'kid'], 'FS', 14, 10, 50, {push: 1.04, settle: [0.14, 0.5], track: 3}),
    K(a('quit', 'New'), ['goldman', 'prop:ny'], 'FS', -12, 6, 44, {move: 'arc', track: 3})]},
  {name: 'garage', why: 'Queens: the empty garage, FOR RENT', keys: [
    K(R.garage, ['goldman', 'youngwoman', 'kid'], 'FS', -10, 7, 56, {push: 1.04, settle: [0.14, 0.5], track: 3}),
    K(a('garage', 'garage'), ['goldman', 'prop:grent'], 'MS', 6, 5, 46, {move: 'pullpush', bump: 0.2, track: 3})]},
  {name: 'mock', why: 'the chain-store men laugh', keys: [
    K(R.mock, 'shopper2', 'MCU', 18, 3, 38, {push: 1.06, settle: [0.15, 0.5]}),
    K(a('mock', 'Beans'), 'banker', 'MCU', -16, 3, 42, {move: 'arc', push: 1.02}),
    K(a('mock', 'vastaru'), ['goldman', 'youngwoman'], 'MS', 8, 4, 46, {move: 'whip', dur: 0.35})]},
  {name: 'open', why: 'August 4, 1930: the sign pops, the door rolls up, the crowd comes', keys: [
    K(R.open, ['goldman', 'prop:date'], 'MS', 10, 5, 50, {push: 1.05}),
    K(a('open', 'King'), ['prop:garage'], 'FS', 0, 8, 48, {move: 'pullpush', bump: 0.15}),
    K(a('open', 'open', 1, 0.5), 'goldman', 'MS', -8, 6, 50, {move: 'arc'})]},
  {name: 'inside', why: 'King Kullen inside: 1,000 items, price cards, the PRICE WRECKER banner', keys: [
    K(R.inside, 'goldman', 'MS', 6, 6, 44, {push: 1.05}),
    K(a('inside', 'prices,'), ['baker', 'prop:p5'], 'MS', -22, 4, 46, {move: 'arc'}),
    K(a('inside', "World's"), ['goldman', 'prop:wreck'], 'MS', -6, -4, 44, {move: 'pullpush', bump: 0.25})]},
  {name: 'why', why: 'street: hard times, every penny counts, but people had cars', keys: [
    K(R.why, ['woman', 'man', 'prop:dep'], 'MS', 6, 6, 50, {push: 1.05}),
    K(a('why', 'paisa'), 'arms:woman', 'MCU', 18, 3, 38, {move: 'arc'}),
    K(a('why', 'cars'), ['woman', 'man'], 'MS', -10, 10, 48, {move: 'pullpush', bump: 0.25})]},
  {name: 'drive', why: 'the lot fills: cars from 100 miles away', keys: [
    K(R.drive, ['goldman', 'prop:miles'], 'MS', 10, 6, 50, {push: 1.04}),
    K(a('drive', 'miles'), ['goldman', 'prop:lot'], 'FS', 6, 18, 52, {move: 'pullpush', bump: 0.15})]},
  {name: 'grow', why: 'one store, then eight, then seventeen', keys: [
    K(R.grow, ['goldman', 'prop:count'], 'MS', 8, 8, 52, {push: 1.05}),
    K(a('grow', 'eight'), ['goldman', 'prop:count'], 'MS', -6, 8, 50, {move: 'arc', push: 1.06}),
    K(a('grow', 'seventeen'), ['goldman', 'prop:count'], 'MCU', 6, 4, 46, {move: 'arc', dur: 0.6})]},
  {name: 'copy', why: 'the men who laughed copy him', keys: [
    K(R.copy, ['shopper2', 'banker'], 'MS', 14, 8, 42, {push: 1.05}),
    K(a('copy', 'copy'), ['shopper2', 'prop:copied'], 'MS', -10, 4, 42, {move: 'arc'})]},
  {name: 'stats', why: 'downtown: 94 supermarkets, then 15,000', keys: [
    K(R.stats, ['prop:s34'], 'MS', 8, 4, 40, {push: 1.05}),
    K(a('stats', 'fifty'), ['prop:s34', 'prop:s50'], 'MS', -4, 8, 54, {move: 'pullpush', bump: 0.25})]},
  {name: 'end', why: 'office: the unanswered letter - today, thousands of stores', keys: [
    K(R.end, 'prop:pages', 'FS', 10, 4, 56, {push: 1.04}),
    K(a('end', 'letter'), 'prop:pages', 'MS', -6, 3, 50, {move: 'dolly', push: 1.05}),
    K(a('end', 'ivvala,'), ['goldman', 'prop:x10'], 'FS', -8, 5, 60, {move: 'dolly'}),
    K(a('end', 'stores'), 'goldman', 'MS', 6, 4, 54, {move: 'dolly', push: 1.04, sx: 0.28}),
    K(a('end', 'thousands'), 'goldman', 'MCU', -4, 2, 42, {move: 'arc', push: 1.1})]},
];
const k = (shot: string, w: string, n = 1) => ({t: T(shot, w, n), a: 1, z: 0.02});
export const KICKS: Kick[] = [k('hook', 'ivvaledu.'), k('reply', 'Ledu.'), k('open', 'open'), k('grow', 'seventeen'), k('stats', 'fifty')];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
