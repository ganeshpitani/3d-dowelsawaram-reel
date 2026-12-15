// Shots 18-33.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { WALK_SPEED } from './chars.js';
import {
  Stage, Cam, camPath, useActor, Act, GlowLine, flat, Ring, Panel, Flow, Plots, Bars, Pin, BoxEdges, StoneWall,
  Waves, Pop, Flame, hdr, useLocal, CY, AMBER, RED, GREEN, GOLD, WHITE, popInF, spring, clamp, smooth, rng
} from './kit.jsx';
import { cuesOf, useCotton, CottonPortrait, Beam } from './shots_a.jsx';

const std = o => new THREE.MeshStandardMaterial(o);

function Table({ pos = [0, 0, 0], w = 1.6, d = 0.8, h = 0.82 }) {
  const m = useMemo(() => std({ color: 0x4a2e1a, roughness: 0.6 }), []);
  return (
    <group position={pos}>
      <mesh position={[0, h, 0]} material={m} castShadow receiveShadow><boxGeometry args={[w, 0.05, d]} /></mesh>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <mesh key={i} position={[a * (w / 2 - 0.06), h / 2, b * (d / 2 - 0.06)]} material={m} castShadow><boxGeometry args={[0.05, h, 0.05]} /></mesh>)}
    </group>
  );
}

// ======================================================================= s18 Ade technique tho, 1847 lo
export function S18({ shot }) {
  const c = cuesOf(shot);
  const cotton = useCotton([['handsBack', -1], ['present', c(8, 'technique'), { fade: 0.4 }]]);
  const plan = useMemo(() => ({
    b1: [[-0.85, 0.32, 0], [0.85, 0.22, 0]], b2: [[-0.85, -0.3, 0], [0.85, -0.38, 0]],
    weir: [[-0.25, 0.3, 0], [-0.05, 0.0, 0], [0.1, -0.34, 0]],
    apron: [[-0.15, 0.3, 0], [0.05, 0.0, 0], [0.2, -0.36, 0], [0.32, -0.36, 0], [0.17, 0.0, 0], [-0.03, 0.3, 0], [-0.15, 0.3, 0]],
    canal: [[0.85, 0.22, 0], [0.55, 0.1, 0], [0.4, 0.45, 0]],
  }), []);
  return (<>
    <Stage keyPos={[3, 6, 5]} target={[0, 1, -1]} />
    <Table pos={[0.2, 0, -0.5]} />
    <Panel pos={[0.2, 1.95, -1.0]} w={1.9} h={1.0} color={CY} t0={0} fill={0.08}>
      {Object.entries(plan).map(([k, p], i) => <GlowLine key={k} pts={p} color={k === 'weir' || k === 'apron' ? AMBER : CY} k={2.8} r={0.007} t0={c(8, 'technique') + i * 0.08} dur={0.6} seg={60} />)}
    </Panel>
    <Bars n={6} pos={[0.2, 0.86, -0.5]} w={0.09} gap={0.09} heights={[0.12, 0.16, 0.2, 0.24, 0.28, 0.34]} color={GOLD} k={1.8} t0={c(8, '1847')} stagger={0.05} />
    <Ring pos={[-0.18, 0.88, -0.5]} r={0.12} tube={0.006} color={GOLD} k={3} t0={c(8, '1847')} pulse />
    <Act a={cotton} pos={[-0.3, 0, 0.75]} rotY={0.35} look={t => ({ yaw: 0.3, pitch: -0.15 })} />
    <Cam fn={camPath([0.9, 1.5, 3.6], [0.5, 1.6, 3.0], { look: [0, 1.5, -0.6], dur: 1.4, fov: 38,
      beats: [{ t: c(8, 'technique'), pos: [0.4, 1.8, 2.4], look: [0.2, 1.9, -1.0], fov: 36, dur: 0.8 }, { t: c(8, '1847'), pos: [0.3, 1.5, 3.4], look: [-0.1, 1.2, -0.2], dur: 0.8 }] })} />
  </>);
}

// ======================================================================= s19 Dowleswaram daggara pani start chesaru.
export function S19({ shot }) {
  const c = cuesOf(shot);
  const cotton = useCotton([['present', -0.6], ['directWorks', c(8, 'daggara'), { fade: 0.5 }]]);
  const worker = useActor('worker', 'worker', [['inspectStone', -0.4], ['hammer', c(8, 'pani'), { fade: 0.3 }]], { seed: 6 });
  return (<>
    <Stage keyPos={[3, 7, 6]} gridFade={12} />
    <GlowLine pts={[[-9, 0.03, -2.4], [9, 0.03, -2.4]]} color={CY} k={2.4} r={0.03} t0={-9} seg={60} />
    <GlowLine pts={[[-9, 0.03, -5.6], [9, 0.03, -5.6]]} color={CY} k={2.4} r={0.03} t0={-9} seg={60} />
    <Flow pts={[[-10, 0, -4], [10, 0, -4]]} count={1200} spread={1.4} size={0.06} speed={0.06} t0={-9} />
    <Pin pos={[0.4, 0, -2.0]} color={GOLD} t0={0} h={0.9} />
    {[-2.4, -1.2, 0, 1.2, 2.4].map((x, i) => <Pop key={i} t0={c(8, 'daggara') + i * 0.07} pos={[x, 0, -2.6]}>
      <mesh position={[0, 0.3, 0]} material={hdr(AMBER, 2.6, 1, false)}><cylinderGeometry args={[0.02, 0.02, 0.6, 8]} /></mesh>
    </Pop>)}
    <StoneWall pos={[0, 0, -2.9]} len={5.2} h={0.3} d={0.6} rows={1} cols={12} t0={c(8, 'start')} stagger={0.03} />
    <Act a={worker} pos={[1.0, 0, -1.5]} rotY={Math.PI - 0.3} />
    <Act a={cotton} pos={[-0.3, 0, 0.6]} rotY={0.4} look={t => ({ yaw: 0.2, pitch: 0 })} />
    <Cam fn={camPath([-0.4, 2.6, 4.8], [0.0, 1.8, 3.9], { look: [0.3, 0.6, -2.0], lookTo: [0, 0.9, -1.4], dur: 2.0, fov: 40,
      beats: [{ t: c(8, 'start'), pos: [1.4, 1.3, 2.6], look: [0.6, 0.4, -2.6], fov: 38, dur: 0.8 }] })} />
  </>);
}

// ======================================================================= s20 Velalla mandi kooleelu, raallu, sunnam.
export function S20({ shot }) {
  const c = cuesOf(shot);
  const lanes = [[0.6, -0.9, 0.2], [1.3, -1.6, 0.9], [-0.2, -2.3, 0.5], [2.0, -1.2, 1.4], [0.9, -2.9, 0.0], [-0.8, -0.4, 1.1]];
  const stoneM = useMemo(() => std({ color: 0x8d8170, roughness: 0.85 }), []);
  const crew = lanes.map((l, i) => {
    const a = useActor('worker_lo', i % 2 ? 'worker2' : 'worker', [['carryHead', -l[2]]], { seed: 11 + i });
    useMemo(() => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.2), stoneM); s.castShadow = true; a.attach('head', s, [0, 0.2 * a.scale, 0.02]); }, []);
    return a;
  });
  const sacks = useMemo(() => std({ color: 0xe9e4d6, roughness: 0.95 }), []);
  return (<>
    <Stage keyPos={[3, 7, 6]} gridFade={12} shadowBox={9} />
    <StoneWall pos={[0, 0, -4.2]} len={6.5} h={0.8} d={0.7} rows={3} cols={14} t0={0} stagger={0.055} />
    <Flow pts={[[-10, 0, -5.6], [10, 0, -5.6]]} count={700} spread={0.9} size={0.06} speed={0.06} t0={-9} />
    {crew.map((a, i) => <Act key={i} a={a} pos={t => [-1.9 + lanes[i][0] * 0.8 + t * WALK_SPEED * 0.95, 0, lanes[i][1] + 0.4]} rotY={Math.PI / 2} />)}
    <Pop t0={c(8, 'raallu')} pos={[1.6, 0, 0.6]}>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} material={stoneM} castShadow position={[(i % 3 - 1) * 0.3, 0.08 + Math.floor(i / 3) * 0.14, (i % 2) * 0.1]} rotation-y={i * 0.7}><boxGeometry args={[0.28, 0.14, 0.22]} /></mesh>)}
      <Ring pos={[0, 0.02, 0]} r={0.55} color={AMBER} t0={-9} />
    </Pop>
    <Pop t0={c(8, 'sunnam')} pos={[-1.5, 0, 0.7]}>
      {[[-0.2, 0], [0.2, 0], [0, 0.3]].map(([x, z], i) => <mesh key={i} material={sacks} castShadow position={[x, 0.16, z]}><cylinderGeometry args={[0.15, 0.17, 0.32, 18]} /></mesh>)}
      <Ring pos={[0, 0.02, 0.1]} r={0.5} color={WHITE} t0={-9} />
    </Pop>
    <Cam fn={camPath([0.6, 2.4, 5.0], [0.2, 1.9, 4.2], { look: [0, 0.8, -1.6], dur: 2.0, fov: 42,
      beats: [{ t: c(8, 'raallu'), pos: [1.2, 1.6, 3.4], look: [1.0, 0.5, -0.4], fov: 40, dur: 0.6 }, { t: c(8, 'sunnam'), pos: [-0.9, 1.6, 3.5], look: [-1.2, 0.5, -0.2], dur: 0.6 }] })} />
  </>);
}

// ======================================================================= s21 Chala mandi officers "idi dabbu waste" annaru.
export function S21({ shot }) {
  const c = cuesOf(shot);
  const wst = c(9, 'waste');
  const o1 = useActor('officer', 'officer', [['idle', -1], ['dismissWave', c(9, 'officers'), { fade: 0.4 }]], { seed: 8 });
  const o2 = useActor('officer', 'officer2', [['handsBack', -1], ['crossShake', wst, { fade: 0.35 }]], { seed: 9 });
  const coinM = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0xd4a640, metalness: 0.9, roughness: 0.28 }), []);
  return (<>
    <Stage keyPos={[3, 6, 5]} rim={GOLD} rimI={2.2} pulse={t => t >= wst ? (t - wst) * 6 : 0} />
    <Bars n={6} pos={[0, 0.01, -1.8]} w={0.3} gap={0.12} heights={[1.0, 1.3, 1.6, 1.9, 2.2, 2.5]} color={GOLD} k={1.6} t0={0} stagger={0.06}
      drain={(t, i) => t >= wst - 1e-4 ? 1 - 0.85 * clamp(spring((t - wst) / 0.55 + 1 / 30 / 0.55)) * (0.6 + i * 0.08) : 1} />
    <Pop t0={c(9, 'dabbu')} pos={[1.25, 0, 0.3]}>
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} material={coinM} castShadow position={[0, 0.012 + i * 0.024, 0]}><cylinderGeometry args={[0.1, 0.1, 0.022, 28]} /></mesh>)}
    </Pop>
    <Ring pos={[0, 1.4, -1.75]} r={1.2} tube={0.02} color={RED} k={3} rot={[0, 0, 0]} t0={wst} pulse />
    <GlowLine pts={[[-0.85, 0.55, -1.7], [0.85, 2.25, -1.7]]} color={RED} k={3} r={0.03} t0={wst} dur={0.35} seg={20} />
    <Act a={o1} pos={[-0.55, 0, 0.5]} rotY={0.25} />
    <Act a={o2} pos={[0.5, 0, 0.1]} rotY={-0.3} />
    <Cam fn={camPath([0.2, 0.75, 4.2], [0.1, 0.9, 3.4], { look: [0, 1.35, -0.4], dur: 2.2, fov: 40,
      beats: [{ t: wst, pos: [0.3, 1.1, 3.9], fov: 42, dur: 0.6 }], shakeAt: [wst] })} />
  </>);
}

// ======================================================================= s22 Kani Cotton aagaledu. 1852 ki
export function S22({ shot }) {
  const c = cuesOf(shot);
  const ag = c(9, 'aagaledu');
  const cotton = useCotton([['handsBack', -1], ['directWorks', ag, { fade: 0.4 }]]);
  return (<>
    <Stage keyPos={[3, 6, 5]} keyI={2.8} rimI={3.2} pulse={t => t >= c(10, '1852') ? (t - c(10, '1852')) * 6 : 0} />
    <StoneWall pos={[0, 0, -2.6]} len={6.4} h={0.9} d={0.8} rows={3} cols={14} t0={ag} stagger={0.022} />
    <Bars n={6} pos={[0, 0.01, -1.2]} w={0.18} gap={0.22} heights={[0.3, 0.42, 0.54, 0.66, 0.78, 1.1]} color={CY} k={2} t0={ag + 0.1} stagger={0.12} />
    <Ring pos={[1.0, 0.03, -1.2]} r={0.35} color={GOLD} k={3} t0={c(10, '1852')} pulse />
    <Beam pos={[0, 5, 0.3]} h={5} r={0.9} t0={c(9, 'Cotton')} />
    <Act a={cotton} pos={[0, 0, 0.3]} rotY={0.1} look={t => ({ yaw: 0, pitch: t >= ag ? -0.08 : 0.05 })} />
    <Cam fn={camPath([0.4, 0.8, 3.8], [0.3, 1.0, 3.0], { look: [0, 1.4, 0], dur: 1.6, fov: 36,
      beats: [{ t: ag, pos: [0.6, 1.2, 3.6], look: [0, 1.2, -1.0], fov: 40, dur: 0.9 }, { t: c(10, '1852'), pos: [0.9, 1.4, 3.2], look: [0.15, 1.0, -0.8], dur: 0.7 }] })} />
  </>);
}

// ======================================================================= s23 anicut ready. Godavari neeru
export function S23({ shot }) {
  const c = cuesOf(shot);
  const rd = c(10, 'ready');
  const cotton = useCotton([['handsBack', -1], ['present', rd, { fade: 0.4 }]]);
  const over = n => Array.from({ length: n }, (_, i) => { const x = -4.5 + 9 * i / (n - 1); return [[x, 0.25, -4.5], [x, 0.72, -2.5], [x, 0.66, -2.0], [x, 0.08, -1.2]]; });
  return (<>
    <Stage keyPos={[3, 7, 6]} gridFade={12} pulse={t => t >= rd ? (t - rd) * 7 : 0} shadowBox={9} />
    <StoneWall pos={[0, 0, -2.3]} len={10} h={0.6} d={0.7} rows={2} cols={24} t0={-9} />
    <GlowLine pts={[[-5, 0.62, -2.3], [5, 0.62, -2.3]]} color={GREEN} k={3} r={0.02} t0={rd} dur={0.6} seg={60} />
    <Flow pts={[[-6, 0, -5], [6, 0, -5]]} count={900} spread={1.4} size={0.06} speed={0.05} t0={-9} />
    {over(6).map((p, i) => <Flow key={i} pts={p} count={140} spread={0.4} size={0.045} speed={0.55} flatY={false} color={WHITE} k={2.4} t0={i % 2 ? c(10, 'Godavari') : c(10, 'neeru')} seed={20 + i} />)}
    <Ring pos={[0, 0.03, -1.4]} r={1.6} color={GREEN} k={3} t0={rd} />
    <Act a={cotton} pos={[0.55, 0, 0.9]} rotY={-0.45} look={t => ({ yaw: -0.4, pitch: 0.05 })} />
    <Cam fn={camPath([2.4, 1.4, 4.2], [1.8, 1.7, 3.5], { look: [0.2, 0.8, -1.6], dur: 1.4, fov: 40,
      beats: [{ t: rd, pos: [0.8, 3.0, 4.4], look: [0, 0.4, -2.2], fov: 44, dur: 0.9 }, { t: c(10, 'neeru'), pos: [-0.6, 1.8, 2.4], look: [0, 0.4, -2.2], dur: 0.7 }] })} />
  </>);
}

// ======================================================================= s24 canals lo, polalloki parugettindi.
export function S24({ shot }) {
  const c = cuesOf(shot);
  const pl = c(10, 'polalloki');
  const farmer = useActor('farmer', 'farmer', [['idle2', -1], ['cheer', c(10, 'parugettindi'), { fade: 0.3 }]], { seed: 3 });
  const canals = useMemo(() => [
    [[-3, 0, -4], [-3.2, 0, -2], [-2.4, 0, 0], [-2.8, 0, 2]], [[-0.5, 0, -4], [-0.2, 0, -1.5], [0.4, 0, 0.5], [0.1, 0, 2.5]],
    [[2.2, 0, -4], [2.6, 0, -2], [3.4, 0, 0], [3.0, 0, 2]],
  ], []);
  return (<>
    <Stage keyPos={[3, 8, 6]} gridFade={14} shadowBox={9} />
    <GlowLine pts={[[-8, 0.03, -4.2], [8, 0.03, -4.2]]} color={CY} k={2.8} r={0.06} t0={-9} seg={60} />
    <Flow pts={[[-9, 0, -4.2], [9, 0, -4.2]]} count={700} spread={0.4} size={0.06} speed={0.06} t0={-9} />
    {canals.map((p, i) => <React.Fragment key={i}>
      <GlowLine pts={p.map(([x, y, z]) => [x, 0.03, z])} color={CY} k={3} r={0.035} t0={i * 0.12} dur={0.8} seg={120} />
      <Flow pts={p} count={260} spread={0.08} size={0.05} speed={0.35} t0={0.1 + i * 0.12} grow={1.0} color={WHITE} />
    </React.Fragment>)}
    <Plots nx={4} nz={5} cell={0.55} center={[-1.4, 0.6]} t0={-9} tGreen={pl} origin={[-2.4, 0]} wave={3} />
    <Plots nx={4} nz={5} cell={0.55} center={[1.8, 0.6]} t0={-9} tGreen={pl + 0.1} origin={[0.4, 0.5]} wave={3} />
    <Act a={farmer} pos={[-0.3, 0, 2.4]} rotY={0.2} />
    <Cam fn={camPath([0.5, 6.5, 6.0], [0.3, 4.2, 5.6], { look: [0, 0, -0.8], lookTo: [0, 0.4, 0.4], dur: 2.4, fov: 42,
      beats: [{ t: pl, pos: [0.6, 2.6, 5.2], look: [0, 0.8, 1.2], fov: 40, dur: 0.8 }] })} />
  </>);
}

// ======================================================================= s25 Endipoyina bhoomi antha pachani vari polaluga maarindi.
export function S25({ shot }) {
  const c = cuesOf(shot);
  const farmer = useActor('farmer', 'farmer2', [['lookSky', -0.6], ['plant', c(11, 'pachani'), { fade: 0.4 }], ['cheer', c(11, 'maarindi'), { fade: 0.35 }]], { seed: 3 });
  return (<>
    <Stage keyPos={[3, 7, 5]} keyC={0xfff4e0} rim={GREEN} rimI={2.0} grid={GREEN} gridK={0.8} pulse={t => t >= c(11, 'pachani') ? (t - c(11, 'pachani')) * 4 : 0} />
    <Plots nx={12} nz={10} cell={0.6} center={[0, -1.6]} dry={0x6b4a2a} green={0x3fae4a} tGreen={c(11, 'pachani')} origin={[0, 0.4]} wave={3.5} crack={0.5} t0={-9} />
    <Ring pos={[0, 0.03, 0.4]} r={0.6} color={GREEN} k={3} t0={c(11, 'vari')} />
    <Act a={farmer} pos={[0.2, 0, 0.6]} rotY={-0.2} />
    <Cam fn={camPath([1.0, 1.2, 3.8], [0.7, 1.5, 3.2], { look: [0, 0.8, -0.6], dur: 1.8, fov: 40,
      beats: [{ t: c(11, 'pachani'), pos: [0.2, 2.6, 4.2], look: [0, 0.2, -1.6], fov: 44, dur: 1.0 }, { t: c(11, 'maarindi'), pos: [0.6, 1.4, 2.9], look: [0.2, 1.0, 0.2], fov: 38, dur: 0.8 }] })} />
  </>);
}

// ======================================================================= s26 Ippudu daadapu 10 lakh ekaralu ee
export function S26({ shot }) {
  const c = cuesOf(shot);
  const farmer = useActor('farmer', 'farmer', [['cheer', -0.3]], { seed: 3 });
  return (<>
    <Stage keyPos={[3, 9, 5]} rim={GREEN} rimI={2.0} grid={GREEN} gridK={0.7} gridFade={14} shadowBox={10} pulse={t => t >= c(11, 'lakh') ? (t - c(11, 'lakh')) * 9 : 0} />
    <Plots nx={22} nz={22} cell={0.5} center={[0, 0]} dry={0x6b4a2a} green={0x3fae4a} tGreen={c(11, '10')} origin={[0, 0]} wave={7} t0={-9} />
    {[0, 1, 2].map(i => <Ring key={i} pos={[0, 0.25, 0]} r={1.6 + i * 1.6} tube={0.025} color={GOLD} k={2.8} t0={c(11, i ? 'ekaralu' : 'lakh') + i * 0.1} spin={0.2} />)}
    <Act a={farmer} pos={[0, 0.12, 0]} rotY={0.3} />
    <Cam fn={camPath([0.4, 2.6, 3.6], [0.6, 7.5, 6.2], { look: [0, 0.9, 0], lookTo: [0, 0, -0.5], dur: 2.2, fov: 40, fovTo: 46 })} />
  </>);
}

// ======================================================================= s27 neetitho pandutunnayi. Anduke Godavari delta ni
export function S27({ shot }) {
  const c = cuesOf(shot);
  const woman = useActor('woman', 'woman2', [['plant', -0.4], ['present', c(12, 'Godavari'), { fade: 0.4 }]], { seed: 2 });
  const trunk = [[0, 0, -9], [-0.3, 0, -5], [0, 0, -2.5]];
  const branches = useMemo(() => [-3.6, -1.4, 0.8, 3.2].map((x, i) => [[0, 0, -2.5], [x * 0.4, 0, 0], [x * 0.8, 0, 2.2], [x, 0, 4.2]]), []);
  return (<>
    <Stage keyPos={[3, 9, 6]} gridFade={15} shadowBox={9} />
    <GlowLine pts={trunk.map(([x, y, z]) => [x, 0.03, z])} color={CY} k={3} r={0.07} t0={-9} seg={80} />
    <Flow pts={trunk} count={500} spread={0.25} size={0.07} speed={0.12} t0={-9} />
    {branches.map((p, i) => <React.Fragment key={i}>
      <GlowLine pts={p.map(([x, y, z]) => [x, 0.03, z])} color={CY} k={3} r={0.045} t0={c(12, 'Anduke') + i * 0.1} dur={0.8} seg={100} />
      <Flow pts={p} count={220} spread={0.12} size={0.05} speed={0.3} t0={c(12, 'Anduke') + 0.1 + i * 0.1} />
    </React.Fragment>)}
    {[-2.4, -0.3, 2.0].map((x, i) => <Plots key={i} nx={3} nz={4} cell={0.5} center={[x, 2.4]} tGreen={c(11, 'pandutunnayi')} origin={[x, 0]} t0={-9} />)}
    <Waves pos={[0, 0.04, 4.6]} n={5} len={10} gapZ={0.4} t0={-9} />
    <GlowLine pts={[[0, 0.06, -2.5], [-4.2, 0.06, 4.4], [4.2, 0.06, 4.4]]} closed color={GOLD} k={3} r={0.03} t0={c(12, 'delta')} dur={0.8} seg={90} />
    <Act a={woman} pos={[0.6, 0, 0.6]} rotY={-0.4} />
    <Cam fn={camPath([1.6, 1.6, 3.6], [1.2, 2.2, 3.4], { look: [0.4, 1.0, 0], dur: 1.4, fov: 40,
      beats: [{ t: c(12, 'Anduke'), pos: [0.2, 7.0, 7.8], look: [0, 0, 0.2], fov: 44, dur: 1.1 }, { t: c(12, 'delta'), fov: 40, dur: 0.6 }] })} />
  </>);
}

// ======================================================================= s28 Rice Bowl of Andhra Pradesh antaru.
export function Rice({ count = 1400, rad = 1, height = 0.4, t0 = 0, glow = 0, seed = 3, pos = [0, 0, 0] }) {
  const { mesh, pts } = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: 0xf6f0e2, roughness: 0.5, emissive: new THREE.Color(0) });
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), m, count);
    mesh.castShadow = true;
    const R = rng(seed), pts = [];
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(R()) * rad, a = R() * Math.PI * 2, h = height * Math.sqrt(Math.max(0, 1 - (r / rad) ** 2)) * (0.7 + 0.3 * R());
      pts.push([Math.cos(a) * r, h, Math.sin(a) * r, R() * Math.PI, h / height]);
    }
    return { mesh, pts };
  }, []);
  const M = useMemo(() => new THREE.Matrix4(), []), Q = useMemo(() => new THREE.Quaternion(), []), E = useMemo(() => new THREE.Euler(), []), S = useMemo(() => new THREE.Vector3(), []), P = useMemo(() => new THREE.Vector3(), []);
  useLocal(t => {
    for (let i = 0; i < count; i++) {
      const p = pts[i], s = popInF(t, t0 + p[4] * 0.5, 0.5);
      P.set(p[0], p[1] + (1 - Math.min(1, s)) * 0.3, p[2]); E.set(0, p[3], 0.3); Q.setFromEuler(E);
      S.set(0.022 * rad * s, 0.0085 * rad * s, 0.0085 * rad * s).multiplyScalar(rad < 0.5 ? 2.4 : 1); M.compose(P, Q, S); mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
    const g = typeof glow === 'function' ? glow(t) : glow;
    mesh.material.emissive.setRGB(0.5 * g, 0.42 * g, 0.2 * g);
  });
  return <group position={pos}><primitive object={mesh} /></group>;
}
export function S28({ shot }) {
  const c = cuesOf(shot);
  const farmer = useActor('farmer', 'farmer', [['idle', -1], ['cheer', c(12, 'antaru'), { fade: 0.3 }]], { seed: 3 });
  const woman = useActor('woman', 'woman', [['namaste', c(12, 'Pradesh'), { fade: 0.4 }]], { seed: 2 });
  const bowl = useMemo(() => {
    const pts = [[0, 0], [0.45, 0.02], [0.8, 0.12], [1.05, 0.32], [1.18, 0.55], [1.22, 0.62], [1.17, 0.62], [1.12, 0.56], [1.0, 0.36], [0.76, 0.18], [0.42, 0.08], [0, 0.06]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 96);
  }, []);
  const brass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0xc89434, metalness: 0.9, roughness: 0.26, clearcoat: 0.4, side: THREE.DoubleSide }), []);
  const andhra = useMemo(() => flat([[-3.6, -3.4], [-1.2, -4.2], [1.6, -3.8], [3.4, -2.2], [3.2, 0.4], [1.8, 2.4], [-0.6, 3.0], [-2.8, 1.6], [-3.8, -0.8]], 0.04), []);
  return (<>
    <Stage keyPos={[3, 7, 5]} keyC={0xfff0d8} keyI={2.8} rim={GOLD} rimI={2.4} grid={GOLD} gridK={0.7} />
    <Pop t0={-9} pos={[0, 0.0, -0.8]}>
      <mesh geometry={bowl} material={brass} castShadow receiveShadow />
      <Ring pos={[0, 0.62, 0]} r={1.2} tube={0.012} color={GOLD} k={3} t0={c(12, 'Rice')} />
      <Rice pos={[0, 0.5, 0]} rad={1.08} height={0.42} t0={c(12, 'Bowl')} glow={t => t >= c(12, 'antaru') ? 0.4 * clamp(spring((t - c(12, 'antaru')) / 0.6)) : 0} />
    </Pop>
    <GlowLine pts={andhra} closed color={GOLD} k={2.6} r={0.03} t0={c(12, 'Andhra')} dur={0.9} seg={160} />
    <Act a={farmer} pos={[-1.15, 0, 0.9]} rotY={0.5} />
    <Act a={woman} pos={[1.2, 0, 0.8]} rotY={-0.55} />
    <Cam fn={camPath([0.2, 2.6, 4.6], [0.0, 2.2, 3.9], { look: [0, 0.6, -0.6], dur: 1.6, fov: 40,
      beats: [{ t: c(12, 'Bowl'), pos: [0.3, 2.8, 2.8], look: [0, 0.5, -0.8], fov: 38, dur: 0.8 }, { t: c(12, 'Andhra'), pos: [0.2, 4.8, 5.6], look: [0, 0.2, -0.8], fov: 44, dur: 1.0 }] })} />
  </>);
}

// ======================================================================= s29 Dowleswaram Cotton Museum lo, aayana vaadina
function Pedestal({ pos, h = 1.0, w = 0.6, t0 = -9, glass = true, children }) {
  const m = useMemo(() => std({ color: 0x1c232c, roughness: 0.4, metalness: 0.3 }), []);
  const g = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.08, roughness: 0.02, depthWrite: false }), []);
  return (
    <group position={pos}>
      <mesh position={[0, h / 2, 0]} material={m} castShadow receiveShadow><boxGeometry args={[w, h, w]} /></mesh>
      <BoxEdges size={[w + 0.01, 0.02, w + 0.01]} pos={[0, h, 0]} color={CY} t0={t0} />
      {glass && <><mesh position={[0, h + 0.3, 0]} material={g}><boxGeometry args={[w * 0.92, 0.6, w * 0.92]} /></mesh><BoxEdges size={[w * 0.92, 0.6, w * 0.92]} pos={[0, h + 0.3, 0]} color={WHITE} k={1.4} r={0.004} t0={t0} /></>}
      <group position={[0, h, 0]}>{children}</group>
    </group>
  );
}
export function S29({ shot }) {
  const c = cuesOf(shot);
  const kid = useActor('child', 'child', [['walk', -0.2], ['childPoint', c(13, 'Museum'), { fade: 0.4 }]], { seed: 5 });
  const kz = t => { const u = clamp((t + 0.2) / (c(13, 'Museum') + 0.2)); return 1.6 - 0.8 * (1 - (1 - u) * (1 - u)); };
  return (<>
    <Stage keyPos={[2, 6, 4]} keyI={1.6} rimI={2.4} fillI={0.25} target={[0, 1, -1]} gridFade={8} />
    {[-2.2, -0.75, 0.75, 2.2].map((x, i) => <React.Fragment key={i}><Pedestal pos={[x, 0, -1.2]} t0={i * 0.12} /><Beam pos={[x, 4.5, -1.2]} h={4.5} r={0.5} opacity={0.06} t0={-9} /></React.Fragment>)}
    <Panel pos={[0, 2.35, -2.6]} w={0.9} h={1.1} color={GOLD} t0={c(13, 'aayana')} fill={0.05}>
      <group scale={1.7}><CottonPortrait t0={c(13, 'aayana') + 0.05} /></group>
    </Panel>
    <Ring pos={[0, 0.03, -1.2]} r={2.8} color={CY} k={1.6} t0={c(13, 'Museum')} />
    <Act a={kid} pos={t => [0.25, 0, kz(t)]} rotY={Math.PI} look={t => ({ yaw: 0, pitch: -0.25 })} />
    <Cam fn={camPath([1.2, 1.3, 4.6], [0.7, 1.5, 3.6], { look: [0, 1.2, -1.2], dur: 1.6, fov: 40,
      beats: [{ t: c(13, 'aayana'), look: [0, 1.9, -2.2], pos: [0.4, 1.6, 3.2], fov: 38, dur: 0.6 }] })} />
  </>);
}

// ======================================================================= s30 tools, anicut model ippatiki chudochu.
function Theodolite() {
  const brass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.9, roughness: 0.26 }), []);
  const wood = useMemo(() => std({ color: 0x6b4426, roughness: 0.6 }), []);
  return (<group scale={0.9}>
    {[0, 1, 2].map(i => <mesh key={i} material={wood} position={[Math.cos(i * 2.1) * 0.08, 0.14, Math.sin(i * 2.1) * 0.08]} rotation={[Math.sin(i * 2.1) * 0.5, 0, -Math.cos(i * 2.1) * 0.5]} castShadow><cylinderGeometry args={[0.008, 0.01, 0.3, 6]} /></mesh>)}
    <mesh material={brass} position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.05, 0.06, 0.05, 20]} /></mesh>
    <mesh material={brass} position={[0, 0.36, 0]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.022, 0.026, 0.24, 16]} /></mesh>
  </group>);
}
export function S30({ shot }) {
  const c = cuesOf(shot);
  const kid = useActor('child', 'child', [['idle', -1], ['childPoint', c(13, 'model'), { fade: 0.4 }]], { seed: 5 });
  const dad = useActor('farmer', 'farmer2', [['guideChild', -1]], { seed: 3 });
  const brass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.9, roughness: 0.26 }), []);
  const wood = useMemo(() => std({ color: 0x8a5a30, roughness: 0.6 }), []);
  return (<>
    <Stage keyPos={[2, 6, 4]} keyI={1.6} rimI={2.4} fillI={0.25} target={[0, 1, -1]} gridFade={8} />
    <Pedestal pos={[-1.5, 0, -1.0]}><Pop t0={0}><Theodolite /></Pop></Pedestal>
    <Pedestal pos={[-0.5, 0, -1.4]}><Pop t0={0.15} pos={[0, 0.05, 0]}><mesh material={brass} rotation-x={-Math.PI / 2} castShadow><torusGeometry args={[0.12, 0.012, 10, 40]} /></mesh><mesh material={hdr(RED, 2.5, 1, false)} position={[0, 0.01, 0]}><boxGeometry args={[0.2, 0.006, 0.02]} /></mesh></Pop></Pedestal>
    <Pedestal pos={[0.5, 0, -1.4]}><Pop t0={0.3} pos={[0, 0.03, 0]}><mesh material={wood} castShadow rotation-y={0.4}><boxGeometry args={[0.4, 0.02, 0.06]} /></mesh></Pop></Pedestal>
    <Pedestal pos={[1.55, 0, -1.0]} w={0.9} h={0.9}>
      <StoneWall pos={[0, 0.02, 0]} len={0.75} h={0.12} d={0.14} rows={2} cols={8} t0={c(13, 'anicut')} stagger={0.02} drop={0.3} />
      <Flow pts={[[-0.4, 0.03, -0.25], [0.4, 0.03, -0.25]]} count={60} spread={0.1} size={0.02} speed={0.4} t0={c(13, 'anicut')} />
      <Ring pos={[0, 0.02, 0]} r={0.38} color={GOLD} k={3} t0={c(13, 'model')} pulse />
    </Pedestal>
    {[-1.5, -0.5, 0.5, 1.55].map((x, i) => <Beam key={i} pos={[x, 4.5, i === 0 || i === 3 ? -1.0 : -1.4]} h={4.5} r={0.5} opacity={0.06} t0={-9} />)}
    <Act a={dad} pos={[-0.35, 0, 0.85]} rotY={Math.PI + 0.2} />
    <Act a={kid} pos={[0.35, 0, 0.55]} rotY={Math.PI - 0.5} />
    <Cam fn={camPath([-1.2, 1.6, 3.2], [-0.6, 1.55, 2.8], { look: [-0.6, 1.0, -1.0], dur: 1.0, fov: 38,
      beats: [{ t: c(13, 'anicut'), pos: [0.9, 1.5, 2.4], look: [1.4, 0.95, -1.0], fov: 36, dur: 0.6 }, { t: c(13, 'chudochu'), pos: [1.45, 1.4, 1.2], look: [1.55, 0.92, -1.0], fov: 34, dur: 0.8 }] })} />
  </>);
}

// ======================================================================= s31 Raithulu aayanni ippatiki "Cotton Dora" ani pilustharu.
export function S31({ shot }) {
  const c = cuesOf(shot);
  const statue = useActor('cotton', 'statue', [['handsBack', -3]], { seed: 0 });
  const f1 = useActor('farmer', 'farmer', [['garland', c(14, 'Cotton'), { fade: 0.3 }]], { seed: 2 });
  const f2 = useActor('farmer', 'farmer2', [['namaste', -0.6]], { seed: 4 });
  const w1 = useActor('woman', 'woman', [['idle2', -1], ['namaste', c(14, 'aayanni'), { fade: 0.4 }]], { seed: 6 });
  const stone = useMemo(() => std({ color: 0x3a3f46, roughness: 0.55, metalness: 0.2 }), []);
  return (<>
    <Stage keyPos={[-3, 7, 6]} keyC={0xffe2b0} keyI={2.8} rim={GOLD} rimI={3.0} grid={GOLD} gridK={0.8} target={[0, 1.6, 0]} />
    <mesh position={[0, 0.6, 0]} material={stone} castShadow receiveShadow><boxGeometry args={[1.2, 1.2, 1.2]} /></mesh>
    <mesh position={[0, 1.22, 0]} material={stone} castShadow receiveShadow><boxGeometry args={[1.4, 0.06, 1.4]} /></mesh>
    <BoxEdges size={[1.41, 0.07, 1.41]} pos={[0, 1.22, 0]} color={GOLD} k={2.6} t0={-9} />
    <Act a={statue} pos={[0, 1.25, 0]} look={() => ({ yaw: 0, pitch: -0.04 })} />
    <Beam pos={[0, 6, 0]} h={6} r={1.3} color={GOLD} opacity={0.08} t0={-9} />
    {[0, 1, 2].map(i => <Ring key={i} pos={[0, 1.4 + i * 0.6, 0]} r={0.75 - i * 0.1} tube={0.012} color={GOLD} k={3} t0={c(14, 'Cotton') + i * 0.1} spin={0.5} />)}
    <Ring pos={[0, 3.35, 0]} r={0.3} tube={0.015} color={GOLD} k={3.2} rot={[0, 0, 0]} t0={c(14, 'Dora')} pulse />
    <Act a={f1} pos={[0.42, 0, 1.12]} rotY={Math.PI + 0.32} />
    <Act a={f2} pos={[-0.64, 0, 1.48]} rotY={Math.PI * 0.86} />
    <Act a={w1} pos={[0.66, 0, 1.62]} rotY={-Math.PI * 0.86} />
    <Cam fn={camPath([0.5, 1.0, 5.6], [0.4, 1.3, 4.8], { look: [0, 2.0, 0], dur: 1.6, fov: 38,
      beats: [{ t: c(14, 'Cotton'), pos: [0.2, 1.1, 3.9], look: [0, 2.35, 0], fov: 36, dur: 1.0 }, { t: c(14, 'pilustharu'), pos: [-0.6, 1.4, 4.2], dur: 0.8 }] })} />
  </>);
}

// ======================================================================= s32 Next time meeru annam tinetappudu gurthupettukondi...
function Plate({ pos, t0 = -9, glow = 0 }) {
  const steel = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0xc9ced4, metalness: 0.95, roughness: 0.18 }), []);
  return (
    <group position={pos}>
      <mesh material={steel} position={[0, 0.01, 0]} castShadow receiveShadow><cylinderGeometry args={[0.2, 0.18, 0.02, 48]} /></mesh>
      <Rice pos={[0, 0.02, 0]} rad={0.11} height={0.06} count={260} t0={t0} glow={glow} seed={8} />
    </group>
  );
}
export function S32({ shot }) {
  const c = cuesOf(shot);
  const kid = useActor('child', 'child', [['eat', -0.4]], { seed: 4 });
  const mom = useActor('woman', 'woman', [['sitCross', -1], ['namaste', c(15, 'gurthupettukondi'), { fade: 0.5 }]], { seed: 6 });
  const g = c(15, 'annam');
  return (<>
    <Stage keyPos={[-3, 4, 3]} keyC={0xffd59e} keyI={2.4} rim={AMBER} rimI={2.0} grid={AMBER} gridK={0.6} target={[0, 0.4, 0]} bg={[0x140c06, 0x020101]} horizon={0x3a2008} />
    <Plate pos={[0.31, 0, 0.44]} glow={t => t >= g ? 0.5 * clamp(spring((t - g) / 0.5 + 1 / 30 / 0.5)) : 0} />
    {[0, 1, 2].map(i => <Ring key={i} pos={[0.31, 0.15 + i * 0.25, 0.44]} r={0.22 + i * 0.06} tube={0.006} color={GOLD} k={3} t0={c(15, 'gurthupettukondi') + i * 0.12} spin={0.6} />)}
    <Act a={kid} pos={[0.48, 0, 0.16]} rotY={-0.48} />
    <Act a={mom} pos={[-0.45, 0, -0.3]} rotY={0.4} />
    <Cam fn={camPath([0.9, 0.9, 2.6], [0.7, 0.85, 2.1], { look: [0.2, 0.5, 0.1], dur: 1.6, fov: 36,
      beats: [{ t: g, pos: [0.55, 0.85, 1.6], look: [0.33, 0.25, 0.4], fov: 34, dur: 0.8 }, { t: c(15, 'gurthupettukondi'), pos: [0.9, 1.1, 2.2], look: [0.3, 0.6, 0.3], fov: 36, dur: 0.9 }] })} />
  </>);
}

// ======================================================================= s33 aa annam lo konchem Cotton kastam kuda undi.
export function S33({ shot }) {
  const c = cuesOf(shot);
  const ct = c(15, 'Cotton');
  const cotton = useCotton([['handsBack', -1]]);
  const kid = useActor('child', 'child', [['eat', 0.9]], { seed: 4 });
  const holo = useMemo(() => ({
    river: [[-0.32, 0.25, 0.3], [-0.1, 0.25, 0.32], [0.1, 0.25, 0.28], [0.32, 0.25, 0.3]],
    weir: [[-0.26, 0.3, 0.44], [0.26, 0.3, 0.44]],
  }), []);
  return (<>
    <Stage keyPos={[-3, 4, 3]} keyC={0xffd59e} keyI={2.4} rim={GOLD} rimI={2.4} grid={GOLD} gridK={0.6} target={[0, 0.4, 0]} bg={[0x140c06, 0x020101]} horizon={0x3a2008} />
    <Plate pos={[0, 0, 0.44]} glow={t => 0.35 + 0.35 * (t >= ct ? clamp(spring((t - ct) / 0.5 + 1 / 30 / 0.5)) : 0)} />
    <GlowLine pts={holo.river} color={CY} k={3} r={0.006} t0={ct} dur={0.5} seg={40} />
    <GlowLine pts={holo.weir} color={AMBER} k={3} r={0.008} t0={ct + 0.08} dur={0.4} seg={20} />
    <Pop t0={ct} pos={[0, 0.3, 0.44]}><StoneWall len={0.42} h={0.06} d={0.06} rows={1} cols={8} t0={-9} /></Pop>
    {[0, 1, 2].map(i => <Ring key={i} pos={[0, 0.12 + i * 0.12, 0.44]} r={0.26 + i * 0.05} tube={0.006} color={GOLD} k={3} t0={c(15, 'kastam') + i * 0.1} spin={0.5} />)}
    <Act a={kid} pos={[0.15, 0, -0.25]} rotY={0} />
    <Act a={cotton} pos={[-0.9, 0, -1.6]} rotY={0.3} scale={t => popInF(t, ct, 0.9)} look={() => ({ yaw: 0.2, pitch: 0.18 })} />
    <Beam pos={[-0.9, 4.5, -1.6]} h={4.5} r={0.8} color={GOLD} opacity={0.07} t0={ct} />
    <Cam fn={camPath([0.25, 0.75, 1.9], [0.15, 0.62, 1.35], { look: [0, 0.3, 0.3], lookTo: [-0.1, 0.5, 0.1], dur: 1.8, fov: 36,
      beats: [{ t: ct, look: [-0.3, 0.75, -0.3], pos: [0.3, 0.75, 1.6], fov: 40, dur: 0.9 }] })} />
  </>);
}
