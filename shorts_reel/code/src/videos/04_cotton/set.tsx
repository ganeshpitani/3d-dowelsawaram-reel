// "Cotton Dora" 10 s test set, built in the kit style (flat toon, ink outlines, painted canvas textures):
//  a Godavari village house pooja room - lime-washed walls with a red dado, terracotta floor, teak shrine shelf with a
//  deity frame and Sir Arthur Cotton's photo (garland), brass kalash + bell, clay diyas, kolam; window + courtyard door
//  with coconut palms outside.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {lookToon} from '../../engine/look/look';
import {drawPlaque} from '../../engine/look/draw';
import type {Stage} from './stage';
import type {PersonP} from '../../engine/chars/rig';
import {Person, drawPerson} from './people';
import {R, ROOM, SHRINE, DEITY, PHOTO, DIYAS, type Board, type V3} from './props';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '04_cotton/voice.wav', bed: null};
/** burned-in captions centred at y = 1110 px of 1920 (spec safe zone 1070-1150) */
export const CAP_Y = 1110 / 1920;
/** characters = painted 2D paper cut-outs (diorama-reel people), not the kit's ball-head rig */
export const CUTOUTS = true;
// cut-out casts (diorama-reel look options)
const LOOK_AMMA = {skin: '#9A6444', hair: 'bun', lower: 'saree', sareeCol: '#C8452E', sareeBorder: '#2E7A4A', blouse: '#2E7A4A'};
const LOOK_RAITHU = {skin: '#8A5A3C', hair: 'short', shirt: '#F1EEE6', lower: 'lungi', lowerCol: '#2F4E8C', lowerCol2: '#DCE3F0', check: true, towel: '#B8322E', mustache: true};
const LOOK_COTTON = {skin: '#EBC8A8', hair: 'grey', shirt: '#2C3A5E', sleeve: 'long', lower: 'pants', lowerCol: '#D8C8A8', mustache: true};

const toon = lookToon;
const INK = '#241726';
const cvs = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void, clear = false) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; if (clear) g.clearRect(0, 0, w, h); f(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

const useStory = () => useMemo(() => {
  const floor = cvs(512, 512, (g) => { const r = rnd(3); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#b8603a' : '#a24a2c'; g.fillRect(i * 128, j * 128, 128, 128);
      g.fillStyle = 'rgba(255,220,180,.07)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(i * 128 + r() * 128, j * 128 + r() * 128, 6 + r() * 16, 0, 7); g.fill(); } }
    g.strokeStyle = '#e8d2b0'; g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); } });
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(4.5, 4);
  const wall = cvs(1024, 376, (g) => { const r = rnd(9); g.fillStyle = '#f2d58e'; g.fillRect(0, 0, 1024, 376);
    for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,200,.18)' : 'rgba(200,150,80,.10)'; g.beginPath(); g.ellipse(r() * 1024, r() * 260, 30 + r() * 80, 14 + r() * 30, 0, 0, 7); g.fill(); }
    g.fillStyle = '#c8432a'; g.fillRect(0, 280, 1024, 96); g.fillStyle = '#2f7a4a'; g.fillRect(0, 270, 1024, 12); g.fillStyle = '#f4ead6'; g.fillRect(0, 262, 1024, 6);
    g.fillStyle = '#f4ead6'; for (let x = 20; x < 1024; x += 60) { g.beginPath(); g.moveTo(x, 300); g.lineTo(x + 14, 318); g.lineTo(x, 336); g.lineTo(x - 14, 318); g.fill(); } });
  const deity = cvs(300, 390, (g) => { g.fillStyle = '#e0742a'; g.fillRect(0, 0, 300, 390); const gr = g.createRadialGradient(150, 170, 10, 150, 170, 200); gr.addColorStop(0, '#ffd56a'); gr.addColorStop(1, 'rgba(224,116,42,0)'); g.fillStyle = gr; g.fillRect(0, 0, 300, 390);
    g.strokeStyle = '#ffe08a'; g.lineWidth = 10; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.beginPath(); g.moveTo(150 + Math.cos(a) * 70, 165 + Math.sin(a) * 70); g.lineTo(150 + Math.cos(a) * 112, 165 + Math.sin(a) * 112); g.stroke(); }
    g.fillStyle = '#ffd04a'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.arc(150, 165, 58, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#f4a0a8'; for (let i = -3; i <= 3; i++) { g.save(); g.translate(150 + i * 22, 318); g.rotate(i * 0.32); g.beginPath(); g.ellipse(0, -16, 15, 32, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
    g.fillStyle = '#2f7a4a'; g.beginPath(); g.ellipse(150, 352, 110, 18, 0, 0, 7); g.fill(); g.stroke(); });
  const photo = cvs(300, 390, (g) => { // Sir Arthur Cotton: the same paper cut-out style, as an old sepia studio photo
    g.fillStyle = '#c9a77c'; g.fillRect(0, 0, 300, 390);
    const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const cg = c.getContext('2d')!; drawPerson(cg, LOOK_COTTON, {mood: 'proud', look: [0.1, 0]});
    g.filter = 'sepia(0.9) contrast(1.05) brightness(1.02)'; g.drawImage(c, 106, 20, 300, 390, 0, 20, 300, 390); g.filter = 'none';
    const v = g.createRadialGradient(150, 170, 60, 150, 200, 240); v.addColorStop(0, 'rgba(255,240,210,0)'); v.addColorStop(1, 'rgba(70,40,15,.55)'); g.fillStyle = v; g.fillRect(0, 0, 300, 390); });
  const rangoli = cvs(512, 512, (g) => { g.clearRect(0, 0, 512, 512); g.fillStyle = '#fbf6ea'; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.abs(i) + Math.abs(j) <= 4) { g.beginPath(); g.arc(256 + i * 52, 256 + j * 52, 7, 0, 7); g.fill(); }
    g.strokeStyle = '#fbf6ea'; g.lineWidth = 7; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) <= 3) { g.beginPath(); g.ellipse(256 + i * 52 + 26, 256 + j * 52 + 26, 22, 22, Math.PI / 4, 0, 7); g.stroke(); }
    const pet = ['#f2b234', '#c8432a', '#e0742a']; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.fillStyle = pet[k % 3]; g.beginPath(); g.ellipse(256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200, 22, 12, a, 0, 7); g.fill(); }
    g.fillStyle = '#c8432a'; g.beginPath(); g.arc(256, 256, 28, 0, 7); g.fill(); g.fillStyle = '#f2b234'; g.beginPath(); g.arc(256, 256, 14, 0, 7); g.fill(); }, true);
  const yard = cvs(1024, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#8fc4e8'); gr.addColorStop(0.62, '#e8f0e0'); gr.addColorStop(0.62, '#9ab860'); gr.addColorStop(1, '#6f9a44'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    const palm = (x: number, h: number) => { g.strokeStyle = '#7a5a3a'; g.lineWidth = 16; g.beginPath(); g.moveTo(x, 330); g.quadraticCurveTo(x + 30, 330 - h / 2, x + 10, 330 - h); g.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.strokeStyle = i % 2 ? '#3f7a34' : '#5a9a3a'; g.lineWidth = 12; g.beginPath(); g.moveTo(x + 10, 330 - h); g.quadraticCurveTo(x + 10 + Math.cos(a) * 60, 330 - h - 30 + Math.sin(a) * 20, x + 10 + Math.cos(a) * 110, 330 - h + 30 + Math.abs(Math.sin(a)) * 30); g.stroke(); } };
    palm(180, 230); palm(520, 280); palm(820, 210);
    g.fillStyle = '#4f8a3a'; for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(i * 36, 320, 40, 22, 0, 0, 7); g.fill(); } });
  const add = (c: string, o = 1) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
  const glowT = cvs(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }, true);
  return {
    floor: toon({map: floor}), wall: toon({map: wall}), wallS: toon({map: wall, color: '#ead0a0'}), ceil: toon({color: '#6b4a30'}), roof: toon({color: '#b24a2a'}), roofD: toon({color: '#9a3c22'}), beam: toon({color: '#4a2e1c'}),
    teak: toon({color: '#7a4526'}), teakD: toon({color: '#5a321c'}), teakL: toon({color: '#9a5e34'}), cloth: toon({color: '#c8432a'}), green: toon({color: '#2f7a4a'}),
    brass: toon({color: '#e0a83a'}), brassD: toon({color: '#b8862a'}), clay: toon({color: '#a8582e'}), cream: toon({color: '#f4ead6'}), leaf: toon({color: '#4f8a3a'}), coco: toon({color: '#8a5a32'}),
    frame: toon({color: '#d8a640'}), frameD: toon({color: '#3a2414'}), mat: toon({color: '#d8b46a'}), pot: toon({color: '#b0603a'}),
    deity: new THREE.MeshBasicMaterial({map: deity}), photo: new THREE.MeshBasicMaterial({map: photo}),
    rangoli: new THREE.MeshBasicMaterial({map: rangoli, transparent: true, depthWrite: false}),
    yard: new THREE.MeshBasicMaterial({map: yard, fog: false}), sky: new THREE.MeshBasicMaterial({color: '#bfe0f4', fog: false}),
    flame: new THREE.MeshBasicMaterial({color: new THREE.Color(3.2, 1.9, 0.7)}), glow: add('#ffb050', 0.7), photoGlow: add('#ffd890', 0.0), halo: add('#ffcf60', 0.0),
    mari: [toon({color: '#f2992a'}), toon({color: '#f2c234'}), toon({color: '#fbf3e0'})], glowT,
    bars: toon({color: '#3a2414'}),
    cut: {amma: new Person(LOOK_AMMA, {height: 1.55}), raithu: new Person(LOOK_RAITHU, {height: 1.68})} as Record<string, any>,
  };
}, []);
type SM = ReturnType<typeof useStory>;
export const useSetData = () => useStory();

const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 20), sph = new THREE.SphereGeometry(1, 20, 14), plane = new THREE.PlaneGeometry(1, 1),
  cone = new THREE.ConeGeometry(1, 1, 16), bowl = new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), torus = new THREE.TorusGeometry(1, 0.06, 8, 36, Math.PI);
const M: React.FC<{m: THREE.Material; p: V3; s: V3 | number; g?: THREE.BufferGeometry; r?: V3; sh?: boolean}> = ({m, p, s, g = box, r, sh = true}) =>
  <mesh geometry={g} material={m} position={p} scale={s as any} rotation={r} castShadow={sh} receiveShadow />;

// ---------- text boards (crisp, unlit) - same as the kit ----------
const BM = new Map<string, THREE.Material>();
const boardMat = (b: Board) => { const key = b.id + JSON.stringify(b.lines) + (b.bg ?? ''); let m = BM.get(key);
  if (!m) { const px = 512, w = Math.round(px * Math.min(2.6, b.w / b.h)), h = Math.round(w * b.h / b.w);
    m = new THREE.MeshBasicMaterial({map: drawPlaque(b.lines ?? [['?', 1]], {w, h, bg: b.bg ?? '#f2e3c0', border: b.border ?? INK, inner: b.inner}), color: new THREE.Color(0.95, 0.94, 0.92), fog: false}); BM.set(key, m); }
  return m; };
const BoardV: React.FC<{b: Board; s: SM; cam: THREE.Vector3}> = ({b, s, cam}) => {
  if (b.k <= 0.001) return null;
  const ry = b.ry ?? Math.atan2(cam.x - b.p[0], cam.z - b.p[2]);
  return (<group position={b.p} rotation={[0, ry, 0]} scale={b.k}><group rotation={[0, 0, b.roll ?? 0]}>
    <mesh geometry={box} material={s.teakD} position={[0, 0, -0.025]} scale={[b.w + 0.06, b.h + 0.06, 0.03]} castShadow />
    <mesh geometry={plane} material={boardMat(b)} scale={[b.w, b.h, 1]} /></group></group>);
};

const L = (p: V3): V3 => [p[0] - R[0], p[1] - R[1], p[2] - R[2]];
const Room: React.FC<{s: SM; st: Stage; f: number; cam: THREE.Vector3}> = ({s, st, f, cam}) => {
  const P = st.props, {x0, x1, z0, z1, h} = ROOM, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  const sh = L(SHRINE), sk = P.shrine, ry = (p: V3) => Math.atan2(cam.x - p[0], cam.z - p[2]);
  s.halo.opacity = 0.55 * P.halo * (1 + 0.08 * Math.sin(f * 0.4)); s.photoGlow.opacity = 0.5 * P.photoGlow;
  s.sky.color.set(P.cool > 0.2 ? '#8fb0e0' : '#bfe0f4');
  const sway = 0.12 * P.shake * Math.sin(f * 0.5) * Math.exp(-Math.max(0, P.shake - 0.8) * 2);
  return (<group position={R}>
    {/* floor, walls (back + left + right with door), ceiling beams */}
    <M m={s.floor} g={plane} p={[cx, 0, cz]} s={[W, D, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={s.wall} p={[cx, h / 2, z0 - 0.1]} s={[W + 0.4, h, 0.2]} />
    <M m={s.wallS} p={[x0 - 0.1, h / 2, -1.85]} s={[0.2, h, 2.3]} /><M m={s.wallS} p={[x0 - 0.1, h / 2, 2.75]} s={[0.2, h, 4.5]} />
    <M m={s.wallS} p={[x0 - 0.1, 0.55, -0.1]} s={[0.2, 1.1, 1.2]} /><M m={s.wallS} p={[x0 - 0.1, 2.85, -0.1]} s={[0.2, 0.9, 1.2]} />
    {/* window: teak frame, bars, bright sky beyond */}
    <M m={s.teak} p={[x0 + 0.02, 1.12, -0.1]} s={[0.12, 0.08, 1.3]} /><M m={s.teak} p={[x0 + 0.02, 2.4, -0.1]} s={[0.12, 0.08, 1.3]} />
    {[-0.4, -0.2, 0, 0.2, 0.4].map((d) => <M key={d} m={s.bars} g={cyl} p={[x0 - 0.05, 1.76, -0.1 + d]} s={[0.025, 1.24, 0.025]} />)}
    <M m={s.sky} g={plane} p={[x0 - 0.6, 1.76, -0.1]} s={[1.3, 1.3, 1]} r={[0, Math.PI / 2, 0]} sh={false} />
    {!P.open && <M m={s.wallS} p={[x1 + 0.1, h / 2, -1.3]} s={[0.2, h, 3.4]} />}{!P.open && <M m={s.wallS} p={[x1 + 0.1, 2.85, 1.1]} s={[0.2, 0.9, 1.4]} />}
    {!P.open && <><M m={s.teak} p={[x1 + 0.02, 1.2, 0.42]} s={[0.16, 2.4, 0.1]} /><M m={s.teak} p={[x1 + 0.02, 1.2, 1.78]} s={[0.16, 2.4, 0.1]} /><M m={s.teak} p={[x1 + 0.02, 2.42, 1.1]} s={[0.16, 0.1, 1.46]} /></>}
    <M m={s.yard} g={plane} p={[x1 + 2.6, 1.6, 1.1]} s={[7, 3.5, 1]} r={[0, -Math.PI / 2, 0]} sh={false} />
    {/* roof: teak plank ceiling (seen from inside), rafters, fascia beams on the open sides, Mangalore-tile roof slab with eaves */}
    <M m={s.ceil} g={plane} p={[cx, h, cz]} s={[W, D, 1]} r={[Math.PI / 2, 0, 0]} sh={false} />
    {[-3, -1.5, 0, 1.5, 3].map((x) => <M key={x} m={s.beam} p={[x, h - 0.1, cz]} s={[0.16, 0.18, D]} />)}
    <M m={s.beam} p={[cx, h - 0.14, z1 - 0.1]} s={[W + 0.3, 0.26, 0.22]} /><M m={s.beam} p={[x1 - 0.05, h - 0.14, cz]} s={[0.22, 0.26, D]} />
    <M m={s.roof} p={[cx, h + 0.1, cz]} s={[W + 0.9, 0.16, D + 0.9]} />
    {Array.from({length: 12}, (_, i) => <M key={'rt' + i} m={i % 2 ? s.roof : s.roofD} p={[cx, h + 0.2, z0 - 0.4 + (i + 0.5) * (D + 0.8) / 12]} s={[W + 0.9, 0.06, (D + 0.8) / 12 * 0.9]} />)}
    {/* pooja shrine: stepped teak shelf, red cloth, brass pillars + arch */}
    <group position={sh} scale={[1, Math.max(0.001, sk), 1]}>
      <M m={s.teak} p={[0, 0.3, 0]} s={[1.9, 0.6, 0.62]} /><M m={s.teakD} p={[0, 0.78, -0.04]} s={[1.7, 0.36, 0.52]} />
      <M m={s.teakL} p={[0, 1.02, 0.02]} s={[2.0, 0.1, 0.7]} /><M m={s.cloth} p={[0, 0.9, 0.36]} s={[1.86, 0.16, 0.02]} sh={false} />
      {[-0.95, 0.95].map((x) => <M key={x} m={s.brass} g={cyl} p={[x, 1.85, -0.18]} s={[0.05, 1.6, 0.05]} />)}
      <M m={s.brass} g={torus} p={[0, 2.62, -0.18]} s={[0.95, 0.95, 0.6]} />
      <M m={s.brassD} g={sph} p={[0, 3.12 - 0.42, -0.18]} s={0.09} />
    </group>
    {/* deity frame + Cotton photo (pop in), garland, glows */}
    {P.deity > 0.001 && <group position={L(DEITY)} scale={P.deity} rotation={[0, 0, 0.3 * (1 - Math.min(1, P.deity))]}>
      <M m={s.frame} p={[0, 0, -0.02]} s={[0.66, 0.84, 0.05]} /><M m={s.deity} g={plane} p={[0, 0, 0.006]} s={[0.56, 0.74, 1]} sh={false} />
      <mesh geometry={plane} material={s.halo} position={[0, 0.06, 0.02]} scale={[1.3, 1.3, 1]} />
    </group>}
    {P.photo > 0.001 && <group position={L(PHOTO)} scale={P.photo} rotation={[0, 0, -0.35 * (1 - Math.min(1, P.photo))]}>
      <mesh geometry={plane} material={s.photoGlow} position={[0, 0, -0.06]} scale={[1.4, 1.6, 1]} />
      <M m={s.frameD} p={[0, 0, -0.02]} s={[0.66, 0.84, 0.05]} /><M m={s.frame} p={[0, 0, 0.002]} s={[0.6, 0.78, 0.01]} sh={false} />
      <M m={s.photo} g={plane} p={[0, 0, 0.009]} s={[0.52, 0.68, 1]} sh={false} />
      {P.garland > 0.001 && <group position={[0, 0.44 + 0.4 * (1 - Math.min(1, P.garland)), 0.06]} rotation={[0, 0, sway]}>
        {Array.from({length: 23}, (_, i) => { const u = i / 22, x = -0.3 + 0.6 * u, y = -0.66 * Math.pow(Math.sin(u * Math.PI), 1.3);
          return <M key={i} m={s.mari[i % 5 === 2 ? 2 : i % 2]} g={sph} p={[x, y, 0]} s={0.042} />; })}
      </group>}
    </group>}
    {/* brass kalash with coconut + mango leaves, bell */}
    {P.kalash > 0.001 && <group position={[sh[0] + 0.78, 1.07, sh[2] + 0.05]} scale={P.kalash}>
      <M m={s.brass} g={sph} p={[0, 0.13, 0]} s={[0.15, 0.14, 0.15]} /><M m={s.brassD} g={cyl} p={[0, 0.29, 0]} s={[0.07, 0.07, 0.07]} />
      {[0, 1, 2, 3, 4].map((i) => <M key={i} m={s.leaf} g={sph} p={[Math.sin(i * 1.26) * 0.1, 0.34, Math.cos(i * 1.26) * 0.1]} s={[0.04, 0.02, 0.12]} r={[0.4, i * 1.26, 0]} />)}
      <M m={s.coco} g={sph} p={[0, 0.44, 0]} s={[0.1, 0.12, 0.1]} />
    </group>}
    <group position={[sh[0] - 0.75, 2.5, sh[2] + 0.1]} rotation={[0, 0, sway * 1.5]}>
      <M m={s.bars} g={cyl} p={[0, 0.15, 0]} s={[0.006, 0.3, 0.006]} /><M m={s.brass} g={cone} p={[0, -0.04, 0]} s={[0.07, 0.11, 0.07]} />
    </group>
    {/* clay diyas with flames + glow */}
    {DIYAS.map((d, i) => { const p = L(d), lit = P.diyas[i], fl = 1 + 0.12 * Math.sin(f * 0.9 + i * 2) + 0.06 * Math.sin(f * 2.3 + i);
      return <group key={i} position={p}>
        <M m={s.clay} g={bowl} p={[0, 0.045, 0]} s={[0.07, 0.045, 0.07]} r={[Math.PI, 0, 0]} />
        {lit > 0.01 && <><mesh geometry={sph} material={s.flame} position={[0, 0.1, 0]} scale={[0.02 * lit * fl, 0.05 * lit * fl, 0.02 * lit * fl]} />
          <mesh geometry={plane} material={s.glow} position={[0, 0.11, 0.02]} rotation={[0, ry(d), 0]} scale={0.32 * lit * fl} /></>}
      </group>; })}
    {/* kolam in front of the shelf, mat, water pot */}
    {P.rangoli > 0.001 && <M m={s.rangoli} g={plane} p={[sh[0], 0.012, sh[2] + 1.35]} s={[1.3 * P.rangoli, 1.3 * P.rangoli, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />}
    <M m={s.mat} p={[-0.55, 0.01, -1.4]} s={[1.0, 0.02, 0.7]} sh={false} />
    <group position={[-3.7, 0, -2.4]}><M m={s.pot} g={sph} p={[0, 0.3, 0]} s={[0.28, 0.3, 0.28]} /><M m={s.pot} g={cyl} p={[0, 0.6, 0]} s={[0.12, 0.08, 0.12]} /></group>
  </group>);
};

// ---------- paper cut-out people: kit action/expression -> cut-out pose/mood ----------
const ARMS: Record<string, [[number, number], [number, number]]> = {
  idle: [[6, 8], [6, 8]], present: [[55, 25], [55, 25]], point: [[6, 8], [150, 10]], proud: [[25, -120], [25, -120]],
  think: [[20, -70], [40, -150]], shrug: [[20, 95], [20, 95]], lookSide: [[8, 10], [8, 10]], walk: [[6, 8], [6, 8]],
};
const MOOD: Record<string, string> = {happy: 'happy', proud: 'proud', closed: 'neutral', worried: 'worried', surprised: 'shock', shock: 'shock', neutral: 'neutral', smirk: 'happy', grin: 'laugh'};
const lerp2 = (a: [number, number], b: [number, number], k: number): [number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const Cutouts: React.FC<{s: SM; st: Stage; f: number; cam: THREE.Vector3}> = ({s, st, f, cam}) => {
  (window as any).__T = f / 30;
  const tint = new THREE.Color('#fff4e6').lerp(new THREE.Color('#c4d2f2'), Math.min(1, st.props.cool * 1.6));
  return <>{st.people.map((c: PersonP, i) => { const p = s.cut[c.who]; if (!p) return null;
    const act = c.act ?? 'idle', prev = c.from?.act ?? act, k = c.k ?? 1, A = ARMS[act] ?? ARMS.idle, A0 = ARMS[prev] ?? ARMS.idle;
    const expr = (c.expr ?? 'neutral') as string, blinkN = ((f + i * 37) % 97) < 3 ? 1 : 0;
    const gz = c.gaze && c.gaze !== 'cam' ? Math.max(-1, Math.min(1, (c.gaze[0] - c.p[0]) * 0.8)) : 0;
    p.set({mood: MOOD[expr] ?? 'neutral', blink: expr === 'closed' ? 1 : blinkN, look: [gz, 0], armL: lerp2(A0[0], A[0], k), armR: lerp2(A0[1], A[1], k),
      walk: act === 'walk' ? f * 0.42 : null, lean: act === 'think' ? 3 : 0});
    p.at(c.p[0], c.p[1], c.p[2]); p.mat.color.copy(tint); p.face({position: cam});
    return <primitive key={c.who} object={p.group} />; })}</>;
};

type P = {d: SM; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export const SetBefore: React.FC<P> = ({d, f, st, cam}) => <Room s={d} st={st} f={f} cam={cam} />;
export const SetAfter: React.FC<P> = ({d, st, cam, f}) => <><Cutouts s={d} st={st} f={f} cam={cam} />{st.props.boards.map((b) => <BoardV key={b.id} b={b} s={d} cam={cam} />)}</>;
