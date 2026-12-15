// "The letter nobody answered" (King Kullen) set: kit grocery (store + workshop) + 1930s downtown + a new garage block
// (King Kullen, Jamaica Ave) and story props: text boards, cans, coins, roll-up door. Same style: flat toon, ink outlines.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {lookToon} from '../../engine/look/look';
import {useMats, Set, Cart, type Mats} from '../../engine/kits/grocery/store';
import {Town, StreetClock} from '../../engine/kits/downtown/town';
import {Car} from '../../engine/kits/downtown/street';
import {drawPlaque, drawCalendar, drawBrick, drawWood, drawCoin, drawSidewalk, drawAsphalt} from '../../engine/look/draw';
import type {Stage} from './stage';
import {G, GX, type Board} from './props';
/** no burned-in captions (user request, v3) */
export const CAPTIONS = false;
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '02_king_kullen/voice.wav', bed: null};

const box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 16), circ = new THREE.CircleGeometry(1, 24);
const toon = lookToon;
const useStory = () => useMemo(() => {
  const brick = drawBrick('#a84a2a', '#cdbb98'); brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(10, 5.6);
  const brickY = drawBrick('#c99a5a', '#e8dcc0'); brickY.wrapS = brickY.wrapT = THREE.RepeatWrapping; brickY.repeat.set(10, 6);
  const brickD = drawBrick('#6e3b2a', '#b8a888'); brickD.wrapS = brickD.wrapT = THREE.RepeatWrapping; brickD.repeat.set(10, 6);
  const door = drawWood('#6f8f7c', {planks: 12, seed: 4}); const walk = drawSidewalk('#a59c92'); walk.wrapS = walk.wrapT = THREE.RepeatWrapping; walk.repeat.set(20, 2.3);
  const asph = drawAsphalt('#5d5862'); asph.wrapS = asph.wrapT = THREE.RepeatWrapping; asph.repeat.set(10, 6);
  return {
    brick: toon({map: brick}), brickY: toon({map: brickY}), brickD: toon({map: brickD}), door: toon({map: door}),
    concrete: toon({color: '#b9b0a2'}), dark: toon({color: '#3a3038'}), trim: toon({color: '#f2e3c0'}), iron: toon({color: '#2e2a33'}),
    walk: toon({map: walk}), street: toon({map: asph}), curb: toon({color: '#b8ad98'}), paper: toon({color: '#fbf6ea'}), wood: toon({color: '#6e3b22'}),
    coin: new THREE.MeshBasicMaterial({map: drawCoin(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide}),
    can: ['#d0532f', '#f2b234', '#3f8a86', '#b2391f', '#5b7fb5', '#7aa04a'].map((c) => toon({color: c})), lid: toon({color: '#d8d4cc'}),
  };
}, []);
type SM = ReturnType<typeof useStory>;
export const useSetData = () => ({m: useMats(), s: useStory()});
type D = ReturnType<typeof useSetData>;

// ---------- text boards ----------
const BM = new Map<string, THREE.Material>();
const boardMat = (b: Board) => {
  const key = b.cal ? 'cal' + b.cal : b.id + JSON.stringify(b.lines) + (b.bg ?? '');
  let m = BM.get(key);
  if (!m) { const px = 512, w = Math.round(px * Math.min(2.5, b.w / b.h)), h = Math.round(w * b.h / b.w);
    const t = b.cal ? drawCalendar(b.cal) : drawPlaque(b.lines ?? [['?', 1]], {w, h, bg: b.bg ?? '#f2e3c0', border: b.border ?? '#241726', inner: b.inner});
    m = new THREE.MeshBasicMaterial({map: t, color: new THREE.Color(0.93, 0.92, 0.9)}); BM.set(key, m); }   // signs stay crisp + readable under the lamp pool / bloom
  return m;
};
const BoardV: React.FC<{b: Board; s: SM}> = ({b, s}) => {
  if (b.k <= 0.001) return null;
  const post = b.post ?? 0, k = b.k;
  return (
    <group position={b.p} rotation={[0, b.ry ?? 0, 0]} scale={[k, k, k]}>
      {post > 0 && <mesh geometry={box} material={s.wood} position={[0, post / 2, -0.02]} scale={[0.07, post, 0.07]} castShadow />}
      <group position={[0, post > 0 ? post + b.h / 2 : 0, 0]} rotation={[0, 0, b.roll ?? 0]}>
        <mesh geometry={box} material={b.paper ? s.paper : s.wood} position={[0, 0, -0.02]} scale={[b.w + (b.paper ? 0 : 0.06), b.h + (b.paper ? 0 : 0.06), 0.03]} castShadow />
        <mesh geometry={plane} material={boardMat(b)} position={[0, 0, 0.0]} scale={[b.w, b.h, 1]} />
      </group>
    </group>);
};

// ---------- the garage block ----------
const M: React.FC<{m: THREE.Material; p: [number, number, number]; s: [number, number, number]; g?: THREE.BufferGeometry; r?: [number, number, number]; sh?: boolean}> = ({m, p, s, g = box, r, sh = true}) =>
  <mesh geometry={g} material={m} position={p} scale={s} rotation={r} castShadow={sh} receiveShadow />;
const Garage: React.FC<{d: D; door: number; stock: boolean}> = ({d, door, stock}) => {
  const s = d.s, m = d.m, cx = (G.o0 + G.o1) / 2, ow = G.o1 - G.o0, up = Math.min(1, door) * (G.oh - 0.35);
  return (
    <group>
      {/* ground: sidewalk, curb, parking lot */}
      <M m={s.walk} g={plane} p={[GX, 0.002, G.walk / 2]} s={[44, G.walk, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
      <M m={s.curb} p={[GX, 0.04, G.walk]} s={[44, 0.1, 0.2]} />
      <M m={s.street} g={plane} p={[GX, 0.0, G.walk + 14]} s={[44, 28, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
      {[-6, -1.5, 3, 7.5].map((x) => <M key={x} m={s.trim} g={plane} p={[GX + x, 0.004, G.walk + 3.2]} s={[0.08, 4, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />)}
      {/* garage: brick piers, lintel, back wall, roof, concrete floor */}
      <M m={s.brick} p={[(G.x0 + G.o0) / 2, G.h / 2, -G.d / 2]} s={[G.o0 - G.x0, G.h, G.d]} />
      <M m={s.brick} p={[(G.o1 + G.x1) / 2, G.h / 2, -G.d / 2]} s={[G.x1 - G.o1, G.h, G.d]} />
      <M m={s.brick} p={[cx, (G.oh + G.h) / 2, -0.12]} s={[ow, G.h - G.oh, 0.3]} />
      <M m={s.dark} p={[cx, G.oh / 2, -G.d + 0.1]} s={[ow, G.oh, 0.2]} />
      <M m={s.dark} p={[cx, G.oh + 0.05, -G.d / 2]} s={[ow, 0.1, G.d]} sh={false} />
      <M m={s.concrete} g={plane} p={[cx, 0.003, -G.d / 2]} s={[ow, G.d, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
      <M m={s.trim} p={[GX, G.h + 0.1, 0.05]} s={[10.3, 0.2, 0.45]} /><M m={s.trim} p={[cx, G.oh + 0.06, 0.08]} s={[ow + 0.3, 0.14, 0.2]} />
      {/* roll-up door (rises into the lintel) */}
      {door < 0.99 && <group position={[cx, G.oh / 2 + up / 2, 0.06]}><M m={s.door} p={[0, 0, 0]} s={[ow - 0.1, G.oh - up, 0.08]} />
        <M m={s.iron} p={[0, -(G.oh - up) / 2 + 0.12, 0.06]} s={[0.5, 0.06, 0.05]} sh={false} /></group>}
      {/* the stock behind the door: shelves of cans + crates (King Kullen inside) */}
      {stock && <group>
        {[-2.2, -0.7, 0.8, 2.2].map((x, i) => <group key={x}>
          <M m={m.shelfBoard} p={[cx + x, 0.9, -6.2]} s={[1.2, 1.8, 0.5]} />
          {[0.35, 0.8, 1.25, 1.7].map((y, j) => [-0.4, -0.15, 0.1, 0.35].map((u, q) => <M key={j + '_' + q} m={s.can[(i + j + q) % 6]} g={cyl} p={[cx + x + u, y + 0.1, -5.9]} s={[0.17, 0.2, 0.17]} />))}
        </group>)}
        {[-2.0, -0.6, 0.8, 2.1].map((x, i) => <group key={'c' + x}><M m={m.crate} p={[cx + x, 0.2, -2.6 - (i % 2) * 0.6]} s={[0.8, 0.4, 0.55]} />
          {[0, 1, 2, 3].map((a) => <mesh key={a} geometry={cyl} material={[m.apple, m.orange, m.cabbage, m.bread][i]} position={[cx + x - 0.27 + a * 0.18, 0.47, -2.6 - (i % 2) * 0.6]} scale={[0.16, 0.14, 0.16]} castShadow />)}</group>)}
        <M m={m.lamp} g={cyl} p={[cx, G.oh - 0.25, -4]} s={[0.25, 0.08, 0.25]} sh={false} />
      </group>}
      {/* the chain store next door (the people who laugh) */}
      <group>
        <M m={s.brickY} p={[(G.chain[0] + G.chain[1]) / 2, 3.25, -4]} s={[G.chain[1] - G.chain[0], 6.5, 8]} />
        <M m={m.disp} g={plane} p={[G.chain[0] + 2.6, 1.5, 0.13]} s={[3.4, 1.9, 1]} sh={false} /><M m={m.disp} g={plane} p={[G.chain[1] - 2.6, 1.5, 0.13]} s={[3.4, 1.9, 1]} sh={false} />
        <M m={s.dark} p={[(G.chain[0] + G.chain[1]) / 2, 1.25, 0.08]} s={[1.4, 2.5, 0.1]} />
        <M m={m.awning} g={plane} p={[(G.chain[0] + G.chain[1]) / 2, 2.75, 0.62]} s={[G.chain[1] - G.chain[0] - 0.6, 1.1, 1]} r={[-0.95, 0, 0]} />
        <M m={m.valance} g={plane} p={[(G.chain[0] + G.chain[1]) / 2, 2.31, 1.08]} s={[G.chain[1] - G.chain[0] - 0.6, 0.26, 1]} sh={false} />
        <M m={s.trim} p={[(G.chain[0] + G.chain[1]) / 2, 6.55, 0.1]} s={[10.2, 0.2, 0.4]} />
      </group>
      {/* tailor on the other side */}
      <group>
        <M m={s.brickD} p={[(G.right[0] + G.right[1]) / 2, 3, -4]} s={[G.right[1] - G.right[0], 6, 8]} />
        <M m={m.disp} g={plane} p={[G.right[0] + 3, 1.5, 0.13]} s={[3.2, 1.9, 1]} sh={false} /><M m={s.dark} p={[G.right[1] - 3, 1.25, 0.08]} s={[1.3, 2.5, 0.1]} />
        {[1.6, 4.0, 6.4, 8.4].map((x) => <M key={x} m={m.day} g={plane} p={[G.right[0] + x, 4.4, 0.13]} s={[1.2, 1.4, 1]} sh={false} />)}
        {[1.6, 3.6, 6.6, 8.6].map((x) => <M key={'w' + x} m={m.day} g={plane} p={[G.chain[0] + x, 4.6, 0.13]} s={[1.2, 1.4, 1]} sh={false} />)}
        <M m={s.trim} p={[(G.right[0] + G.right[1]) / 2, 6.05, 0.1]} s={[10.2, 0.2, 0.4]} />
      </group>
    </group>);
};

type P = {d: D; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export const SetBefore: React.FC<P> = ({d, f, st, tod}) => (<>
  <Set m={d.m} f={f} /><Town tod={tod} /><StreetClock hours={st.clock} />
  <Garage d={d} door={st.props.door} stock={st.props.stock} />
  {st.cars.map((c, i) => <Car key={i} c={c} />)}
  {st.carts.map((c, i) => <Cart key={'k' + i} m={d.m} c={c} f={f} />)}
</>);
export const SetAfter: React.FC<P> = ({d, st}) => (<>
  {st.props.boards.map((b) => <BoardV key={b.id} b={b} s={d.s} />)}
  {st.props.cans.map((c, i) => c.k > 0.001 && <group key={'can' + i} position={c.p} scale={c.k}>
    <mesh geometry={cyl} material={d.s.can[i % 6]} position={[0, 0.075, 0]} scale={[0.11, 0.15, 0.11]} castShadow /><mesh geometry={cyl} material={d.s.lid} position={[0, 0.155, 0]} scale={[0.115, 0.012, 0.115]} /></group>)}
  {st.props.coins.map((c, i) => c.k > 0.001 && <mesh key={'coin' + i} geometry={circ} material={d.s.coin} position={c.p} rotation={[0, c.spin, 0]} scale={0.09 * c.k} />)}
</>);
