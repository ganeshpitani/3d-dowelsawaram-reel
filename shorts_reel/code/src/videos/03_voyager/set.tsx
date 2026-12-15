// "Voyager ela freeze avvadu?" sets, built in the kit style (flat toon, ink outlines, in-world Tanglish boards):
//  SPACE: star sphere, Sun, Earth, Voyager (gold bus, white dish, RTG boom, science boom + CRS instrument, louvers, hydrazine tank),
//         a freezing phone, a giant thermos, signal rings.   ROOM: NASA mission control (screen, consoles, heater lever).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {lookToon} from '../../engine/look/look';
import {drawPlaque} from '../../engine/look/draw';
import type {Stage} from './stage';
import {S, BUS_Z, BUS_R, BUS_D, DISH_R, RTG_AT, CRS, LOUVER, TANK, PHONE, THERMOS, EARTH, R, LEVER, type Board, type V3} from './props';
/** no burned-in captions (Tanglish text lives in the world; captions.srt ships separately) */
export const CAPTIONS = false;
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '03_voyager/voice.wav', bed: null};

const toon = lookToon;
const cvs = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const useStory = () => useMemo(() => {
  const stars = cvs(2048, 1024, (g) => { const r = rnd(7); const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, '#060818'); gr.addColorStop(0.5, '#0d1430'); gr.addColorStop(1, '#060818'); g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
    g.globalAlpha = 0.18; for (let i = 0; i < 260; i++) { const x = r() * 2048, y = 430 + Math.sin(x / 300) * 120 + (r() - 0.5) * 160; g.fillStyle = ['#6a5aa8', '#3f6aa8', '#a86a9a'][i % 3]; g.beginPath(); g.arc(x, y, 30 + r() * 70, 0, 7); g.fill(); }
    g.globalAlpha = 1; for (let i = 0; i < 2600; i++) { const s = r() < 0.04 ? 2.6 : r() < 0.25 ? 1.5 : 0.9; g.fillStyle = r() < 0.15 ? '#ffe9c0' : r() < 0.3 ? '#c8d8ff' : '#ffffff'; g.beginPath(); g.arc(r() * 2048, r() * 1024, s, 0, 7); g.fill(); } });
  const gold = cvs(512, 256, (g) => { const r = rnd(3); g.fillStyle = '#e0a83a'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 420; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,230,150,.35)' : 'rgba(140,80,20,.28)'; g.beginPath(); const x = r() * 512, y = r() * 256; g.moveTo(x, y); g.lineTo(x + 20 + r() * 40, y + (r() - 0.5) * 30); g.lineTo(x + (r() - 0.5) * 30, y + 15 + r() * 30); g.fill(); }
    g.strokeStyle = 'rgba(90,50,10,.5)'; g.lineWidth = 3; for (let x = 0; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } });
  const earth = cvs(512, 256, (g) => { const r = rnd(11); g.fillStyle = '#2f7fd0'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#4fa860';
    for (let i = 0; i < 9; i++) { g.beginPath(); const x = r() * 512, y = 40 + r() * 170; for (let a = 0; a < 7; a += 0.6) g.lineTo(x + Math.cos(a) * (30 + r() * 30), y + Math.sin(a) * (18 + r() * 20)); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(r() * 512, r() * 256, 20 + r() * 40, 5 + r() * 6, 0, 0, 7); g.fill(); } });
  const screen = cvs(256, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#5fb0ff'); gr.addColorStop(1, '#7a4fd0'); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    g.fillStyle = '#fff'; g.font = '900 64px "Archivo Black", Impact, sans-serif'; g.textAlign = 'center'; g.fillText('9:41', 128, 140); g.font = '900 26px "Archivo Black", Impact, sans-serif'; g.fillText('100%', 128, 190);
    for (let i = 0; i < 8; i++) { g.fillStyle = ['#ffcf4a', '#ff6a6a', '#6ae08a', '#ffffff'][i % 4]; g.beginPath(); g.roundRect(30 + (i % 4) * 52, 300 + Math.floor(i / 4) * 70, 40, 40, 10); g.fill(); } });
  const frost = cvs(256, 512, (g) => { const r = rnd(5); g.clearRect(0, 0, 256, 512); g.strokeStyle = 'rgba(235,248,255,.95)'; g.lineWidth = 2.2;
    for (let i = 0; i < 90; i++) { const x = r() * 256, y = r() * 512, L = 8 + r() * 26; for (let a = 0; a < 6; a++) { const t = a * Math.PI / 3 + r() * 0.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * L, y + Math.sin(t) * L); g.stroke(); } }
    g.fillStyle = 'rgba(220,240,255,.35)'; g.fillRect(0, 0, 256, 512); });
  const tile = cvs(256, 256, (g) => { g.fillStyle = '#5b6478'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#4a5266'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 252); g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(10, 10, 110, 110); });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(12, 10);
  const add = (c: string, o = 1) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
  return {
    stars: new THREE.MeshBasicMaterial({map: stars, side: THREE.BackSide, fog: false}),
    sun: new THREE.MeshBasicMaterial({color: new THREE.Color(4, 3.4, 2.4), fog: false}), sunGlow: add('#ffcf8a', 0.35),
    earth: new THREE.MeshBasicMaterial({map: earth, fog: false}), atmo: add('#6fb8ff', 0.35),
    gold: toon({map: gold}), goldB: toon({map: gold, color: '#f2c060'}), white: toon({color: '#f4f1ea', side: THREE.DoubleSide}), grey: toon({color: '#8a8c98'}), dark: toon({color: '#2e2a38'}),
    silver: toon({color: '#c9ccd6'}), black: toon({color: '#1c1a24'}), red: toon({color: '#c8432a'}), cream: toon({color: '#f2e3c0'}),
    glow: add('#ff8a3a', 0.6), heat: add('#ff9a3a', 0.9), heaterOn: new THREE.MeshBasicMaterial({color: new THREE.Color(2.6, 0.5, 0.25)}), heaterOff: toon({color: '#3a2a2a'}), crs: new THREE.MeshBasicMaterial({color: '#ff6a3a'}),
    blinkOn: new THREE.MeshBasicMaterial({color: new THREE.Color(0.4, 2.6, 0.8)}), frostM: new THREE.MeshBasicMaterial({map: frost, transparent: true, depthWrite: false}),
    frostIce: new THREE.MeshBasicMaterial({color: '#e8f6ff', transparent: true, opacity: 0.6, depthWrite: false}),
    screen: new THREE.MeshBasicMaterial({map: screen}), ring: add('#7fe0ff', 0.8),
    floor: toon({map: tile}), wall: toon({color: '#3d4a66'}), wallD: toon({color: '#2f3a52'}), ceil: toon({color: '#2a3148', side: THREE.DoubleSide}),
    desk: toon({color: '#8a93a8'}), deskTop: toon({color: '#4a5266'}), lamp: new THREE.MeshBasicMaterial({color: new THREE.Color(1.8, 1.7, 1.5)}),
    btn: ['#e8483a', '#f2b234', '#3f9a8c', '#5b9ac5'].map((c) => new THREE.MeshBasicMaterial({color: c})),
  };
}, []);
type SM = ReturnType<typeof useStory>;
export const useSetData = () => useStory();

const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 20), sph = new THREE.SphereGeometry(1, 28, 18), plane = new THREE.PlaneGeometry(1, 1),
  cone = new THREE.ConeGeometry(1, 1, 14), torus = new THREE.TorusGeometry(1, 0.035, 8, 48), deca = new THREE.CylinderGeometry(1, 1, 1, 10);
const dishG = (() => { const f = 1.6, pts: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const r = (DISH_R * i) / 16; pts.push(new THREE.Vector2(Math.max(0.001, r), (r * r) / (4 * f))); } return new THREE.LatheGeometry(pts, 40); })();
const M: React.FC<{m: THREE.Material; p: V3; s: V3 | number; g?: THREE.BufferGeometry; r?: V3; sh?: boolean}> = ({m, p, s, g = box, r, sh = true}) =>
  <mesh geometry={g} material={m} position={p} scale={s as any} rotation={r} castShadow={sh} receiveShadow />;
/** tube between two points */
const Tb: React.FC<{a: V3; b: V3; r?: number; m: THREE.Material}> = ({a, b, r = 0.03, m}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return <mesh geometry={cyl} material={m} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q} scale={[r, len, r]} castShadow />;
};
const L = (p: V3): V3 => [p[0] - S[0], p[1] - S[1], p[2] - S[2]];   // world -> Voyager-local

// ---------- text boards (crisp, unlit) ----------
const BM = new Map<string, THREE.Material>();
const boardMat = (b: Board) => { const key = b.id + JSON.stringify(b.lines) + (b.bg ?? ''); let m = BM.get(key);
  if (!m) { const px = 512, w = Math.round(px * Math.min(2.6, b.w / b.h)), h = Math.round(w * b.h / b.w);
    m = new THREE.MeshBasicMaterial({map: drawPlaque(b.lines ?? [['?', 1]], {w, h, bg: b.bg ?? '#f2e3c0', border: b.border ?? '#241726', inner: b.inner}), color: b.glow ? new THREE.Color(1.05, 1.05, 1.05) : new THREE.Color(0.95, 0.94, 0.92), fog: false}); BM.set(key, m); }
  return m; };
const BoardV: React.FC<{b: Board; s: SM}> = ({b, s}) => {
  if (b.k <= 0.001) return null;
  const post = b.post ?? 0;
  return (<group position={b.p} rotation={[0, b.ry ?? 0, 0]} scale={b.k}>
    {post > 0 && <mesh geometry={box} material={s.dark} position={[0, post / 2, -0.02]} scale={[0.07, post, 0.07]} castShadow />}
    <group position={[0, post > 0 ? post + b.h / 2 : 0, 0]} rotation={[0, 0, b.roll ?? 0]}>
      <mesh geometry={box} material={s.dark} position={[0, 0, -0.025]} scale={[b.w + 0.06, b.h + 0.06, 0.03]} castShadow />
      <mesh geometry={plane} material={boardMat(b)} scale={[b.w, b.h, 1]} />
    </group></group>);
};

// ---------- SPACE ----------
const Voyager: React.FC<{s: SM; st: Stage; f: number}> = ({s, st, f}) => {
  const P = st.props, bz = BUS_Z, sl = P.louver * 1.15;
  s.glow.opacity = 0.05 + 0.4 * P.rtg; s.heaterOn.color.setRGB(2.6 * P.pipeHeat + 0.15, 0.5 * P.pipeHeat + 0.08, 0.25 * P.pipeHeat + 0.06);
  s.crs.color.setRGB(2.6 * P.crsHeater + 0.2 * (1 - P.crsHeater), 0.5 * P.crsHeater + 0.12 * (1 - P.crsHeater), 0.25 * P.crsHeater + 0.12 * (1 - P.crsHeater));
  return (
    <group position={S}>
      {/* bus (10-sided) + gold multi-layer blankets wrapping on */}
      <M m={s.gold} g={deca} p={[0, 0, bz]} s={[BUS_R, BUS_D, BUS_R]} r={[Math.PI / 2, 0, 0]} />
      {P.blankets.map((k, i) => k > 0.01 && <M key={i} m={i % 2 ? s.goldB : s.gold} g={deca} p={[0, 0, bz - 0.02 - i * 0.02]} s={[BUS_R * (1.03 + i * 0.03) * (1 + 0.35 * (1 - Math.min(1, k))), BUS_D * (1.05 + i * 0.05), BUS_R * (1.03 + i * 0.03) * (1 + 0.35 * (1 - Math.min(1, k)))]} r={[Math.PI / 2, 0, 0]} />)}
      {/* high-gain dish facing +z (Earth) + feed on three struts */}
      <M m={s.white} g={dishG} p={[0, 0, -0.08]} s={1} r={[Math.PI / 2, 0, 0]} />
      {[0, 2.1, 4.2].map((a) => <Tb key={a} a={[Math.cos(a) * DISH_R * 0.95, Math.sin(a) * DISH_R * 0.95, 0.45]} b={[0, 0, 1.15]} r={0.018} m={s.grey} />)}
      <M m={s.grey} g={cyl} p={[0, 0, 1.2]} s={[0.12, 0.22, 0.12]} r={[Math.PI / 2, 0, 0]} />
      {/* RTG boom: three plutonium power units with fins, orange glow = heat */}
      <Tb a={[-0.85, -0.35, bz]} b={[-3.55, -0.35, bz]} r={0.035} m={s.grey} />
      {RTG_AT.map((w, i) => { const p = L(w); return <group key={i} position={p}>
        <M m={s.dark} g={cyl} p={[0, 0, 0]} s={[0.2, 0.5, 0.2]} r={[0, 0, Math.PI / 2]} />
        {[0, 1, 2, 3, 4, 5].map((j) => <M key={j} m={s.dark} p={[0, Math.cos(j * Math.PI / 3) * 0.25, Math.sin(j * Math.PI / 3) * 0.25]} s={[0.46, 0.13, 0.02]} r={[j * Math.PI / 3, 0, 0]} />)}
        <mesh geometry={cyl} material={s.glow} rotation={[0, 0, Math.PI / 2]} scale={[0.36, 0.56, 0.36]} />
      </group>; })}
      {P.heat > 0.01 && Array.from({length: 8}, (_, i) => { const u = ((f * 0.025 + i / 8) % 1), x = -3.3 + u * 2.4;
        return <mesh key={i} geometry={cone} material={s.heat} position={[x, -0.35 + 0.18 * Math.sin(u * 9 + i), bz + 0.25 * Math.cos(i * 2.3)]} rotation={[0, 0, -Math.PI / 2]} scale={0.09 * P.heat * Math.sin(Math.PI * u)} />; })}
      {/* science boom + CRS instrument (heater lamp, status light, frost) */}
      <Tb a={[0.6, 0.55, bz]} b={L(CRS)} r={0.035} m={s.grey} />
      <group position={L(CRS)}>
        <M m={s.gold} p={[0, 0, 0]} s={[0.55, 0.4, 0.4]} /><M m={s.grey} g={cyl} p={[0.12, 0.3, 0.05]} s={[0.08, 0.22, 0.08]} /><M m={s.grey} g={cyl} p={[-0.14, 0.27, -0.05]} s={[0.06, 0.16, 0.06]} />
        <mesh geometry={sph} material={s.crs} position={[-0.15, 0.05, 0.215]} scale={0.055} />
        <mesh geometry={sph} material={P.crsBlink > 0.5 ? s.blinkOn : s.heaterOff} position={[0.15, 0.05, 0.215]} scale={0.045} />
        {P.crsFrost > 0.01 && <><mesh geometry={box} material={s.frostIce} scale={[0.58 + 0.04 * P.crsFrost, 0.43 + 0.04 * P.crsFrost, 0.43 + 0.04 * P.crsFrost]} />
          <mesh geometry={plane} material={s.frostM} position={[0, 0, 0.225]} scale={[0.56, 0.4, 1]} visible={P.crsFrost > 0.2} /></>}
      </group>
      {/* magnetometer boom */}
      <Tb a={[0.2, 0.85, bz - 0.1]} b={[-1.2, 6.2, bz - 0.6]} r={0.015} m={s.grey} />
      {/* louver panel on the +x face: slats open (hot) / close (cold) */}
      <group position={L(LOUVER)}>
        <M m={s.black} p={[0.01, 0, 0]} s={[0.03, 0.62, 0.42]} />
        {[-0.25, -0.15, -0.05, 0.05, 0.15, 0.25].map((y) => <M key={y} m={s.silver} p={[0.05, y, 0]} s={[0.02, 0.1, 0.4]} r={[0, 0, sl]} />)}
        <M m={s.silver} p={[0.04, 0.32, 0]} s={[0.05, 0.03, 0.44]} /><M m={s.silver} p={[0.04, -0.32, 0]} s={[0.05, 0.03, 0.44]} />
      </group>
      {/* hydrazine tank + fuel pipes with heater rings + thrusters */}
      <group position={L(TANK)}>
        <M m={s.white} g={sph} p={[0, 0, 0]} s={0.34} />
        {[-1, 1].map((sx) => <group key={sx}><Tb a={[sx * 0.2, -0.15, 0]} b={[sx * 0.62, -0.32, 0.18]} r={0.022} m={s.silver} />
          <mesh geometry={torus} material={s.heaterOn} position={[sx * 0.42, -0.24, 0.09]} rotation={[0, Math.PI / 2, 0.5 * sx]} scale={0.05} />
          <M m={s.grey} g={cone} p={[sx * 0.66, -0.38, 0.2]} s={[0.07, 0.14, 0.07]} r={[0, 0, Math.PI]} /></group>)}
        <Tb a={[0, 0.3, 0]} b={[0, 0.75, 0]} r={0.03} m={s.silver} />
      </group>
    </group>);
};
const Space: React.FC<{s: SM; st: Stage; f: number; cam: THREE.Vector3}> = ({s, st, f, cam}) => {
  const P = st.props, bob = 0.04 * Math.sin(f * 0.07);
  return (<group>
    <mesh geometry={sph} material={s.stars} position={S} scale={150} />
    <group position={[S[0] + 70, S[1] + 62, S[2] + 66]}><mesh geometry={sph} material={s.sun} scale={4.5} /><mesh geometry={sph} material={s.sunGlow} scale={9} /></group>
    <group position={EARTH} rotation={[0.3, f * 0.004, 0]}><mesh geometry={sph} material={s.earth} scale={1.7} /><mesh geometry={sph} material={s.atmo} scale={1.95} /></group>
    <Voyager s={s} st={st} f={f} />
    {P.phone > 0.01 && <group position={[PHONE[0], PHONE[1] + bob, PHONE[2]]} rotation={[0.08, -0.25 + 0.03 * Math.sin(f * 0.05), -0.08]} scale={P.phone}>
      <M m={s.black} p={[0, 0, 0]} s={[0.46, 0.9, 0.07]} />
      <mesh geometry={plane} material={s.screen} position={[0, 0, 0.037]} scale={[0.4, 0.82, 1]} visible={P.phoneDead < 0.5} />
      <mesh geometry={plane} material={s.black} position={[0, 0, 0.036]} scale={[0.4, 0.82, 1]} />
      {P.phoneFrost > 0.01 && <mesh geometry={plane} material={s.frostM} position={[0, 0, 0.04]} scale={[0.46 * Math.min(1, P.phoneFrost * 1.2), 0.9 * Math.min(1, P.phoneFrost * 1.2), 1]} />}
    </group>}
    {P.thermos > 0.01 && <group position={THERMOS} scale={P.thermos} rotation={[0.1, 0, 0.25 + 0.03 * Math.sin(f * 0.06)]}>
      <M m={s.red} g={cyl} p={[0, 0, 0]} s={[0.34, 1.0, 0.34]} /><M m={s.silver} g={cyl} p={[0, 0.58, 0]} s={[0.26, 0.16, 0.26]} /><M m={s.red} g={cyl} p={[0, 0.74, 0]} s={[0.3, 0.18, 0.3]} />
      <M m={s.silver} g={cyl} p={[0, -0.47, 0]} s={[0.35, 0.08, 0.35]} /><M m={s.cream} g={cyl} p={[0, 0.1, 0]} s={[0.345, 0.25, 0.345]} />
    </group>}
    {P.rings > 0.01 && Array.from({length: 6}, (_, i) => { const u = ((f * 0.012 + i / 6) % 1), q = (a: number, b: number) => a + (b - a) * u;
      return <mesh key={i} geometry={torus} material={s.ring} position={[q(S[0], EARTH[0]), q(S[1], EARTH[1]), q(S[2] + 1.4, EARTH[2] - 2)]} scale={(0.6 + u * 1.4) * P.rings} />; })}
    {void cam}
  </group>);
};

// ---------- NASA MISSION CONTROL ----------
const Room: React.FC<{s: SM; st: Stage}> = ({s, st}) => {
  const lv = st.props.lever, x = R[0], z = R[2];
  return (<group>
    <M m={s.floor} g={plane} p={[x, 0, z + 2]} s={[12, 10, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={s.wall} p={[x, 2.1, z - 3.1]} s={[12.4, 4.2, 0.2]} /><M m={s.wallD} p={[x - 6.1, 2.1, z + 2]} s={[0.2, 4.2, 10]} /><M m={s.wallD} p={[x + 6.1, 2.1, z + 2]} s={[0.2, 4.2, 10]} />
    <M m={s.ceil} g={plane} p={[x, 4.2, z + 2]} s={[12.4, 10, 1]} r={[Math.PI / 2, 0, 0]} sh={false} />
    {[-3, 0, 3].map((dx) => [0, 3].map((dz) => <M key={dx + '_' + dz} m={s.lamp} p={[x + dx, 4.15, z + dz]} s={[1.6, 0.04, 0.5]} sh={false} />))}
    <M m={s.wallD} p={[x, 0.15, z - 3.0]} s={[12.4, 0.3, 0.05]} sh={false} />
    {[-2.6, 0, 2.6].map((dx) => <group key={dx} position={[x + dx, 0, z - 1.8]}>
      <M m={s.desk} p={[0, 0.32, 0]} s={[2.3, 0.64, 0.7]} /><M m={s.deskTop} p={[0, 0.7, -0.08]} s={[2.3, 0.14, 0.6]} r={[0.5, 0, 0]} />
      {Array.from({length: 10}, (_, i) => <M key={i} m={s.btn[i % 4]} p={[-0.9 + i * 0.2, 0.79, 0.02]} s={[0.08, 0.03, 0.08]} sh={false} />)}
    </group>)}
    {/* heater lever panel */}
    <group position={LEVER}>
      <M m={s.desk} p={[0, 0.45, 0]} s={[0.42, 0.9, 0.3]} /><M m={s.deskTop} p={[0, 0.92, 0]} s={[0.46, 0.06, 0.34]} />
      <group position={[0, 0.78, 0.17]} rotation={[0.9 - 1.8 * lv, 0, 0]}><Tb a={[0, 0, 0]} b={[0, 0.38, 0]} r={0.025} m={s.silver} /><mesh geometry={sph} material={s.red} position={[0, 0.4, 0]} scale={0.06} /></group>
      <mesh geometry={sph} material={lv < 0.5 ? s.heaterOn : s.heaterOff} position={[0.13, 0.62, 0.16]} scale={0.04} />
    </group>
  </group>);
};

type P = {d: SM; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export const SetBefore: React.FC<P> = ({d, f, st, cam}) => (st.props.space ? <Space s={d} st={st} f={f} cam={cam} /> : <Room s={d} st={st} />);
export const SetAfter: React.FC<P> = ({d, st}) => <>{st.props.boards.map((b) => <BoardV key={b.id} b={b} s={d} />)}</>;
