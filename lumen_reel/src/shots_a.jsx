// Shots 01-17. Every cue is T(line, word[, occurrence]) from the force-aligned script -> exact frame.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { T, go } from './timeline.js';
import {
  Stage, Cam, camPath, useActor, Act, GlowLine, flat, Ring, Panel, Flow, Plots, Bars, Pin, BoxEdges, StoneWall,
  Sand, Waves, Pop, Flame, hdr, useLocal, CY, AMBER, RED, GREEN, GOLD, WHITE, popInF, spring, clamp, wob, softBack, rng, smooth
} from './kit.jsx';

export const cuesOf = shot => (l, w, o = 0) => T(l, w, o) - shot.start;
const std = o => new THREE.MeshStandardMaterial(o);

// ---------- shared props ----------
export function topi() {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: 0xe6dec8, roughness: 0.78, sheen: 0.45 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.098, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m);
  dome.scale.set(1.0, 0.92, 1.16); dome.castShadow = true; g.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.185, 0.014, 40), m);
  brim.scale.set(1, 1, 1.14); brim.position.y = -0.004; brim.castShadow = true; g.add(brim);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.099, 0.099, 0.022, 32), std({ color: 0x5c4830, roughness: 0.7 }));
  band.scale.set(1, 1, 1.16); band.position.y = 0.012; g.add(band);
  return g;
}
export const withTopi = a => { a.attach('head', topi(), [0, 0.140 * a.scale / 1.028, -0.008]); return a; };
export function useCotton(plays, opts = { seed: 4 }) {
  const a = useActor('cotton', 'cotton', plays, opts);
  useMemo(() => withTopi(a), []);
  return a;
}

export function House({ pos, t0 = 0, s = 1, color = AMBER }) {
  const wire = useMemo(() => { const m = hdr(color, 2.2, 0.9); m.wireframe = true; return m; }, []);
  const win = useMemo(() => hdr(0xffc070, 3, 0.95, false), []);
  return (
    <Pop t0={t0} pos={pos} scale={s}>
      <BoxEdges size={[0.36, 0.26, 0.3]} pos={[0, 0.13, 0]} color={color} t0={-9} />
      <mesh position={[0, 0.355, 0]} rotation-y={Math.PI / 4} material={wire}><coneGeometry args={[0.27, 0.19, 4, 1]} /></mesh>
      <mesh position={[0, 0.1, 0.152]} material={win}><planeGeometry args={[0.07, 0.11]} /></mesh>
    </Pop>
  );
}

// line-drawing portrait of Cotton (frock coat, side whiskers) in a 0.5 x 0.62 local frame
export function CottonPortrait({ t0 = 0, color = GOLD, k = 2.6, r = 0.0045 }) {
  const P = useMemo(() => {
    const ell = (cx, cy, rx, ry, n = 40, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a), 0]; });
    return {
      head: ell(0, 0.06, 0.085, 0.112),
      hair: ell(0, 0.075, 0.095, 0.125, 30, 0.15, Math.PI - 0.15),
      whiskL: [[-0.085, 0.05, 0], [-0.092, -0.01, 0], [-0.07, -0.055, 0]],
      whiskR: [[0.085, 0.05, 0], [0.092, -0.01, 0], [0.07, -0.055, 0]],
      sh: [[-0.23, -0.31, 0], [-0.2, -0.17, 0], [-0.09, -0.105, 0], [0, -0.12, 0], [0.09, -0.105, 0], [0.2, -0.17, 0], [0.23, -0.31, 0]],
      collar: [[-0.06, -0.1, 0], [0, -0.2, 0], [0.06, -0.1, 0]],
      lapL: [[-0.04, -0.15, 0], [-0.1, -0.31, 0]], lapR: [[0.04, -0.15, 0], [0.1, -0.31, 0]],
      eyeL: [[-0.045, 0.07, 0], [-0.02, 0.07, 0]], eyeR: [[0.02, 0.07, 0], [0.045, 0.07, 0]],
      nose: [[0, 0.06, 0], [-0.008, 0.02, 0], [0.006, 0.012, 0]], mouth: [[-0.025, -0.02, 0], [0.025, -0.02, 0]],
    };
  }, []);
  const order = ['head', 'hair', 'sh', 'collar', 'whiskL', 'whiskR', 'lapL', 'lapR', 'eyeL', 'eyeR', 'nose', 'mouth'];
  return <>{order.map((n, i) => <GlowLine key={n} pts={P[n]} closed={n === 'head'} color={color} k={k} r={r} t0={t0 + i * 0.04} dur={0.7} seg={60} />)}</>;
}

export function PhotoFrame({ pos, rot = [0, 0, 0], t0 = 0, drawAt = 0, w = 0.5, h = 0.62, glow = GOLD, portrait = true, deity = false }) {
  const gold = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0xc8963a, metalness: 0.85, roughness: 0.3, clearcoat: 0.3 }), []);
  const back = useMemo(() => std({ color: 0x0c1118, roughness: 0.6 }), []);
  const rays = useMemo(() => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [[Math.cos(a) * 0.09, 0.04 + Math.sin(a) * 0.09, 0], [Math.cos(a) * 0.2, 0.04 + Math.sin(a) * 0.2, 0]]; }), []);
  const b = 0.04;
  return (
    <Pop t0={t0} pos={pos} rot={rot} dur={0.6}>
      <mesh position={[0, h / 2 + b / 2, 0]} material={gold} castShadow><boxGeometry args={[w + 2 * b, b, 0.04]} /></mesh>
      <mesh position={[0, -h / 2 - b / 2, 0]} material={gold} castShadow><boxGeometry args={[w + 2 * b, b, 0.04]} /></mesh>
      <mesh position={[-w / 2 - b / 2, 0, 0]} material={gold} castShadow><boxGeometry args={[b, h, 0.04]} /></mesh>
      <mesh position={[w / 2 + b / 2, 0, 0]} material={gold} castShadow><boxGeometry args={[b, h, 0.04]} /></mesh>
      <mesh position={[0, 0, -0.012]} material={back}><planeGeometry args={[w, h]} /></mesh>
      <group position={[0, 0, 0.004]}>
        {portrait && <CottonPortrait t0={drawAt} />}
        {deity && <>
          <Ring pos={[0, 0.04, 0]} r={0.085} tube={0.006} color={AMBER} k={3.2} t0={drawAt} rot={[0, 0, 0]} />
          {rays.map((p, i) => <GlowLine key={i} pts={p} color={AMBER} k={2.4} r={0.004} t0={drawAt + 0.1 + i * 0.015} dur={0.5} seg={8} />)}
          <GlowLine pts={[[-0.16, -0.24, 0], [-0.08, -0.17, 0], [0, -0.22, 0], [0.08, -0.17, 0], [0.16, -0.24, 0]]} color={AMBER} k={2.4} r={0.005} t0={drawAt + 0.2} seg={40} />
        </>}
      </group>
    </Pop>
  );
}

export function Beam({ pos = [0, 4, 0], h = 4, r = 1, color = WHITE, opacity = 0.07, t0 = 0 }) {
  const m = useMemo(() => hdr(color, 1.4, opacity), []);
  const ref = useRef();
  useLocal(t => { const s = popInF(t, t0, 0.6); ref.current.scale.set(Math.max(1e-4, s), 1, Math.max(1e-4, s)); m.opacity = opacity * (0.85 + 0.15 * Math.sin(t * 3)); });
  return <mesh ref={ref} position={[pos[0], pos[1] - h / 2, pos[2]]} material={m}><cylinderGeometry args={[0.05, r, h, 48, 1, true]} /></mesh>;
}

export function Shrine({ t0 = -9, cue = {} }) {
  const wall = useMemo(() => std({ color: 0x1a0f12, roughness: 0.7 }), []);
  const wood = useMemo(() => std({ color: 0x5a3720, roughness: 0.65 }), []);
  const arch = useMemo(() => { const p = [[-0.9, 0.9, 0]]; for (let i = 0; i <= 24; i++) { const a = Math.PI - Math.PI * i / 24; p.push([0.9 * Math.cos(a), 2.05 + 0.55 * Math.sin(a), 0]); } p.push([0.9, 0.9, 0]); return p; }, []);
  return (
    <group position={[0, 0, -1.2]}>
      <mesh position={[0, 1.5, -0.08]} material={wall} receiveShadow><boxGeometry args={[2.4, 3, 0.1]} /></mesh>
      <mesh position={[0, 0.98, 0.1]} material={wood} castShadow receiveShadow><boxGeometry args={[1.6, 0.06, 0.34]} /></mesh>
      <GlowLine pts={arch} color={AMBER} k={2.2} r={0.012} t0={cue.arch ?? t0} dur={0.9} seg={120} />
      <PhotoFrame pos={[-0.36, 1.45, 0]} t0={cue.deity ?? t0} drawAt={(cue.deity ?? t0) + 0.15} portrait={false} deity />
      <PhotoFrame pos={[0.36, 1.45, 0]} t0={cue.photo ?? t0} drawAt={cue.draw ?? t0} />
      {[-0.6, -0.2, 0.2, 0.6].map((x, i) => <Flame key={i} pos={[x, 1.05, 0.16]} t0={(cue.flames ?? t0) + i * 0.08} />)}
    </group>
  );
}

// riverbed cross-section on a plinth: sand (y 0..0.6) + water (0.6..1.05). variant: 'problem' | 'sink' | 'stable'
export function CrossSection({ variant = 'problem', c = {}, pos = [0, 0, 0] }) {
  const water = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0x1f6f9a, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.38, emissive: new THREE.Color(0x06344e), depthWrite: false }), []);
  const stone = useMemo(() => std({ color: 0x8a8070, roughness: 0.85 }), []);
  const blk = useRef(), wq = useRef();
  useLocal(t => {
    if (variant === 'sink' && blk.current) {
      const d = popInF(t, c.drop ?? 0, 0.6), s = clamp(spring((t - (c.sink ?? 9)) / 0.9));
      blk.current.position.set(0, 0.6 + 0.9 * (1 - Math.min(d, 1)) - 0.34 * (t >= (c.sink ?? 9) ? s : 0), 0.0);
      blk.current.rotation.z = 0.32 * (t >= (c.sink ?? 9) ? s : 0);
      blk.current.scale.setScalar(Math.max(1e-4, Math.min(1, d * 1.2)));
    }
  });
  return (
    <group position={pos}>
      <BoxEdges size={[3.4, 1.12, 1.3]} pos={[0, 0.56, 0]} color={CY} t0={c.box ?? -9} />
      <Sand pos={[0, 0.6, 0]} w={3.3} d={1.2} depth={0.58} t0={c.sand ?? -9} hot={c.hot ?? 1e9} />
      <mesh position={[0, 0.83, 0]} material={water}><boxGeometry args={[3.36, 0.44, 1.26]} /></mesh>
      <Waves pos={[0, 1.06, -0.5]} n={4} len={3.3} gapZ={0.32} color={CY} k={1.8} amp={0.02} t0={c.box ?? -9} />
      <Flow pts={variant === 'stable' ? [[-1.7, 0.85, 0], [-0.6, 0.95, 0], [0, 1.18, 0], [0.6, 0.92, 0], [1.7, 0.8, 0]] : [[-1.7, 0.85, 0], [1.7, 0.85, 0]]}
        count={300} size={0.03} speed={0.32} spread={0.4} flatY={false} color={WHITE} k={1.8} t0={-9} />
      {variant === 'sink' && <group ref={blk}>
        <mesh position={[0, 0.2, 0]} material={stone} castShadow><boxGeometry args={[0.9, 0.4, 0.8]} /></mesh>
        <BoxEdges size={[0.92, 0.42, 0.82]} pos={[0, 0.2, 0]} color={RED} k={3} t0={c.warn ?? 9} />
      </group>}
      {variant === 'stable' && <>
        <mesh position={[0, 0.66, 0]} material={stone} castShadow receiveShadow><boxGeometry args={[2.3, 0.12, 1.2]} /></mesh>
        <StoneWall pos={[0, 0.72, 0]} len={0.9} h={0.42} d={0.9} rows={3} cols={4} t0={c.wall ?? -9} stagger={0.03} drop={0.5} />
        <BoxEdges size={[2.34, 0.6, 1.24]} pos={[0, 0.93, 0]} color={GREEN} k={3} t0={c.ok ?? 9} />
        <Ring pos={[0, 1.6, 0.2]} r={0.34} tube={0.012} color={GREEN} k={3} rot={[0, 0, 0]} t0={c.ok ?? 9} pulse />
        <GlowLine pts={[[-0.14, 1.6, 0.2], [-0.03, 1.48, 0.2], [0.17, 1.74, 0.2]]} color={GREEN} k={3.2} r={0.018} t0={(c.ok ?? 9) + 0.12} dur={0.4} seg={20} />
      </>}
    </group>
  );
}

// ======================================================================= s01 Godavari jillallo chala intlo,
export function S01({ shot }) {
  const c = cuesOf(shot);
  const woman = useActor('woman', 'woman', [['idle2', -1], ['present', c(1, 'chala'), { fade: 0.4 }]], { seed: 2 });
  const river = useMemo(() => flat([[-5, -7], [-3, -4.5], [-3.6, -2], [-1.4, -0.6], [0.4, -1.6], [2.6, -0.4], [3.2, 1.6], [5.5, 3]]), []);
  const homes = [[-2.2, -3.2], [-0.4, -2.6], [1.2, -0.2], [-2.6, -0.6], [3.4, -1.4], [0.2, 0.8], [-1.1, -4.6], [2.3, 2.1]];
  return (<>
    <Stage keyPos={[4, 7, 6]} target={[0, 0.5, -1]} gridFade={10} />
    <GlowLine pts={river} color={CY} k={3} r={0.05} t0={-0.35} dur={1.4} seg={300} />
    <Flow pts={river} count={500} spread={0.12} size={0.05} speed={0.12} t0={-0.35} />
    {homes.map((p, i) => <House key={i} pos={[p[0], 0, p[1]]} t0={(i < 4 ? c(1, 'chala') : c(1, 'intlo')) + (i % 4) * 0.07} />)}
    <Ring pos={[0, 0.02, -1.4]} r={3.6} color={CY} k={1.2} t0={c(1, 'intlo')} spin={0.1} />
    <Act a={woman} pos={[1.15, 0, 1.6]} rotY={-0.35} look={t => ({ yaw: -0.2 + 0.2 * smooth(t / 2), pitch: -0.1 })} />
    <Cam fn={camPath([0.2, 5.2, 8.4], [1.4, 2.2, 5.2], { look: [0, 0.2, -1], lookTo: [0.7, 1.05, 0.6], dur: 2.3, fov: 38, fovTo: 34,
      beats: [{ t: c(1, 'chala'), fov: 33, dur: 1.0 }] })} />
  </>);
}

// ======================================================================= s02 oka British engineer photo pooja room lo untundi.
export function S02({ shot }) {
  const c = cuesOf(shot);
  const woman = useActor('woman', 'woman', [['idle2', -1], ['lamp', c(1, 'pooja'), { fade: 0.4 }]], { seed: 2 });
  return (<>
    <Stage keyPos={[2.5, 5, 4]} keyC={0xffe0bc} keyI={2.2} rim={AMBER} rimI={1.6} target={[0, 1, -1]} gridFade={6} />
    <Shrine cue={{ photo: c(1, 'British'), draw: c(1, 'photo'), deity: -9, arch: c(1, 'pooja'), flames: c(1, 'room') }} />
    <Act a={woman} pos={[0.5, 0, 0.55]} rotY={Math.PI - 0.25} look={t => ({ yaw: 0, pitch: 0.08 })} />
    <Cam fn={camPath([1.9, 1.7, 3.3], [1.15, 1.55, 2.4], { look: [0.1, 1.35, -0.9], lookTo: [0.25, 1.4, -1.1], dur: 2.4, fov: 36, fovTo: 33,
      beats: [{ t: c(1, 'photo'), pos: [0.9, 1.5, 1.9], look: [0.33, 1.42, -1.2], dur: 0.9 }, { t: c(1, 'room'), fov: 37, pos: [1.3, 1.6, 2.6], dur: 1.0 }] })} />
  </>);
}

// ======================================================================= s03 Devudi pakkane. Enduku?
export function S03({ shot }) {
  const c = cuesOf(shot);
  const woman = useActor('woman', 'woman', [['namaste', -0.6], ['think', c(2, 'Enduku'), { fade: 0.4 }]], { seed: 2 });
  const link = useMemo(() => [[-0.36, 1.82, -1.1], [0, 1.98, -1.1], [0.36, 1.82, -1.1]], []);
  return (<>
    <Stage keyPos={[2.5, 5, 4]} keyC={0xffe0bc} keyI={2.2} rim={AMBER} rimI={1.6} target={[0, 1, -1]} gridFade={6} />
    <Shrine />
    <Ring pos={[-0.36, 1.49, -1.15]} r={0.42} tube={0.008} color={GOLD} k={2.8} rot={[0, 0, 0]} t0={0} spin={0.6} />
    <GlowLine pts={link} color={GOLD} k={3} r={0.008} t0={c(1, 'pakkane')} dur={0.6} seg={40} />
    <Ring pos={[0.36, 1.45, -1.15]} r={0.46} tube={0.01} color={CY} k={3} rot={[0, 0, 0]} t0={c(2, 'Enduku')} pulse />
    <Act a={woman} pos={[-0.95, 0, 0.75]} rotY={Math.PI * 0.82} look={t => t >= c(2, 'Enduku') ? { yaw: -0.5 * spring((t - c(2, 'Enduku')) / 0.6), pitch: 0 } : { yaw: 0, pitch: 0.1 }} />
    <Cam fn={camPath([0.0, 1.55, 1.9], [0.0, 1.5, 1.45], { look: [0, 1.45, -1.2], dur: 1.2, fov: 34,
      beats: [{ t: c(1, 'pakkane'), pos: [-0.1, 1.55, 1.3], fov: 32, dur: 0.8 }, { t: c(2, 'Enduku'), pos: [0.42, 1.48, 0.25], look: [0.36, 1.45, -1.2], fov: 30, dur: 0.6 }] })} />
  </>);
}

// ======================================================================= s04 Oka Britisher ki intha gauravam enti?
export function S04({ shot }) {
  const c = cuesOf(shot);
  const farmer = useActor('farmer', 'farmer', [['idle', -1], ['think', c(2, 'Britisher'), { fade: 0.45 }]], { seed: 3 });
  return (<>
    <Stage keyPos={[3, 6, 5]} target={[0, 1.2, -1]} rimI={2.8} />
    <Panel pos={[0, 2.25, -1.6]} w={1.15} h={1.4} color={CY} t0={0} fill={0.06}>
      <group scale={2.1}><CottonPortrait t0={0.05} color={WHITE} k={2.2} r={0.004} /></group>
    </Panel>
    {[0, 1, 2].map(i => <Ring key={i} pos={[0, 2.25, -1.6]} r={0.95 + i * 0.16} tube={0.01} color={GOLD} k={2.8} rot={[Math.PI / 2 + 0.35 * (i - 1), 0.4 * i, 0]} t0={c(2, 'gauravam') + i * 0.1} spin={0.8 - i * 0.3} />)}
    <Bars n={7} pos={[0, 0.01, -1.2]} heights={[0.3, 0.5, 0.8, 1.2, 0.8, 0.5, 0.3]} color={GOLD} k={1.6} t0={c(2, 'intha')} />
    <Act a={farmer} pos={[0.55, 0, 0.6]} rotY={-0.5} look={t => t >= c(2, 'enti') ? { yaw: 0.25, pitch: -0.25, roll: 0.18 * spring((t - c(2, 'enti')) / 0.6) } : { yaw: 0.3, pitch: -0.3 }} />
    <Cam fn={camPath([1.2, 1.1, 4.4], [0.8, 1.3, 3.5], { look: [0.1, 1.55, -0.4], dur: 2.4, fov: 38, fovTo: 35,
      beats: [{ t: c(2, 'gauravam'), pos: [0.5, 1.05, 3.1], look: [0.05, 1.75, -0.8], dur: 1.0 }], shakeAt: [c(2, 'enti')] })} />
  </>);
}

// ======================================================================= s05 1833 lo Andhra coast lo bhayankaramaina
const COAST = flat([[-4.5, -6], [-3.2, -4.2], [-2.1, -2.6], [-0.9, -1.4], [0.2, -0.2], [1.0, 1.2], [1.6, 3.0], [2.0, 5]], 0.03);
export function S05({ shot }) {
  const c = cuesOf(shot);
  const man = useActor('famine', 'famine', [['idle', -1], ['lookSky', c(3, 'bhayankaramaina'), { fade: 0.5 }]], { seed: 5 });
  const sun = useRef(); const sm = useMemo(() => hdr(0xff6a2a, 3.2, 1, false), []);
  useLocal(t => { const s = popInF(t, c(3, 'bhayankaramaina'), 1.0); sun.current.scale.setScalar(Math.max(1e-4, s)); sun.current.position.set(-1.2, 3.0 + 1.0 * s, -6); });
  return (<>
    <Stage keyPos={[3, 6, 5]} keyC={0xffd6a8} rim={AMBER} rimI={2.2} grid={AMBER} gridK={0.9} />
    <Bars n={9} pos={[-1.8, 0.01, -2.6]} heights={[0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 1.4]} color={AMBER} k={1.4} t0={0} stagger={0.03} />
    <GlowLine pts={COAST} color={AMBER} k={3} r={0.04} t0={c(3, 'Andhra')} dur={1.0} seg={240} />
    <Waves pos={[2.4, 0.03, -3.5]} n={8} len={5} gapZ={0.55} color={CY} k={1.5} t0={c(3, 'coast')} />
    <Pin pos={[0.2, 0, -0.2]} color={AMBER} t0={c(3, 'coast')} />
    <mesh ref={sun} material={sm}><sphereGeometry args={[0.7, 32, 16]} /></mesh>
    <Ring pos={[-1.2, 4.0, -5.95]} r={1.1} tube={0.02} color={RED} k={2.5} rot={[0, 0, 0]} t0={c(3, 'bhayankaramaina') + 0.15} pulse />
    <Act a={man} pos={[-0.8, 0, 1.2]} rotY={0.35} />
    <Cam fn={camPath([0.6, 3.4, 6.2], [-0.1, 1.6, 4.4], { look: [0, 0.4, -1.4], lookTo: [-0.7, 1.4, -0.4], dur: 2.6, fov: 38, fovTo: 35,
      beats: [{ t: c(3, 'bhayankaramaina'), look: [-0.9, 2.1, -2], dur: 0.9 }] })} />
  </>);
}

// ======================================================================= s06 karuvu vachindi. Dokkala Karuvu.
export function S06({ shot }) {
  const c = cuesOf(shot);
  const man = useActor('famine', 'famine', [['lookSky', -1.2], ['sitSad', c(3, 'vachindi'), { fade: 0.6 }]], { seed: 5 });
  const cracks = useMemo(() => { const R = rng(9); return Array.from({ length: 14 }, (_, i) => { let x = (R() - 0.5) * 6, z = (R() - 0.5) * 5 - 1; const p = [[x, z]]; for (let j = 0; j < 5; j++) { x += (R() - 0.5) * 0.9; z += (R() - 0.5) * 0.9; p.push([x, z]); } return flat(p, 0.04); }); }, []);
  return (<>
    <Stage keyPos={[3, 5, 4]} keyC={0xffc49a} keyI={2.4} rim={RED} rimI={2.4} grid={RED} gridK={0.8} bg={[0x1a0806, 0x030101]} horizon={0x4a1206}
      pulse={t => t >= c(3, 'karuvu', 1) ? (t - c(3, 'karuvu', 1)) * 7 : 0} />
    <Plots nx={10} nz={8} cell={0.62} center={[0, -1]} dry={0x5a3a22} t0={-9} crack={1} h={0.03} />
    {cracks.map((p, i) => <GlowLine key={i} pts={p} color={RED} k={2.6} r={0.012} t0={(i < 7 ? 0 : c(3, 'Dokkala')) + (i % 7) * 0.05} dur={0.7} seg={40} />)}
    <Act a={man} pos={[0.1, 0, 0.6]} rotY={-0.15} look={t => ({ yaw: 0, pitch: t > c(3, 'Dokkala') ? 0.25 : 0 })} />
    <Cam fn={camPath([1.6, 0.7, 3.3], [0.9, 1.1, 2.7], { look: [0, 0.6, 0], dur: 2.0, fov: 40, fovTo: 36,
      beats: [{ t: c(3, 'Dokkala'), pos: [0.5, 2.6, 3.2], look: [0, 0.3, -0.6], fov: 40, dur: 0.9 }], shakeAt: [c(3, 'karuvu', 1)] })} />
  </>);
}

// ======================================================================= s07 Lakshala mandi aakalitho chanipoyaru.
export function S07({ shot }) {
  const c = cuesOf(shot);
  const spots = [[-1.5, -1.6, 0.4], [-0.5, -2.1, -0.3], [0.7, -1.8, 0.2], [1.7, -2.4, -0.4], [-1.0, -3.2, 0.1], [0.3, -3.4, 0.5]];
  const crowd = spots.map((s, i) => useActor('famine_lo', 'famine', [['sitSad', -1 - i * 0.37]], { seed: 7 + i }));
  const lead = useActor('famine', 'famine', [['sitSad', -0.8], ['collapse', c(3, 'chanipoyaru'), { fade: 0.35 }]], { seed: 5 });
  const keyRef = useRef();
  return (<>
    <Stage keyPos={[3, 6, 4]} keyC={0xffc8a0} keyI={2.2} rim={RED} rimI={2.0} grid={RED} gridK={0.7} bg={[0x160606, 0x020101]} horizon={0x3a0c06} />
    <Bars n={12} pos={[0, 0.01, -4.6]} heights={Array.from({ length: 12 }, (_, i) => 0.6 + i * 0.22)} w={0.22} color={RED} k={1.8} t0={0} stagger={0.05} />
    <Ring pos={[0, 0.03, -2.2]} r={2.6} color={RED} k={2} t0={c(3, 'aakalitho')} pulse />
    {crowd.map((a, i) => <Act key={i} a={a} pos={[spots[i][0], 0, spots[i][1]]} rotY={spots[i][2]} />)}
    <Act a={lead} pos={[0.2, 0, 0.5]} rotY={-0.2} />
    <Cam fn={camPath([0.4, 1.3, 3.6], [0.2, 2.4, 4.6], { look: [0, 0.6, -1.2], lookTo: [0, 0.4, -1.6], dur: 2.9, fov: 38, fovTo: 40,
      beats: [{ t: c(3, 'chanipoyaru'), pos: [0.7, 1.6, 3.6], look: [0.15, 0.8, 0.2], fov: 36, dur: 1.0 }] })} />
  </>);
}

// ======================================================================= s08 Godavari nindaga pravahisthundi...
const RIVER = [[-7, 0, -9], [-3, 0, -4.5], [-0.5, 0, -2.8], [2.5, 0, -2.4], [6, 0, -4], [10, 0, -6.5]];
const bank = (o) => RIVER.map(([x, y, z], i) => [x, 0.03, z + o]);
export function S08({ shot }) {
  const c = cuesOf(shot);
  const farmer = useActor('farmer', 'farmer2', [['idle2', -1], ['present', c(4, 'pravahisthundi'), { fade: 0.4 }]], { seed: 3 });
  return (<>
    <Stage keyPos={[3, 7, 6]} rimI={2.6} gridFade={12} />
    <GlowLine pts={bank(-1.1)} color={CY} k={2.6} r={0.03} t0={-9} seg={260} />
    <GlowLine pts={bank(1.1)} color={CY} k={2.6} r={0.03} t0={-9} seg={260} />
    <Flow pts={RIVER} count={1500} spread={1.0} size={0.06} speed={0.08} t0={-9} />
    <Flow pts={RIVER} count={1200} spread={0.9} size={0.08} speed={0.16} color={WHITE} k={2.2} t0={c(4, 'pravahisthundi')} grow={0.8} seed={8} />
    <Waves pos={[-1.5, 0.05, -3.6]} n={4} len={4} gapZ={0.5} t0={c(4, 'nindaga')} />
    <Act a={farmer} pos={[0.6, 0, 0.3]} rotY={Math.PI + 0.25} look={t => ({ yaw: 0.2, pitch: -0.1 })} />
    <Cam fn={camPath([2.6, 2.3, 4.4], [1.6, 1.8, 3.4], { look: [0, 0.4, -2.6], dur: 2.5, fov: 40, fovTo: 37,
      beats: [{ t: c(4, 'nindaga'), pos: [1.3, 2.6, 3.8], fov: 42, dur: 1.0 }] })} />
  </>);
}

// ======================================================================= s09 kani aa neeru antha samudram loki vellipoyedi.
export function S09({ shot }) {
  const c = cuesOf(shot);
  const farmer = useActor('farmer', 'farmer2', [['crossShake', -0.15]], { seed: 3 });
  const sea = useRef();
  return (<>
    <Stage keyPos={[3, 7, 6]} rimI={2.6} gridFade={14} fog={[16, 70]} />
    <GlowLine pts={bank(-1.1)} color={CY} k={2.6} r={0.03} t0={-9} seg={260} />
    <GlowLine pts={bank(1.1)} color={CY} k={2.6} r={0.03} t0={-9} seg={260} />
    <Flow pts={[...RIVER, [14, 0, -9]]} count={1800} spread={1.0} size={0.07} speed={0.14} t0={-9} />
    <Waves pos={[13, 0.04, -12]} n={12} len={14} gapZ={0.8} color={CY} k={2.2} amp={0.12} t0={c(4, 'samudram')} />
    <GlowLine pts={[[4, 0.05, -13], [22, 0.05, -13]]} color={WHITE} k={3} r={0.03} t0={c(4, 'samudram')} seg={40} />
    <Ring pos={[12, 0.05, -8.5]} r={1.4} color={RED} k={2.5} t0={c(4, 'vellipoyedi')} pulse />
    <Act a={farmer} pos={[-0.6, 0, 0.6]} rotY={0.6} look={t => ({ yaw: -0.3 + 0.6 * smooth(t / 2.5), pitch: 0 })} />
    <Cam fn={camPath([-1.4, 1.8, 3.6], [1.5, 3.2, 4.4], { look: [-0.4, 1.1, 0], lookTo: [6, 0.2, -5], dur: 1.9, fov: 38, fovTo: 42,
      beats: [{ t: c(4, 'samudram'), pos: [4.5, 3.8, 3.2], look: [11, 0, -8], dur: 1.1 }] })} />
  </>);
}

// ======================================================================= s10 Polalaki okka chukka kooda raaledu.
export function S10({ shot }) {
  const c = cuesOf(shot);
  const farmer = useActor('farmer', 'farmer', [['lookSky', -0.5], ['sitSad', c(4, 'raaledu'), { fade: 0.5 }]], { seed: 3 });
  const drop = useRef(); const dm = useMemo(() => hdr(CY, 3.4, 1, false), []);
  const tA = c(4, 'okka'), tB = c(4, 'kooda');
  useLocal(t => {
    const a = popInF(t, tA, 0.4);
    const fall = t > tA ? clamp((t - tA) / (tB - tA)) : 0;
    const gone = t >= tB ? clamp(spring((t - tB) / 0.35 + 1 / 30 / 0.35)) : 0;
    drop.current.position.set(0.6, 3.2 - 2.0 * fall * fall, -0.2);
    drop.current.scale.set(Math.max(1e-4, a * (1 - gone)), Math.max(1e-4, a * 1.5 * (1 - gone)), Math.max(1e-4, a * (1 - gone)));
  });
  return (<>
    <Stage keyPos={[3, 6, 5]} keyC={0xffd8b0} rim={AMBER} grid={AMBER} gridK={0.7} />
    <Plots nx={9} nz={7} cell={0.72} center={[0, -1.4]} dry={0x6b4a2a} t0={0} crack={0.6} />
    <mesh ref={drop} material={dm}><sphereGeometry args={[0.07, 20, 12]} /></mesh>
    <Ring pos={[0.6, 1.2, -0.2]} r={0.25} tube={0.01} color={RED} k={3} t0={tB} rot={[-Math.PI / 2, 0, 0]} />
    <Act a={farmer} pos={[-0.2, 0, 0.7]} rotY={0.25} />
    <Cam fn={camPath([0.6, 1.0, 4.0], [0.4, 1.3, 3.3], { look: [0.1, 1.1, -0.3], dur: 1.8, fov: 38,
      beats: [{ t: tA, look: [0.4, 2.0, -0.3], dur: 0.7 }, { t: c(4, 'raaledu'), look: [0, 0.7, 0], pos: [0.7, 1.7, 3.1], dur: 0.9 }] })} />
  </>);
}

// ======================================================================= s11 Appudu vacharu Sir Arthur Cotton.
export function S11({ shot }) {
  const c = cuesOf(shot);
  const stop = c(5, 'Cotton');
  const cotton = useCotton([['walk', -0.3], ['handsBack', stop, { fade: 0.45 }]]);
  const z = t => { const u = clamp((t + 0.3) / (stop + 0.3)); return -1.4 + 1.4 * (1 - (1 - u) * (1 - u)); };
  return (<>
    <Stage keyPos={[2.5, 6, 5]} keyI={2.8} rimI={3.2} rimPos={[-2, 3, -4]} target={[0, 1, 0]} pulse={t => t >= stop ? (t - stop) * 6 : 0} />
    <Beam pos={[0, 5, 0]} h={5} r={1.1} t0={-9} />
    <Ring pos={[0, 0.03, 0]} r={0.75} color={CY} k={3} t0={c(5, 'Sir')} spin={0.4} />
    <Ring pos={[0, 0.03, 0]} r={1.05} tube={0.008} color={GOLD} k={2.5} t0={c(5, 'Arthur')} spin={-0.3} />
    <GlowLine pts={[[-1.4, 0.04, 0.7], [-1.4, 2.6, 0.7]]} color={CY} k={2.4} r={0.01} t0={stop} dur={0.5} seg={20} />
    <GlowLine pts={[[1.4, 0.04, 0.7], [1.4, 2.6, 0.7]]} color={CY} k={2.4} r={0.01} t0={stop} dur={0.5} seg={20} />
    <Act a={cotton} pos={t => [0, 0, z(t)]} look={t => ({ yaw: 0, pitch: t > stop ? -0.05 : 0.05 })} />
    <Cam fn={camPath([0.3, 1.2, 5.6], [0.25, 1.4, 4.2], { look: [0, 1.0, -0.5], lookTo: [0, 1.15, 0], dur: 2.2, fov: 34,
      beats: [{ t: stop, pos: [0.35, 1.55, 2.9], look: [0, 1.4, 0], fov: 32, dur: 0.9 }] })} />
  </>);
}

// ======================================================================= s12 Gurram meeda nadi ventane tirigi, survey chesaru.
export function S12({ shot }) {
  const c = cuesOf(shot);
  const sv = c(5, 'survey');
  const horse = useActor('horse', 'horse', [['walk', -1]], { seed: 1 });
  const cotton = useCotton([['ride', -1], ['rideSurvey', sv - 0.5, { fade: 0.45 }]]);
  useMemo(() => { horse.bone('body').add(cotton.root); }, []);
  const hx = t => -2.0 + 1.18 * t;
  const scan = useRef(); const sm = useMemo(() => hdr(CY, 1.6, 0.18), []);
  useLocal(t => {
    const s = popInF(t, sv, 0.5);
    scan.current.position.set(hx(t) + 0.3, 1.9, -0.6); scan.current.scale.setScalar(Math.max(1e-4, s));
    scan.current.rotation.set(0, 0, -0.35 + 0.25 * Math.sin((t - sv) * 3));
  });
  const stakes = [0.4, 1.4, 2.4, 3.4];
  return (<>
    <Stage keyPos={[-3, 7, 6]} rimI={2.6} gridFade={14} />
    <GlowLine pts={[[-8, 0.03, -2.2], [8, 0.03, -2.2]]} color={CY} k={2.6} r={0.03} t0={-9} seg={80} />
    <GlowLine pts={[[-8, 0.03, -4.6], [8, 0.03, -4.6]]} color={CY} k={2.6} r={0.03} t0={-9} seg={80} />
    <Flow pts={[[-9, 0, -3.4], [9, 0, -3.4]]} count={1100} spread={1.1} size={0.06} speed={0.05} t0={-9} />
    <mesh ref={scan} material={sm}><coneGeometry args={[1.6, 3.4, 3, 1, true]} /></mesh>
    {stakes.map((x, i) => <Pop key={i} t0={sv + 0.1 + i * 0.12} pos={[x, 0, -1.6]}>
      <mesh position={[0, 0.4, 0]} material={hdr(AMBER, 2.6, 1, false)}><cylinderGeometry args={[0.02, 0.02, 0.8, 8]} /></mesh>
      <Ring pos={[0, 0.02, 0]} r={0.16} color={AMBER} t0={-9} />
    </Pop>)}
    <GlowLine pts={stakes.map(x => [x, 0.8, -1.6])} color={AMBER} k={2.4} r={0.008} t0={sv + 0.5} seg={60} />
    <Act a={horse} pos={t => [hx(t), 0, 0]} rotY={Math.PI / 2} />
    <Act a={cotton} attached pos={[0, -0.6, 0.03]} look={t => ({ yaw: t > sv ? -0.5 : 0.15 * Math.sin(t * 0.7), pitch: 0 })} />
    <Cam fn={t => { const x = hx(t); const f = camPath([x + 2.6, 1.5, 5.0], [x + 0.6, 1.9, 5.6], { look: [x, 1.6, 0], dur: 2.0, fov: 38,
      beats: [{ t: sv, pos: [x - 1.6, 2.6, 4.2], look: [x + 1.2, 1.0, -1.6], dur: 0.9 }] }); return f(t); }} />
  </>);
}

// ======================================================================= s13 Kani problem enti ante, nadi adugu antha isuka.
export function S13({ shot }) {
  const c = cuesOf(shot);
  const cotton = useCotton([['handsBack', -1], ['think', c(6, 'problem'), { fade: 0.45 }]]);
  return (<>
    <Stage keyPos={[3, 6, 5]} target={[0, 0.6, -1]} />
    <CrossSection variant="problem" pos={[0, 0, -1.3]} c={{ box: -9, sand: c(6, 'nadi'), hot: c(6, 'isuka') }} />
    <Ring pos={[1.9, 1.9, -1.3]} r={0.28} tube={0.012} color={RED} k={3} rot={[0, 0, 0]} t0={c(6, 'problem')} pulse />
    <Act a={cotton} pos={[-1.3, 0, 0.4]} rotY={0.55} look={t => ({ yaw: 0.2, pitch: t > c(6, 'adugu') ? 0.35 : 0.05 })} />
    <Cam fn={camPath([0.2, 1.8, 4.4], [0.0, 1.6, 3.9], { look: [-0.4, 1.1, -0.6], dur: 1.6, fov: 38,
      beats: [{ t: c(6, 'nadi'), pos: [0.5, 1.1, 2.6], look: [0.4, 0.45, -1.3], fov: 36, dur: 0.9 }, { t: c(6, 'isuka'), fov: 31, dur: 0.8 }] })} />
  </>);
}

// ======================================================================= s14 Isuka meeda anicut ela kadataru?
export function S14({ shot }) {
  const c = cuesOf(shot);
  const cotton = useCotton([['think', -0.8], ['inspectStone', c(6, 'ela'), { fade: 0.45 }]]);
  return (<>
    <Stage keyPos={[3, 6, 5]} target={[0, 0.6, -1]} />
    <CrossSection variant="sink" pos={[0, 0, -1.3]} c={{ drop: c(6, 'anicut'), sink: c(6, 'ela'), warn: c(6, 'kadataru'), hot: 0 }} />
    <Act a={cotton} pos={[-1.35, 0, 0.35]} rotY={0.6} look={t => ({ yaw: 0.25, pitch: 0.3 })} />
    <Cam fn={camPath([0.6, 1.3, 3.2], [0.4, 1.25, 2.8], { look: [0.0, 0.8, -1.3], dur: 1.4, fov: 36,
      beats: [{ t: c(6, 'anicut'), fov: 33, dur: 0.7 }, { t: c(6, 'kadataru'), pos: [-0.2, 1.4, 3.3], look: [-0.5, 1.0, -0.8], fov: 38, dur: 0.8 }], shakeAt: [c(6, 'ela')] })} />
  </>);
}

// ======================================================================= s15 Answer Tamil Nadu lo dorikindi.
const SOUTH = flat([[-1.2, -8], [-0.6, -5.5], [0.1, -3], [0.4, -0.5], [0.0, 2.0], [-0.8, 4.2], [-1.6, 6.5]], 0.03);
export function S15({ shot }) {
  const c = cuesOf(shot);
  const cotton = useCotton([['handsBack', -1], ['present', 0.0001, { fade: 0.35 }]]);
  const kav = [[-4.5, -2.2], [-3.0, -1.8], [-1.9, -2.0], [-0.9, -1.6]];
  return (<>
    <Stage keyPos={[3, 7, 5]} rim={GREEN} rimI={1.8} gridFade={12} />
    <GlowLine pts={SOUTH} color={AMBER} k={3} r={0.04} t0={-0.4} dur={1.2} seg={200} />
    <Pin pos={[-0.9, 0, -1.6]} color={GREEN} t0={c(7, 'Tamil')} h={0.8} />
    <GlowLine pts={flat(kav, 0.04)} color={CY} k={3} r={0.035} t0={c(7, 'dorikindi')} dur={0.6} seg={60} />
    <Flow pts={kav.map(([x, z]) => [x, 0, z])} count={200} spread={0.1} t0={c(7, 'dorikindi')} />
    <Act a={cotton} pos={[0.35, 0, 0.6]} rotY={-0.55} look={t => ({ yaw: -0.3, pitch: 0.1 })} />
    <Cam fn={camPath([1.1, 1.7, 4.2], [0.7, 1.55, 3.4], { look: [0, 1.0, -0.6], dur: 1.6, fov: 38,
      beats: [{ t: c(7, 'Tamil'), look: [-0.4, 0.8, -1.0], fov: 40, dur: 0.6 }] })} />
  </>);
}

// ======================================================================= s16 Karikala Chola kattina 2,000 years old Kallanai.
export function S16({ shot }) {
  const c = cuesOf(shot);
  const worker = useActor('worker', 'worker', [['inspectStone', -0.6], ['hammer', c(7, 'kattina'), { fade: 0.3 }]], { seed: 6 });
  return (<>
    <Stage keyPos={[-3, 6, 5]} keyC={0xffd2a0} keyI={2.6} rim={AMBER} rimI={2.6} grid={AMBER} gridK={0.8} bg={[0x1a0e04, 0x020101]} horizon={0x4a2a08} />
    <StoneWall pos={[0, 0, -2.2]} len={6.4} h={0.9} d={0.9} rows={3} cols={14} t0={c(7, 'kattina')} stagger={0.018} curve={-0.9} color={0x9a8466} />
    <Flow pts={[[-3.4, 0, -4.2], [0, 0, -4.4], [3.4, 0, -4.2]]} count={700} spread={0.8} size={0.06} speed={0.12} t0={-9} />
    <Flow pts={[[-3.2, 0.9, -2.3], [0, 0.95, -3.1], [3.2, 0.9, -2.3]]} count={400} spread={0.2} size={0.04} speed={0.2} color={WHITE} flatY={false} t0={c(7, 'Kallanai')} />
    {[0, 1, 2, 3].map(i => <Ring key={i} pos={[0, 0.03, -2.6]} r={1.4 + i * 0.7} tube={0.012} color={AMBER} k={2.2} t0={c(7, '2000') + i * 0.12} />)}
    <GlowLine pts={Array.from({ length: 40 }, (_, i) => { const x = -3.3 + 6.6 * i / 39; return [x, 0.98, -2.2 - 0.9 * Math.pow(x / 3.2, 2)]; })} color={GOLD} k={3} r={0.02} t0={c(7, 'Kallanai')} seg={100} />
    <Act a={worker} pos={[0.9, 0, 0.3]} rotY={-0.6} />
    <Cam fn={camPath([2.2, 1.2, 3.8], [1.4, 1.6, 3.2], { look: [0, 0.8, -1.8], dur: 2.0, fov: 40,
      beats: [{ t: c(7, '2000'), pos: [0.2, 3.4, 4.0], look: [0, 0.3, -2.4], fov: 42, dur: 1.0 }, { t: c(7, 'Kallanai'), pos: [-1.0, 1.8, 2.8], look: [0, 0.9, -2.4], fov: 38, dur: 0.9 }] })} />
  </>);
}

// ======================================================================= s17 Isuka meeda kuda adi inka nilabadi undi.
export function S17({ shot }) {
  const c = cuesOf(shot);
  const cotton = useCotton([['inspectStone', -0.5], ['handsBack', c(7, 'nilabadi'), { fade: 0.5 }]]);
  return (<>
    <Stage keyPos={[3, 6, 5]} target={[0, 0.6, -1]} rim={GREEN} rimI={1.6} />
    <CrossSection variant="stable" pos={[0, 0, -1.3]} c={{ wall: -9, ok: c(7, 'nilabadi'), hot: 0 }} />
    <Ring pos={[0, 0.03, -1.3]} r={2.4} color={GREEN} k={2} t0={c(7, 'undi')} />
    <Act a={cotton} pos={[1.4, 0, 0.35]} rotY={-0.65} look={t => ({ yaw: -0.2, pitch: 0.3 - (t > c(7, 'nilabadi') ? 0.15 * Math.sin((t - c(7, 'nilabadi')) * 7) * Math.exp(-(t - c(7, 'nilabadi')) * 2) : 0) })} />
    <Cam fn={camPath([-0.6, 1.1, 3.0], [-0.3, 1.25, 2.6], { look: [0.0, 0.75, -1.3], dur: 1.6, fov: 38,
      beats: [{ t: c(7, 'inka'), pos: [0.4, 1.6, 3.4], fov: 36, dur: 0.8 }, { t: c(7, 'nilabadi'), pos: [0.2, 1.45, 2.4], look: [0.1, 1.1, -1.2], fov: 34, dur: 0.8 }] })} />
  </>);
}
