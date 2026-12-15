// 05_cotton_full outdoor + museum sets in the kit style (flat toon, ink outlines, painted canvas textures):
//  Sky dome (painted sky, clouds, Eastern Ghats + palm silhouettes), WORLD = Godavari delta (river flowing to the sea,
//  dry -> green paddy fields, anicut that builds stone by stone, canals, village on the far bank, famine and building props,
//  giant rice bowl, toon horse), KALLANAI (Kaveri Grand Anicut + mandapam), MUSEUM (hall, anicut model, tool case, portrait).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon} from '../../engine/look/look';
import {RIVER, BANK_Z, FIELDS, ANICUT_X, SEA_X, BOWL, KA, MU, MODEL, CASE, PORTRAIT, type Props, type V3} from './props';

const toon = lookToon;
const INK = '#241726';
const cvs = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.clearRect(0, 0, w, h); f(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const rep = (t: THREE.Texture, x: number, y: number) => { t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

function skyTex(warm: boolean) {
  return cvs(2048, 1024, (g) => { const r = rnd(warm ? 5 : 3);
    const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, warm ? '#f0a070' : '#5fa8e0'); gr.addColorStop(0.42, warm ? '#f7d29a' : '#bfe0f4'); gr.addColorStop(0.5, warm ? '#fbe6c0' : '#e8f2f0'); gr.addColorStop(1, '#d8c8a0');
    g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 26; i++) { const x = r() * 2048, y = 120 + r() * 260, w = 80 + r() * 160; g.fillStyle = warm ? 'rgba(255,236,210,.85)' : 'rgba(255,255,255,.92)';
      for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * w * 0.28, y - Math.sin(k / 4 * Math.PI) * w * 0.22, w * 0.3, w * 0.2, 0, 0, 7); g.fill(); } }
    const hills = (y0: number, amp: number, col: string, seed: number) => { const q = rnd(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, 1024); let y = y0;
      for (let x = 0; x <= 2048; x += 32) { y = y0 - amp * (0.5 + 0.5 * Math.sin(x / 180 + seed)) - q() * amp * 0.3; g.lineTo(x, y); } g.lineTo(2048, 1024); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(36,23,38,.35)'; g.lineWidth = 3; g.stroke(); };
    hills(520, 70, warm ? '#c8907a' : '#8fb0b8', 1); hills(540, 45, warm ? '#a87a68' : '#6f9a8a', 4);
    for (let i = 0; i < 40; i++) { const x = r() * 2048, h = 40 + r() * 40; g.strokeStyle = '#3f6a3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 548); g.lineTo(x + 4, 548 - h); g.stroke();
      g.fillStyle = '#3f7a34'; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; g.beginPath(); g.ellipse(x + 4 + Math.cos(a) * 14, 548 - h + Math.sin(a) * 5, 16, 5, a, 0, 7); g.fill(); } }
    g.fillStyle = '#7a9a4a'; g.fillRect(0, 548, 2048, 476); });
}

export const useWorldMats = () => useMemo(() => {
  const crack = cvs(512, 512, (g) => { const r = rnd(9); g.strokeStyle = 'rgba(90,60,30,.85)'; g.lineWidth = 3;
    for (let i = 0; i < 60; i++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); } });
  const rows = cvs(256, 256, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(0,0,0,.10)'; for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 256, 10); });
  const water = cvs(256, 256, (g) => { g.fillStyle = '#3f9ac0'; g.fillRect(0, 0, 256, 256); const r = rnd(4); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 256, l = 20 + r() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y); g.stroke(); } });
  const stone = cvs(256, 128, (g) => { g.fillStyle = '#b8ab94'; g.fillRect(0, 0, 256, 128); const r = rnd(2); g.strokeStyle = 'rgba(60,45,35,.7)'; g.lineWidth = 4;
    for (let y = 0; y < 128; y += 32) for (let x = (y / 32) % 2 * 32; x < 256; x += 64) { g.fillStyle = `rgba(${150 + r() * 40},${140 + r() * 30},${120 + r() * 30},1)`; g.fillRect(x + 2, y + 2, 60, 28); g.strokeRect(x + 2, y + 2, 60, 28); } });
  const sand = cvs(256, 256, (g) => { g.fillStyle = '#e2c890'; g.fillRect(0, 0, 256, 256); const r = rnd(6); for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(160,120,60,.35)' : 'rgba(255,240,200,.5)'; g.fillRect(r() * 256, r() * 256, 2, 2); }
    g.strokeStyle = 'rgba(180,140,80,.5)'; g.lineWidth = 3; for (let y = 20; y < 256; y += 40) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x / 20) * 5); g.stroke(); } });
  const thatch = cvs(128, 128, (g) => { g.fillStyle = '#c9a050'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(120,80,30,.6)'; g.lineWidth = 2; for (let x = 0; x < 128; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, 128); g.stroke(); } });
  const marble = cvs(256, 256, (g) => { g.fillStyle = '#e8e0d0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#c8bca8'; g.lineWidth = 4; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); g.strokeRect(128, 0, 128, 128); g.strokeRect(0, 128, 128, 128); });
  const mwall = cvs(512, 256, (g) => { g.fillStyle = '#f0e4c8'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#2f5a6a'; g.fillRect(0, 200, 512, 56); g.fillStyle = '#d8a640'; g.fillRect(0, 194, 512, 6); });
  return {
    skyDay: new THREE.MeshBasicMaterial({map: skyTex(false), side: THREE.BackSide, fog: false}), skyGold: new THREE.MeshBasicMaterial({map: skyTex(true), side: THREE.BackSide, fog: false}),
    ground: toon({color: '#b99a64'}), bank: toon({color: '#a8885a'}), path: toon({color: '#c9ad7a'}),
    field: toon({map: rep(rows, 6, 6), color: '#c9a56a'}), crack: new THREE.MeshBasicMaterial({map: rep(crack, 2, 2), transparent: true, depthWrite: false, opacity: 1}),
    bund: toon({color: '#9a7a4a'}), tuft: toon({color: '#5fa83a'}), tuftD: toon({color: '#4a8a2e'}),
    water: toon({map: rep(water, 8, 2), color: '#ffffff'}), waterK: toon({map: rep(water.clone(), 4, 2), color: '#ffffff'}), sea: toon({color: '#2f7fb0'}), foam: new THREE.MeshBasicMaterial({color: '#f4fbff', transparent: true, opacity: 0.0, depthWrite: false}),
    sand: toon({map: rep(sand, 10, 2)}), sandBar: toon({map: rep(sand.clone(), 2, 1), color: '#f0d8a0'}),
    stone: toon({map: rep(stone, 1, 1)}), stoneK: toon({map: rep(stone.clone(), 3, 1), color: '#e8e0d0'}), rock: toon({color: '#8a8078'}), lime: toon({color: '#f6f4ee'}),
    mud: toon({color: '#b5703e'}), thatch: toon({map: thatch}), trunk: toon({color: '#7a5a3a'}), palm: toon({color: '#4f8a3a'}), palmD: toon({color: '#3f7030'}),
    dead: toon({color: '#5a4636'}), pot: toon({color: '#a8582e'}), crow: toon({color: '#26222a'}), bamboo: toon({color: '#c8a85a'}),
    horse: toon({color: '#7a4a2a'}), horseD: toon({color: '#3a2416'}), saddle: toon({color: '#b2391f'}),
    bowl: toon({color: '#c8432a'}), bowlIn: toon({color: '#f2e3c0'}), rice: toon({color: '#fbf8f0'}), leafG: toon({color: '#3f8a3a', side: THREE.DoubleSide}),
    marble: toon({map: rep(marble, 6, 4)}), mwall: toon({map: mwall}), wood: toon({color: '#7a4526'}), glass: new THREE.MeshBasicMaterial({color: '#cfe8f4', transparent: true, opacity: 0.22, depthWrite: false}),
    brass: toon({color: '#e0a83a'}), iron: toon({color: '#4a4a52'}), cloth: toon({color: '#2f5a6a'}), gopuram: toon({color: '#d8b07a'}),
  };
}, []);
export type WM = ReturnType<typeof useWorldMats>;

const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 18), sph = new THREE.SphereGeometry(1, 18, 12), plane = new THREE.PlaneGeometry(1, 1),
  cone = new THREE.ConeGeometry(1, 1, 14), torus = new THREE.TorusGeometry(1, 0.25, 6, 14);
const bowlG = new THREE.LatheGeometry(Array.from({length: 12}, (_, i) => { const a = (i / 11) * Math.PI / 2; return new THREE.Vector2(Math.max(0.001, Math.sin(a)), 1 - Math.cos(a)); }), 32);
const M: React.FC<{m: THREE.Material; p: V3; s: V3 | number; g?: THREE.BufferGeometry; r?: V3; sh?: boolean}> = ({m, p, s, g = box, r, sh = true}) =>
  <mesh geometry={g} material={m} position={p} scale={s as any} rotation={r} castShadow={sh} receiveShadow />;
const pk = (k: number) => Math.max(0.001, k);

export const Sky: React.FC<{m: WM; at: V3; warm?: boolean; r?: number}> = ({m, at, warm, r = 90}) =>
  <mesh geometry={sph} material={warm ? m.skyGold : m.skyDay} position={[at[0], at[1] - 8, at[2]]} scale={r} />;

const Palm: React.FC<{m: WM; p: V3; h?: number; f: number; seed?: number}> = ({m, p, h = 4.2, f, seed = 0}) => {
  const lean = 0.12 * Math.sin(seed * 3.1), sway = 0.04 * Math.sin(f * 0.05 + seed);
  return (<group position={p} rotation={[0, seed, lean]}>
    <M m={m.trunk} g={cyl} p={[0, h / 2, 0]} s={[0.12, h, 0.12]} />
    <group position={[0, h, 0]} rotation={[0, 0, sway]}>{Array.from({length: 8}, (_, i) => <group key={i} rotation={[0, (i / 8) * Math.PI * 2, 0]}>
      <M m={i % 2 ? m.palm : m.palmD} g={sph} p={[0.75, -0.25, 0]} s={[0.85, 0.06, 0.2]} r={[0, 0, -0.45]} /></group>)}
      <M m={m.trunk} g={sph} p={[0, -0.1, 0]} s={0.16} /></group>
  </group>);
};
export const Hut: React.FC<{m: WM; p: V3; ry?: number; s?: number}> = ({m, p, ry = 0, s = 1}) => (<group position={p} rotation={[0, ry, 0]} scale={s}>
  <M m={m.mud} g={cyl} p={[0, 0.9, 0]} s={[1.3, 1.8, 1.3]} /><M m={m.thatch} g={cone} p={[0, 2.35, 0]} s={[1.75, 1.4, 1.75]} />
  <M m={m.dead} p={[0, 0.65, 1.28]} s={[0.55, 1.3, 0.06]} sh={false} /></group>);

/** toon horse, walking along its local +x (legs swing with `walk` phase) */
export const Horse: React.FC<{m: WM; p: V3; ry: number; walk: number}> = ({m, p, ry, walk}) => {
  const leg = (i: number) => Math.sin(walk + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.35;
  return (<group position={p} rotation={[0, ry, 0]}>
    <M m={m.horse} g={sph} p={[0, 1.15 + 0.03 * Math.abs(Math.sin(walk)), 0]} s={[0.78, 0.36, 0.3]} />
    <M m={m.saddle} g={sph} p={[-0.05, 1.42, 0]} s={[0.32, 0.1, 0.32]} />
    <group position={[0.62, 1.35, 0]} rotation={[0, 0, -0.75 + 0.05 * Math.sin(walk * 2)]}><M m={m.horse} g={cyl} p={[0, 0.32, 0]} s={[0.15, 0.7, 0.17]} />
      <M m={m.horseD} p={[-0.1, 0.34, 0]} s={[0.07, 0.62, 0.05]} />
      <group position={[0, 0.68, 0]} rotation={[0, 0, 1.4]}><M m={m.horse} p={[0.18, 0, 0]} s={[0.46, 0.2, 0.2]} />
        <M m={m.horseD} g={cone} p={[-0.04, 0.12, 0.06]} s={[0.04, 0.12, 0.04]} /><M m={m.horseD} g={cone} p={[-0.04, 0.12, -0.06]} s={[0.04, 0.12, 0.04]} /></group></group>
    {[[0.45, 0.14], [0.45, -0.14], [-0.5, 0.14], [-0.5, -0.14]].map(([x, z], i) => <group key={i} position={[x, 1.0, z]} rotation={[0, 0, leg(i)]}>
      <M m={m.horse} g={cyl} p={[0, -0.45, 0]} s={[0.07, 0.9, 0.07]} /><M m={m.horseD} g={cyl} p={[0, -0.93, 0]} s={[0.085, 0.08, 0.085]} /></group>)}
    <group position={[-0.78, 1.2, 0]} rotation={[0, 0, 0.5 + 0.12 * Math.sin(walk * 1.3)]}><M m={m.horseD} g={cone} p={[0, -0.32, 0]} s={[0.09, 0.7, 0.09]} r={[0, 0, Math.PI]} /></group>
  </group>);
};

// ---------- WORLD: Godavari delta ----------
const PLOTS: [number, number][] = []; for (let x = FIELDS.x0; x < FIELDS.x1; x += 4.4) for (let z = FIELDS.z0; z < FIELDS.z1; z += 3.9) PLOTS.push([x + 2.2, z + 1.95]);
const tuftMesh = (() => { if (typeof document === 'undefined') return null as any; const g = new THREE.ConeGeometry(0.07, 0.34, 5); g.translate(0, 0.17, 0); return g; })();
export const World: React.FC<{m: WM; P: Props; f: number}> = ({m, P, f}) => {
  const tufts = useMemo(() => { const r = rnd(12), pts: [number, number, number][] = [];
    for (const [px, pz] of PLOTS) for (let i = 0; i < 26; i++) pts.push([px + (r() - 0.5) * 3.9, pz + (r() - 0.5) * 3.4, r()]);
    const im = new THREE.InstancedMesh(tuftMesh, m.tuft, pts.length); im.castShadow = false; im.receiveShadow = true; return {im, pts}; }, [m]);
  // fields: colour + crack overlay by greenness; tufts spring up in a wave from the canal side (x = ANICUT_X)
  m.field.color.set(new THREE.Color('#c9a56a').lerp(new THREE.Color('#7fb048'), P.green)); m.crack.opacity = 0.9 * (1 - P.green) * (0.4 + 0.6 * P.dead + 0.6 * (1 - P.water * 0) * 0);
  const o = new THREE.Object3D();
  tufts.pts.forEach(([x, z, r], i) => { const k = Math.max(0, Math.min(1.15, (P.green * 1.6 - (x - FIELDS.x0) / (FIELDS.x1 - FIELDS.x0) * 0.6 - r * 0.2) * 2));
    o.position.set(x, 0.02, z); o.rotation.set(0.1 * Math.sin(f * 0.07 + x), r * 6, 0.1 * Math.cos(f * 0.06 + z)); o.scale.setScalar(Math.max(0.001, k)); o.updateMatrix(); tufts.im.setMatrixAt(i, o.matrix); });
  tufts.im.instanceMatrix.needsUpdate = true;
  (m.water.map as THREE.Texture).offset.x = -f * 0.006 * (0.5 + P.flow); (m.foam).opacity = 0.85 * P.foam;
  const wy = RIVER.y - 0.32 * (1 - P.water), rz = (RIVER.z0 + RIVER.z1) / 2, rw = RIVER.z1 - RIVER.z0;
  const built = Math.floor(P.anicut * 12 + 1e-6), part = P.anicut * 12 - built;
  return (<group>
    {/* ground, banks, path */}
    <M m={m.ground} g={plane} p={[0, 0, 25.35]} s={[200, 39.3, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={m.ground} g={plane} p={[0, 0, -38.35]} s={[200, 73.3, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={m.path} g={plane} p={[0, 0.01, BANK_Z]} s={[200, 1.6, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={m.bank} p={[0, -0.25, RIVER.z1 + 0.35]} s={[200, 0.5, 0.7]} /><M m={m.bank} p={[0, -0.25, RIVER.z0 - 0.35]} s={[200, 0.5, 0.7]} />
    {/* river: sand bed, sandbars (show when the water is low), flowing water, sea */}
    <M m={m.sand} g={plane} p={[-5, -0.62, rz]} s={[110, rw, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    {[[-14, 2.2, 3.2], [-2, 1.4, 2.6], [9, 3.0, 3.6]].map(([x, z, l], i) => <M key={i} m={m.sandBar} g={sph} p={[x, -0.6 + 0.32 * (1 - P.water), z]} s={[l, 0.35, 1.0]} />)}
    <M m={m.water} g={plane} p={[-5, wy, rz]} s={[110, rw, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={m.sea} g={plane} p={[SEA_X + 50, -0.3, 0]} s={[100, 120, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={m.sand} g={plane} p={[SEA_X + 1.5, -0.2, 12]} s={[4, 30, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    {P.flow > 0.01 && Array.from({length: 10}, (_, i) => { const u = ((f * 0.01 + i / 10) % 1), x = -20 + u * (SEA_X + 4);
      return <M key={i} m={m.foam} g={cone} p={[x, wy + 0.08, RIVER.z0 + 1 + (i % 3) * 1.8]} s={[0.25 * P.flow, 0.7 * P.flow, 0.25 * P.flow]} r={[0, 0, -Math.PI / 2]} sh={false} />; })}
    {/* anicut (weir) across the river, built stone course by stone course */}
    {Array.from({length: built + (part > 0.01 ? 1 : 0)}, (_, i) => { const k = i < built ? 1 : part, z = RIVER.z0 + (i + 0.5) * (rw / 12);
      return <M key={i} m={m.stone} p={[ANICUT_X, -0.35 + 0.45 * pk(k), z]} s={[1.5, 0.9 * pk(k), rw / 12 + 0.01]} />; })}
    {P.foam > 0.01 && <M m={m.foam} p={[ANICUT_X + 0.95, wy + 0.2, (RIVER.z0 + RIVER.z1) / 2]} s={[0.5, 0.35, rw]} sh={false} />}
    {/* canal from the anicut head into the fields */}
    {P.canal > -1 && P.site + P.canal + P.green > 0.01 && <M m={m.bund} p={[ANICUT_X + 16, -0.02, FIELDS.z0 - 0.9]} s={[32, 0.06, 0.9]} sh={false} />}
    {P.canal > 0.01 && <M m={m.water} p={[ANICUT_X + 16 * P.canal, 0.03, FIELDS.z0 - 0.9]} s={[32 * P.canal, 0.04, 0.7]} sh={false} />}
    {/* fields with bunds + paddy tufts */}
    <M m={m.field} g={plane} p={[(FIELDS.x0 + FIELDS.x1) / 2, 0.012, (FIELDS.z0 + FIELDS.z1) / 2]} s={[FIELDS.x1 - FIELDS.x0, FIELDS.z1 - FIELDS.z0, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    {m.crack.opacity > 0.01 && <mesh geometry={plane} material={m.crack} position={[(FIELDS.x0 + FIELDS.x1) / 2, 0.02, (FIELDS.z0 + FIELDS.z1) / 2]} scale={[FIELDS.x1 - FIELDS.x0, FIELDS.z1 - FIELDS.z0, 1]} rotation={[-Math.PI / 2, 0, 0]} />}
    {Array.from({length: 11}, (_, i) => <M key={'bx' + i} m={m.bund} p={[FIELDS.x0 + i * 4.4, 0.06, (FIELDS.z0 + FIELDS.z1) / 2]} s={[0.25, 0.12, FIELDS.z1 - FIELDS.z0]} sh={false} />)}
    {Array.from({length: 5}, (_, i) => <M key={'bz' + i} m={m.bund} p={[0, 0.06, FIELDS.z0 + i * 3.9]} s={[FIELDS.x1 - FIELDS.x0, 0.12, 0.25]} sh={false} />)}
    <primitive object={tufts.im} />
    {/* far bank village + palms */}
    {[[-16, -6], [-9, -8], [-2, -6.5], [6, -7.5], [13, -6], [20, -8.5]].map(([x, z], i) => <Hut key={i} m={m} p={[x, 0, z]} ry={i} s={0.9 + (i % 3) * 0.1} />)}
    {[-24, -19, -12, -5, 2, 9, 16, 24, 30].map((x, i) => <Palm key={'pf' + i} m={m} p={[x, 0, -3.2 - (i % 3) * 1.6]} h={3.6 + (i % 4) * 0.5} f={f} seed={i} />)}
    {[-20, -6, 14, 26].map((x, i) => <Palm key={'pn' + i} m={m} p={[x, 0, FIELDS.z0 - 1.9 + (i % 2) * 0.2]} h={4 + (i % 2) * 0.6} f={f} seed={i + 9} />)}
    {/* famine: dead tree, empty pots, crows */}
    {P.dead > 0.01 && <group scale={pk(P.dead)} position={[-3.2, 0, BANK_Z + 1.2]}>
      <M m={m.dead} g={cyl} p={[0, 1.2, 0]} s={[0.12, 2.4, 0.12]} /><M m={m.dead} g={cyl} p={[0.4, 2.0, 0]} s={[0.05, 1.1, 0.05]} r={[0, 0, -0.8]} /><M m={m.dead} g={cyl} p={[-0.35, 1.8, 0]} s={[0.05, 0.9, 0.05]} r={[0, 0, 0.9]} />
      {[[0.9, 2.42], [-0.7, 2.18]].map(([x, y], i) => <M key={i} m={m.crow} g={cone} p={[x, y + 0.03 * Math.sin(f * 0.3 + i), 0]} s={[0.09, 0.22, 0.09]} r={[0, 0, Math.PI / 2 * (i ? 1 : -1)]} />)}
      {[[1.4, 0.6], [1.9, 0.2], [1.6, -0.4]].map(([x, z], i) => <M key={'p' + i} m={m.pot} g={sph} p={[x, 0.22, z]} s={[0.24, 0.22, 0.24]} r={[i * 0.8, 0, 1.2 * (i % 2)]} />)}
    </group>}
    {/* construction site: stone piles, lime heap, bamboo ramps */}
    {P.site > 0.01 && <group scale={pk(P.site)} position={[ANICUT_X + 5.2, 0, BANK_Z - 0.2]}>
      {Array.from({length: 9}, (_, i) => <M key={i} m={i % 3 ? m.rock : m.stone} g={i % 2 ? box : sph} p={[(i % 3) * 0.45 - 0.4, 0.18 + Math.floor(i / 3) * 0.26, Math.floor(i / 3) * 0.12]} s={[0.36, 0.26, 0.3]} r={[0, i, 0]} />)}
      <M m={m.lime} g={cone} p={[2.0, 0.35, 0.3]} s={[0.7, 0.7, 0.7]} />
      {[-1.6, -2.4].map((x) => <M key={x} m={m.bamboo} g={cyl} p={[x, 1.0, -0.8]} s={[0.05, 2.2, 0.05]} r={[0.35, 0, 0]} />)}
    </group>}
    {/* giant rice bowl rising out of the green delta */}
    {P.bowl > 0.01 && <group position={BOWL} scale={1.6 * pk(P.bowl)}>
      <mesh geometry={bowlG} material={m.bowl} rotation={[Math.PI, 0, 0]} position={[0, 1.0, 0]} castShadow />
      <M m={m.rice} g={sph} p={[0, 0.98, 0]} s={[0.92, 0.42, 0.92]} />
      {Array.from({length: 14}, (_, i) => <M key={i} m={m.rice} g={sph} p={[Math.cos(i * 0.9) * 0.55 * ((i % 3) / 3 + 0.4), 1.25 + (i % 3) * 0.06, Math.sin(i * 0.9) * 0.55 * ((i % 3) / 3 + 0.4)]} s={0.12} />)}
      <M m={m.leafG} g={plane} p={[0, 0.02, 0]} s={[2.8, 1.6, 1]} r={[-Math.PI / 2, 0, 0.4]} sh={false} />
    </group>}
    {P.horse && <Horse m={m} p={P.horse.p} ry={P.horse.ry} walk={P.horse.walk} />}
  </group>);
};

// ---------- KALLANAI: Kaveri Grand Anicut ----------
export const Kallanai: React.FC<{m: WM; P: Props; f: number}> = ({m, P, f}) => {
  (m.waterK.map as THREE.Texture).offset.x = -f * 0.008;
  const rz = (RIVER.z0 + RIVER.z1) / 2, rw = RIVER.z1 - RIVER.z0;
  return (<group position={KA}>
    <M m={m.ground} g={plane} p={[0, 0, 25.35]} s={[120, 39.3, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={m.ground} g={plane} p={[0, 0, -38.35]} s={[120, 73.3, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={m.path} g={plane} p={[0, 0.01, BANK_Z]} s={[120, 1.6, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={m.sand} g={plane} p={[0, -0.62, rz]} s={[120, rw, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={m.waterK} g={plane} p={[-30, RIVER.y + 0.12, rz]} s={[60, rw, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={m.waterK} g={plane} p={[30, RIVER.y - 0.12, rz]} s={[60, rw, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    {/* the old stone dam on sand: big irregular courses, curved, with water spilling over */}
    {Array.from({length: 14}, (_, i) => { const z = RIVER.z0 - 0.4 + (i + 0.5) * ((rw + 0.8) / 14), x = 0.5 * Math.sin((i / 13) * Math.PI);
      return <group key={i}><M m={m.stoneK} p={[x, 0.05, z]} s={[2.4, 1.4, (rw + 0.8) / 14 + 0.02]} /><M m={m.stoneK} p={[x - 0.2, 0.85, z]} s={[1.6, 0.3, (rw + 0.8) / 14 - 0.02]} /><M m={m.rock} p={[x + 1.3, -0.4, z]} s={[0.6, 0.5, 0.4]} r={[0, i, 0.3]} /></group>; })}
    {Array.from({length: 7}, (_, i) => <mesh key={'w' + i} geometry={plane} material={m.foam} position={[1.35, 0.05, RIVER.z0 + 0.4 + i * 0.85]} rotation={[0, Math.PI / 2, 0]} scale={[0.7, 0.55 + 0.05 * Math.sin(f * 0.4 + i), 1]} />)}
    {/* stone mandapam on the bank */}
    <group position={[-4.5, 0, BANK_Z + 2.8]}>
      <M m={m.stoneK} p={[0, 0.2, 0]} s={[2.6, 0.4, 2.0]} />
      {[[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]].map(([x, z], i) => <M key={i} m={m.gopuram} p={[x, 1.25, z]} s={[0.24, 1.7, 0.24]} />)}
      <M m={m.gopuram} p={[0, 2.2, 0]} s={[2.8, 0.25, 2.2]} /><M m={m.gopuram} g={cone} p={[0, 2.85, 0]} s={[1.3, 1.1, 1.1]} />
    </group>
    {[-18, -11, 8, 15, 22].map((x, i) => <Palm key={i} m={m} p={[x, 0, -3.4 - (i % 2) * 1.5]} h={3.8 + (i % 3) * 0.4} f={f} seed={i * 2} />)}
    {[-8, 6].map((x, i) => <Palm key={'n' + i} m={m} p={[x, 0, BANK_Z + 3.6]} h={4.2} f={f} seed={i + 5} />)}
    {void P}
  </group>);
};

// ---------- MUSEUM ----------
export const Museum: React.FC<{m: WM; P: Props; f: number; photo: THREE.Material}> = ({m, P, f, photo}) => {
  (m.water.map as THREE.Texture).offset.x = -f * 0.006;
  const L = (p: V3): V3 => [p[0] - MU[0], p[1] - MU[1], p[2] - MU[2]];
  return (<group position={MU}>
    <M m={m.marble} g={plane} p={[0, 0, 1]} s={[11, 9, 1]} r={[-Math.PI / 2, 0, 0]} sh={false} />
    <M m={m.mwall} p={[0, 1.8, -3.1]} s={[10.6, 3.6, 0.2]} /><M m={m.mwall} p={[-5.2, 1.8, 1]} s={[0.2, 3.6, 8.2]} />
    {/* Cotton portrait */}
    <group position={L(PORTRAIT)}><M m={m.wood} p={[0, 0, -0.02]} s={[1.0, 1.28, 0.06]} /><mesh geometry={plane} material={photo} position={[0, 0, 0.015]} scale={[0.84, 1.1, 1]} /></group>
    {/* anicut model on a table: mini river, weir, canals */}
    <group position={L(MODEL)}>
      <M m={m.wood} p={[0, -0.48, 0]} s={[2.0, 0.9, 1.1]} />
      <group scale={pk(P.model)}><M m={m.ground} p={[0, 0.02, 0]} s={[1.9, 0.06, 1.0]} /><M m={m.water} p={[0, 0.055, -0.15]} s={[1.9, 0.02, 0.4]} />
        <M m={m.stone} p={[-0.2, 0.09, -0.15]} s={[0.12, 0.08, 0.42]} /><M m={m.water} p={[0.45, 0.06, 0.2]} s={[0.9, 0.02, 0.06]} />
        {Array.from({length: 18}, (_, i) => <M key={i} m={m.tuft} g={cone} p={[-0.8 + (i % 9) * 0.2, 0.1, 0.32 + Math.floor(i / 9) * 0.12]} s={[0.03, 0.08, 0.03]} />)}</group>
      <mesh geometry={box} material={m.glass} position={[0, 0.35, 0]} scale={[1.95, 0.6, 1.05]} />
    </group>
    {/* glass case with his tools: theodolite on tripod, measuring chain, compass */}
    <group position={L(CASE)}>
      <M m={m.wood} p={[0, 0.45, 0]} s={[1.4, 0.9, 0.8]} /><mesh geometry={box} material={m.glass} position={[0, 1.4, 0]} scale={[1.4, 1.0, 0.8]} />
      <group scale={pk(P.tools)} position={[0, 0.9, 0]}>
        {[0, 2.1, 4.2].map((a) => <M key={a} m={m.wood} g={cyl} p={[-0.3 + Math.sin(a) * 0.08, 0.3, Math.cos(a) * 0.08]} s={[0.012, 0.6, 0.012]} r={[Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25]} />)}
        <M m={m.brass} g={cyl} p={[-0.3, 0.68, 0]} s={[0.05, 0.3, 0.05]} r={[0, 0, Math.PI / 2]} />
        {Array.from({length: 8}, (_, i) => <M key={i} m={m.iron} g={torus} p={[0.15 + i * 0.06, 0.04, 0.1]} s={0.035} r={[Math.PI / 2, 0, i * 0.7]} />)}
        <M m={m.brass} g={cyl} p={[0.45, 0.05, -0.15]} s={[0.1, 0.03, 0.1]} />
      </group>
    </group>
    {[-3.5, 3.5].map((x) => <M key={x} m={m.cloth} p={[x, 0.45, 2.6]} s={[0.08, 0.9, 0.08]} />)}
    <M m={m.cloth} p={[0, 0.9, 2.6]} s={[7, 0.04, 0.04]} />
  </group>);
};
