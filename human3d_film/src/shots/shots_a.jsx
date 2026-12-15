// Shots 1-8: pooja room, the question, 1833 famine, wasted river, dry field, Cotton arrives, sand problem, Kallanai.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { C } from '../cues.js';
import { Env, Sun, Cam, ActorNode, useActor, Title3D, Diya, PictureFrame, usePortrait, sepiaMaterial, garlandGeometry, marigoldMat, Motes, useLocal, shake } from '../props.jsx';
import { Room, Ground, Water, Weir, Hut, Palms, DeadTrees, Puffs, Fall, Paddy } from '../sets.jsx';
import { plaster, wood, tiles, crackedEarth, sand, repeat, canvasTex, mud, stoneBlocks } from '../textures.js';
import { track, popIn, spring, clamp, smooth, ramp, mix, softBack, easeOutBack, rng } from '../lib.js';

const std = (o) => new THREE.MeshStandardMaterial(o);

// ---------------------------------------------------------------- shared: sola topi for Cotton outdoors
export function topi() {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: 0xe9e1cc, roughness: 0.8, sheen: 0.5 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m); dome.scale.set(1.0, 0.95, 1.18); dome.castShadow = true; g.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.19, 0.014, 40), m); brim.scale.set(1, 1, 1.15); brim.position.y = -0.005; brim.castShadow = true; g.add(brim);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.101, 0.101, 0.022, 32), new THREE.MeshStandardMaterial({ color: 0x5a4a32 })); band.scale.set(1, 1, 1.18); band.position.y = 0.012; g.add(band);
  return g;
}
export function withTopi(a) { a.attach('head', topi(), [0, 0.142 * a.scale / 1.03, -0.008]); return a; }

// ---------------------------------------------------------------- pooja picture (sun, lotus, lamp - no specific deity)
function poojaPicture() {
  return canvasTex(420, 540, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.42, h * 0.7);
    g.addColorStop(0, '#ffd774'); g.addColorStop(0.35, '#f08a1c'); g.addColorStop(1, '#8a1d12');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,240,180,0.55)'; c.lineWidth = 3;
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 60, h * 0.42 + Math.sin(a) * 60); c.lineTo(w / 2 + Math.cos(a) * 400, h * 0.42 + Math.sin(a) * 400); c.stroke(); }
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(w / 2, h * 0.42, 58, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c0391b'; c.font = 'bold 84px "Nirmala UI"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ॐ', w / 2, h * 0.43);
    // lotus
    const petal = (x, y, rx, ry, rot, col) => { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath(); c.ellipse(0, -ry, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.restore(); };
    for (let i = -3; i <= 3; i++) petal(w / 2, h * 0.86, 24, 62, i * 0.33, i % 2 ? '#f6a3b8' : '#e46b8e');
    c.fillStyle = '#2f7a3a'; c.fillRect(0, h * 0.9, w, h * 0.1);
    c.strokeStyle = '#e8b64a'; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24);
  });
}

// ---------------------------------------------------------------- pooja room set (used by shots 1 and 2)
function PoojaSet({ t0, garlandDrop = null }) {
  const portraitActor = useActor('cotton', 'cotton', a => a.play('idle', 0));
  const portrait = usePortrait(portraitActor, { camPos: [0, 1.62, 1.7], look: [0, 1.56, 0], fov: 24, bg: 0x7a6650, pose: 1.2 });
  const pic = useMemo(() => poojaPicture(), []);
  const sep = useMemo(() => sepiaMaterial(portrait, 0.88), []);
  const deity = useMemo(() => new THREE.MeshStandardMaterial({ map: pic, roughness: 0.5, emissive: 0x401000, emissiveIntensity: 0.15 }), []);
  const shelf = useMemo(() => {
    const g = new THREE.Group();
    const wm = std({ ...repeat(wood(0x6b4426, 0x3a2213, 21, 3), 1, 1), roughness: 0.55 });
    const box = (w, h, d, x, y, z, m = wm) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
    box(1.4, 0.82, 0.46, 0, 0.41, -1.25);
    box(1.48, 0.05, 0.52, 0, 0.845, -1.24);
    // carved pillars + top arch beam
    for (const x of [-0.7, 0.7]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.15, 16), wm); p.position.set(x, 1.44, -1.2); p.castShadow = true; g.add(p); }
    box(1.56, 0.1, 0.12, 0, 2.05, -1.2);
    // red cloth on the shelf
    box(1.3, 0.012, 0.44, 0, 0.875, -1.24, std({ color: 0xa11a26, roughness: 0.8 }));
    return g;
  }, []);
  const leaves = useMemo(() => {   // mango-leaf toran across the top beam
    const geo = new THREE.SphereGeometry(0.06, 8, 6); geo.scale(0.35, 1, 0.08);
    const im = new THREE.InstancedMesh(geo, std({ color: 0x3f7a2a, roughness: 0.6 }), 20);
    const M = new THREE.Matrix4();
    for (let i = 0; i < 20; i++) { const x = -0.72 + i * 1.44 / 19; M.compose(new THREE.Vector3(x, 1.95 - 0.02 * Math.sin(i), -1.13), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0, (i % 2 ? 0.15 : -0.15))), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, M); }
    return im;
  }, []);
  const garl = useMemo(() => { const g1 = new THREE.Mesh(garlandGeometry(0.5, 0.3, 40, 0.02), marigoldMat()); g1.castShadow = true; const g2 = g1.clone(); return [g1, g2]; }, []);
  const brass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.9, roughness: 0.3 }), []);
  useLocal((t) => {
    const sw = 0.05 * Math.sin(t * 2.1) * Math.exp(-Math.max(0, t - (garlandDrop ?? 99)) * 0.8) + 0.02 * Math.sin(t * 1.3);
    garl[0].position.set(-0.33, 1.74, -1.4); garl[0].rotation.z = sw;
    let gy = 1.74;
    if (garlandDrop != null) { const k = popIn(t, garlandDrop, 0.9); gy = 1.74 + (1 - k) * 0.6; garl[1].visible = t >= garlandDrop - 0.4; }
    garl[1].position.set(0.33, gy, -1.4); garl[1].rotation.z = -sw;
  });
  return (<>
    <Room w={3.4} d={3.0} h={2.8} wall={plaster(0xf3ead2, 0xd2bd8e, 2)} wallRepeat={[2.2, 1.6]} floor={tiles(0x8e3a26, 0x5a2216, 19, 5)} floorRepeat={[2, 2]} window={{ wall: 'left', rect: [0.3, 1.5, 0.9, 1.0] }} />
    <primitive object={shelf} />
    <primitive object={leaves} />
    <PictureFrame tex={pic} material={deity} w={0.42} h={0.54} pos={[-0.33, 1.42, -1.44]} />
    <PictureFrame material={sep} w={0.42} h={0.54} pos={[0.33, 1.42, -1.44]} />
    <primitive object={garl[0]} /><primitive object={garl[1]} />
    {/* brass kalasha and plate of flowers */}
    <mesh position={[-0.42, 0.98, -1.2]} material={brass} castShadow><sphereGeometry args={[0.09, 24, 16]} /></mesh>
    <mesh position={[-0.42, 1.08, -1.2]} castShadow><coneGeometry args={[0.05, 0.12, 12]} /><meshStandardMaterial color={0x3f7a2a} /></mesh>
    <mesh position={[0.42, 0.89, -1.15]} material={brass} castShadow><cylinderGeometry args={[0.13, 0.11, 0.02, 32]} /></mesh>
    <Diya pos={[0.0, 0.97, -1.12]} scale={1.1} lit={t => popIn(t + t0, C.chalaIntlo + 0.45, 0.5)} />
    <Diya pos={[-0.22, 0.97, -1.2]} scale={0.8} lit={t => popIn(t + t0, C.chalaIntlo + 0.75, 0.5)} />
    <Diya pos={[0.22, 0.97, -1.2]} scale={0.8} lit={t => popIn(t + t0, C.chalaIntlo + 0.95, 0.5)} />
    <Puffs pos={[0.5, 1.0, -1.18]} color={0xd8d2c8} count={30} rate={6} life={4} spread={0.02} rise={0.16} size={0.05} grow={3} opacity={0.18} wind={[0.02, 0, 0.01]} />
  </>);
}

// window sunbeam (soft additive shaft)
function Beam({ from, to, r0 = 0.4, r1 = 0.9, opacity = 0.08, color = 0xffd9a0 }) {
  const m = useMemo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r1, r0, len, 24, 1, true); g.translate(0, -len / 2, 0);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    mesh.position.copy(a); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), b.clone().sub(a).normalize());
    return mesh;
  }, []);
  return <primitive object={m} />;
}

// ================================================================ S1 0.00 - 6.24  pooja room
export function S1({ shot }) {
  const T0 = shot.start;
  const woman = useActor('woman', 'woman', a => a.play('idle', -2).play('lamp', C.chalaIntlo - 0.55 - T0, { fade: 0.5 }), { seed: 1.3 });
  return (<>
    <Env kind="room" intensity={0.22} bg={0x1c140e} />
    <hemisphereLight args={[0xffe7c4, 0x5a2a18, 0.35]} />
    <Sun pos={[-5, 3.2, 0.6]} target={[0.3, 0.6, -0.6]} intensity={3.0} color={0xffd6a0} size={3} />
    <pointLight position={[0.6, 2.3, 0.8]} intensity={1.0} distance={6} color={0xffe2b8} />
    <Beam from={[-1.9, 1.9, 0.3]} to={[0.2, 0.2, -0.5]} r0={0.35} r1={0.8} opacity={0.06} />
    <PoojaSet t0={T0} />
    <ActorNode actor={woman} pos={[0.05, 0, -0.62]} rotY={Math.PI} />
    <Fall from={[0.33, 1.95, -1.3]} count={40} t0={C.pooja - T0} t1={C.pooja - T0 + 2.0} spread={0.5} geo="petal" size={0.012} floor={0.885} seed={5} />
    <Motes count={160} box={[2.4, 1.6, 2]} center={[-0.3, 1.2, -0.3]} size={0.0035} opacity={0.5} drift={[0.03, 0.02, 0]} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[0, [1.25, 1.62, 1.35]], [C.british, [0.95, 1.5, 0.45]], [C.photo, [0.55, 1.47, -0.42]], [C.pooja + 1.0, [0.45, 1.45, -0.58]], [C.devudi - 0.2, [0.62, 1.5, -0.12]], [6.24, [0.56, 1.5, -0.2]]]);
      const look = track(a, [[0, [0.05, 1.05, -1.2]], [C.british, [0.25, 1.3, -1.4]], [C.photo, [0.33, 1.42, -1.47]], [C.devudi - 0.2, [-0.02, 1.38, -1.47]], [6.24, [-0.02, 1.38, -1.47]]]);
      const fov = track(a, [[0, 42], [C.photo, 30], [C.devudi - 0.2, 40], [6.24, 39]]);
      return { pos, look, fov };
    }} />
  </>);
}

// ================================================================ S2 6.24 - 10.21  "why such respect for a Britisher?"
export function S2({ shot }) {
  const T0 = shot.start;
  const woman = useActor('woman', 'woman', a => a.play('namaste', -6), { seed: 2.1 });
  return (<>
    <Env kind="room" intensity={0.22} bg={0x1c140e} />
    <hemisphereLight args={[0xffe7c4, 0x5a2a18, 0.35]} />
    <Sun pos={[-5, 3.2, 0.6]} target={[0.3, 0.6, -0.6]} intensity={3.0} color={0xffd6a0} size={3} />
    <pointLight position={[0.6, 2.3, 0.8]} intensity={1.0} distance={6} color={0xffe2b8} />
    <PoojaSet t0={T0} garlandDrop={C.gauravam - T0} />
    <ActorNode actor={woman} pos={[-0.28, 0, -0.6]} rotY={Math.PI * 0.92} />
    <Title3D text="?" t0={C.enduku - T0} t1={C.britisher - 0.2 - T0} pos={[0.02, 1.48, -1.05]} size={0.28} depth={0.07} color={0xf2c14e} metal={0.8} rough={0.25} />
    <Title3D text="?" t0={C.enti - T0} pos={[0.62, 1.66, -1.2]} size={0.12} depth={0.04} color={0xf2c14e} metal={0.8} rough={0.25} />
    <Fall from={[0.33, 1.85, -1.38]} count={50} t0={C.gauravam - T0 + 0.2} t1={C.gauravam - T0 + 1.6} spread={0.45} geo="petal" size={0.012} floor={0.885} seed={8} />
    <Motes count={120} box={[2, 1.4, 1.6]} center={[0, 1.3, -0.6]} size={0.0035} opacity={0.5} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[6.24, [0.62, 1.5, -0.62]], [C.enduku + 0.2, [0.5, 1.47, -0.72]], [C.britisher, [0.36, 1.44, -0.72]], [C.gauravam + 0.4, [0.36, 1.48, -0.8]], [C.enti, [0.1, 1.45, -0.32]], [10.21, [0.06, 1.45, -0.22]]]);
      const look = track(a, [[6.24, [0.2, 1.42, -1.47]], [C.britisher, [0.33, 1.42, -1.47]], [C.enti, [0.25, 1.45, -1.47]], [10.21, [0.25, 1.45, -1.47]]]);
      const fov = track(a, [[6.24, 36], [C.britisher, 32], [C.enti, 38], [10.21, 40]]);
      const sh = shake(a, C.gauravam + 0.3, 0.006, 0.4);
      return { pos: [pos[0] + sh[0], pos[1] + sh[1], pos[2]], look, fov, roll: a > C.enti ? 0.03 * spring((a - C.enti) / 0.6) : 0 };
    }} />
  </>);
}

// ================================================================ S3 10.21 - 18.51  1833 famine
function Pots({ spots }) {
  const items = useMemo(() => spots.map(([x, z, ry, tip], i) => {
    const pts = []; for (let k = 0; k <= 16; k++) { const u = k / 16; pts.push(new THREE.Vector2(0.06 + 0.17 * Math.sin(u * Math.PI * 0.95) + (u > 0.85 ? 0.03 : 0), u * 0.34)); }
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), std({ ...repeat(mud(0xb0603a, 0x6a3420, 60 + i), 2, 1), roughness: 0.8, side: THREE.DoubleSide }));
    m.position.set(x, tip ? 0.17 : 0, z); m.rotation.set(tip ? Math.PI / 2 : 0, ry, 0); m.castShadow = m.receiveShadow = true; return m;
  }), []);
  return <>{items.map((m, i) => <primitive key={i} object={m} />)}</>;
}
export function S3({ shot }) {
  const T0 = shot.start;
  const man = useActor('famine', 'famine', a => a.play('idle2', -3).play('collapse', C.chanipoyaru - 0.9 - T0, { fade: 0.4 }), { seed: 3 });
  const mother = useActor('woman', 'woman2', a => a.play('sitSad', -2), { seed: 5 });
  const kid = useActor('child', { ...{ skin: 0x7a4a30, hair: 0x120d0a, top: 0x9a8f7a, bottom: 0x6b6356, accent: 0xffffff, shoe: 0x222222, lips: 0x6a3a2e, extra: 0x111111, iris: 0x1e130b } }, a => a.play('sitSad', -4), { seed: 6 });
  const crowd = useMemo(() => {
    const r = rng(33); const list = [];
    for (let i = 0; i < 16; i++) list.push({ mesh: i % 3 === 0 ? 'woman_lo' : 'famine_lo', pal: i % 3 === 0 ? (i % 2 ? 'woman2' : 'woman') : 'famine', x: (r() - 0.5) * 16, z: -3 - r() * 12, ry: (r() - 0.5) * 2.5, clip: r() < 0.8 ? 'sitSad' : 'idle2' });
    return list;
  }, []);
  const crowdActors = crowd.map((c, i) => useActor(c.mesh, c.pal, a => a.play(c.clip, -i * 0.7), { seed: i, noEyes: true }));
  const ground = crackedEarth(0xb98250, 0x5a3620, 7);
  return (<>
    <Env kind="sky" sky={{ elevation: 22, azimuth: 120, turbidity: 12, rayleigh: 3 }} intensity={0.6} bg={0xd59a62} />
    <fog attach="fog" args={[0xd8a36c, 12, 70]} />
    <hemisphereLight args={[0xffd8a8, 0x7a4a28, 0.5]} />
    <Sun pos={[10, 7, 6]} target={[0, 0, -2]} intensity={5.5} color={0xffc98a} size={12} />
    <Ground tex={ground} size={160} rep={70} displace={0.25} />
    <Hut pos={[-4.5, 0, -6]} seed={2} rotY={0.4} /><Hut pos={[3.8, 0, -8.5]} seed={3} r={1.8} rotY={-0.6} /><Hut pos={[-1, 0, -13]} seed={4} r={2} />
    <DeadTrees spots={[[-6, 0, -2, 3.4], [6.5, 0, -3.5, 4], [9, 0, -12, 4.2], [-9, 0, -10, 3.8], [1.5, 0, -18, 4.5]]} seed={2} />
    <Pots spots={[[-0.9, 1.4, 0.3, true], [-1.4, 1.0, 1.2, false], [1.8, 0.6, 2.2, true], [-2.4, -1.2, 0.8, true]]} />
    <ActorNode actor={man} pos={[0.7, 0, 0.1]} rotY={-0.3} />
    <ActorNode actor={mother} pos={[-1.5, 0, -0.9]} rotY={0.5} />
    <ActorNode actor={kid} pos={[-0.95, 0, -1.1]} rotY={0.2} />
    {crowd.map((c, i) => <ActorNode key={i} actor={crowdActors[i]} pos={[c.x, 0, c.z]} rotY={c.ry} />)}
    <Title3D text="1833" t0={C.y1833 - T0} t1={C.dokkala - 0.35 - T0} pos={[0, 0.42, 1.6]} size={0.42} depth={0.14} color={0xf1e2c4} from={[0, 2.5, 0]} drop />
    <Puffs pos={[0, 0.05, 1.6]} color={0xd9b38a} count={30} bursts={[C.y1833 + 0.15 - T0]} life={1.8} spread={0.9} rise={0.35} size={0.5} grow={2.2} opacity={0.45} seed={4} />
    <Title3D text="DOKKALA KARUVU" t0={C.dokkala - T0} t1={C.lakshala + 0.8 - T0} pos={[0.6, 2.0, 1.8]} size={0.26} depth={0.09} color={0xb4442c} rough={0.7} />
    <Puffs pos={[-3, 0.4, 1]} color={0xd9a870} count={40} bursts={[C.karuvu - T0]} life={3} spread={2} rise={0.25} size={1.2} grow={2} opacity={0.3} wind={[2.2, 0.1, -0.4]} seed={9} />
    <Motes count={300} box={[16, 4, 14]} center={[0, 1.5, -3]} size={0.008} color={0xf3d6a8} drift={[0.6, 0.05, 0]} opacity={0.55} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[10.21, [0.0, 0.55, 4.6]], [C.andhra, [2.6, 1.4, 5.6]], [C.karuvu, [3.8, 1.9, 5.2]], [C.dokkala, [0.8, 1.7, 5.0]], [C.lakshala, [0.0, 4.6, 11.5]], [C.chanipoyaru - 0.4, [2.2, 1.35, 3.6]], [18.51, [1.7, 1.15, 2.9]]]);
      const look = track(a, [[10.21, [0, 0.55, 1.4]], [C.andhra, [0, 0.9, 0]], [C.dokkala, [0.6, 1.7, 1.6]], [C.lakshala, [0, 0.4, -5]], [C.chanipoyaru - 0.4, [0.6, 0.75, 0]], [18.51, [0.6, 0.6, 0]]]);
      const fov = track(a, [[10.21, 40], [C.lakshala, 44], [C.chanipoyaru, 36], [18.51, 34]]);
      const sh = shake(a, C.y1833 + 0.1, 0.05, 0.5);
      return { pos: [pos[0] + sh[0], pos[1] + sh[1], pos[2] + sh[2]], look, fov };
    }} />
  </>);
}

// ================================================================ S4 18.51 - 23.96  Godavari runs full, water runs to the sea
function Birds({ t0, from = [-60, 30, -40], vel = [14, 1, -4], n = 9 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group(); const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.6, 0, 0, 0, 0, 0.25, 0, 0.05, -0.1, 0, 0, 0.25, 0.6, 0, 0, 0, 0.05, -0.1], 3)); geo.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ color: 0x2a2420, side: THREE.DoubleSide });
    for (let i = 0; i < n; i++) { const b = new THREE.Mesh(geo, m); b.userData.o = [Math.abs(i - n / 2) * 1.6, 0, Math.abs(i - n / 2) * 1.2 * (i % 2 ? 1 : -1)]; grp.add(b); }
    return grp;
  }, []);
  useLocal((t) => {
    const u = t - t0; g.visible = u > 0;
    g.children.forEach((b, i) => { b.position.set(from[0] + vel[0] * u - b.userData.o[0], from[1] + vel[1] * u + Math.sin(u * 2 + i) * 0.3, from[2] + vel[2] * u + b.userData.o[2]); b.rotation.y = Math.atan2(vel[0], vel[2]); b.scale.set(1.4, 1 + 0.6 * Math.sin(u * 9 + i), 1.4); });
  });
  return <primitive object={g} />;
}
export function S4({ shot }) {
  const T0 = shot.start;
  const palmSpots = useMemo(() => { const r = rng(12); const s = []; for (let i = 0; i < 70; i++) { const side = i % 2 ? 1 : -1; s.push([side * (62 + r() * 30), 0, 60 - i * 9 - r() * 4, 6 + r() * 4]); } return s; }, []);
  return (<>
    <Env kind="sky" sky={{ elevation: 34, azimuth: 25, turbidity: 3, rayleigh: 1.2 }} intensity={0.8} bg="env" />
    <fog attach="fog" args={[0x93aab4, 160, 900]} />
    <hemisphereLight args={[0xdff0ff, 0x6a5a40, 0.5]} />
    <Sun pos={[40, 60, 80]} target={[0, 0, -150]} intensity={3.6} color={0xfff0d8} size={160} />
    <Ground tex={sand(0xd2b886, 0xa88f60, 11)} size={1400} rep={180} y={-0.25} />
    <mesh position={[0, -0.05, -150]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[600, 700]} /><meshStandardMaterial color={0x6f8a3a} roughness={1} /></mesh>
    <Water w={110} l={720} pos={[0, 0.05, -250]} color={0x355e5c} flow={[0, -1]} speed={2.2} scale={60} />
    <Water w={1400} l={600} pos={[0, 0.08, -860]} color={0x1f4a5e} flow={[0, 1]} speed={0.8} scale={120} />
    <Palms spots={palmSpots} seed={30} />
    <Birds t0={19.4 - T0} from={[-70, 26, -30]} vel={[15, 0.5, -6]} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[18.51, [-70, 16, 60]], [20.43, [-56, 13, -30]], [C.kani4, [-40, 14, -90]], [C.samudram, [-20, 24, -250]], [23.96, [-16, 27, -290]]]);
      const look = track(a, [[18.51, [10, 0, -40]], [20.43, [0, 0, -160]], [C.kani4, [0, 0, -300]], [C.samudram, [0, 0, -600]], [23.96, [0, 0, -640]]]);
      return { pos, look, fov: track(a, [[18.51, 48], [C.samudram, 56], [23.96, 58]]), far: 1500, near: 0.5 };
    }} />
  </>);
}

// ================================================================ S5 23.96 - 26.01  not a drop reached the fields
function Drop({ t0, t1, from, to }) {
  const g = useMemo(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.0, transmission: 0.9, thickness: 0.05, ior: 1.33, clearcoat: 1 }));
    m.scale.set(1, 1.5, 1);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.05, 32), new THREE.MeshBasicMaterial({ color: 0xcfe9ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    return { m, ring };
  }, []);
  useLocal((t) => {
    const u = clamp((t - t0) / (t1 - t0));
    g.m.visible = t >= t0 && t < t1 + 0.12;
    const e = u * u;
    g.m.position.set(mix(from[0], to[0], e), mix(from[1], to[1], e), mix(from[2], to[2], e));
    if (t > t1) { const s = Math.max(0.01, 1 - (t - t1) / 0.12); g.m.scale.set(1 + (1 - s) * 2, s * 0.5, 1 + (1 - s) * 2); }
    const ru = (t - t1) / 0.9; g.ring.visible = ru > 0 && ru < 1; g.ring.position.set(to[0], to[1] + 0.005, to[2]); g.ring.scale.setScalar(1 + ru * 6); g.ring.material.opacity = 0.7 * (1 - ru);
  });
  return (<><primitive object={g.m} /><primitive object={g.ring} /></>);
}
export function S5({ shot }) {
  const T0 = shot.start;
  const farmer = useActor('farmer', 'farmer', a => a.play('lookSky', -2).play('idle2', 25.35 - T0, { fade: 0.6 }), { seed: 7 });
  return (<>
    <Env kind="sky" sky={{ elevation: 40, azimuth: 120, turbidity: 10, rayleigh: 2.5 }} intensity={0.6} bg={0xe2b27e} />
    <fog attach="fog" args={[0xe0b282, 10, 60]} />
    <hemisphereLight args={[0xffe2b8, 0x7a4a28, 0.5]} />
    <Sun pos={[6, 10, 5]} target={[0, 0, 0]} intensity={5} color={0xffd8a0} size={6} />
    <Ground tex={crackedEarth(0xc08a56, 0x5e3a22, 9)} size={120} rep={60} displace={0.15} />
    {/* empty irrigation channel */}
    <mesh position={[-1.6, -0.02, -2]} rotation={[-Math.PI / 2, 0, 0.25]} receiveShadow><planeGeometry args={[0.9, 30]} /><meshStandardMaterial {...repeat(crackedEarth(0x8a5e38, 0x3e2616, 5), 1, 20)} roughness={1} /></mesh>
    <DeadTrees spots={[[-4, 0, -5, 3.2], [5, 0, -9, 4], [-8, 0, -14, 3.6]]} seed={7} />
    <ActorNode actor={farmer} pos={[0.4, 0, -0.4]} rotY={0.35} />
    <Drop t0={C.chukka - T0 - 0.2} t1={C.chukka - T0 + 0.35} from={[0.05, 2.6, 0.55]} to={[0.05, 0.0, 0.55]} />
    <Puffs pos={[0.05, 0.02, 0.55]} color={0xe6d6c0} count={12} bursts={[C.chukka - T0 + 0.45]} life={1.2} spread={0.05} rise={0.3} size={0.12} grow={2} opacity={0.4} />
    <Motes count={140} box={[8, 3, 8]} center={[0, 1.4, -1]} size={0.006} color={0xf3d6a8} drift={[0.4, 0.05, 0]} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[23.96, [2.0, 0.8, 3.0]], [C.chukka - 0.25, [1.45, 0.6, 2.3]], [C.chukka + 0.4, [1.2, 0.38, 1.9]], [26.01, [1.3, 0.45, 2.1]]]);
      const look = track(a, [[23.96, [0.2, 1.2, -0.3]], [C.chukka - 0.25, [0.4, 0.9, -0.1]], [C.chukka + 0.4, [0.3, 0.5, 0.15]], [26.01, [0.35, 0.65, 0.0]]]);
      return { pos, look, fov: track(a, [[23.96, 40], [C.chukka + 0.4, 44], [26.01, 44]]) };
    }} />
  </>);
}

// ================================================================ S6 26.01 - 31.83  Sir Arthur Cotton rides the river, surveying
function SurveyPole({ pos, t0 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.33, 10), std({ color: i % 2 ? 0xf2f0ea : 0xc22a20, roughness: 0.6 })); m.position.y = 0.165 + i * 0.33; m.castShadow = true; grp.add(m); }
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), std({ color: 0xc22a20, side: THREE.DoubleSide })); flag.position.set(0.2, 1.85, 0); grp.add(flag);
    grp.userData.flag = flag; return grp;
  }, []);
  useLocal((t) => { const k = popIn(t, t0, 0.8); g.scale.set(1, Math.max(0.001, k), 1); g.position.fromArray(pos); g.visible = t > t0; g.userData.flag.rotation.y = 0.3 * Math.sin(t * 4 + pos[0]); });
  return <primitive object={g} />;
}
export function S6({ shot }) {
  const T0 = shot.start;
  const horse = useActor('horse', 'horse', a => a.play('walk', -1), { seed: 1 });
  const cotton = useActor('cotton', 'cotton', a => { withTopi(a); a.play('ride', -1).play('rideSurvey', C.survey - 0.35 - T0, { fade: 0.4 }); }, { seed: 4 });
  useMemo(() => { horse.bone('body').add(cotton.root); }, []);
  const hx = (t) => -6.5 + 1.25 * t;
  return (<>
    <Env kind="sky" sky={{ elevation: 28, azimuth: 200, turbidity: 6, rayleigh: 1.6 }} intensity={0.85} bg="env" />
    <fog attach="fog" args={[0xa4b8c0, 40, 260]} />
    <hemisphereLight args={[0xe4f2ff, 0x5e5030, 0.55]} />
    <Sun pos={[-12, 16, 10]} target={[0, 0, 0]} intensity={4.2} color={0xfff0d6} size={14} />
    <Ground tex={sand(0xcdb487, 0x9e8657, 21)} size={400} rep={70} displace={0.2} />
    <mesh position={[0, 0.01, 18]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 30]} /><meshStandardMaterial color={0x6d8a3c} roughness={1} /></mesh>
    <Water w={400} l={120} pos={[0, 0.04, -66]} color={0x3f6a66} flow={[1, 0]} speed={1.6} scale={40} />
    <Palms spots={[[-14, 0, 12, 8], [-6, 0, 16, 7], [4, 0, 13, 9], [12, 0, 17, 7.5], [20, 0, 12, 8], [-22, 0, 15, 8], [30, 0, 15, 8]]} seed={12} />
    <ActorNode actor={horse} pos={[0, 0, 0]} update={(t, a) => { a.root.position.set(hx(t), 0, 0); a.root.rotation.y = Math.PI / 2; return null; }} />
    <ActorNode actor={cotton} attached update={(t, a) => { a.root.position.set(0, -0.6, 0.03); return { yaw: t > C.survey - T0 ? 0 : 0.25 * Math.sin(t * 0.7), pitch: 0 }; }} />
    <Title3D text="SIR ARTHUR" t0={C.sirArthur - T0} t1={C.gurram + 1.0 - T0} pos={[-3.4, 3.55, -1.0]} size={0.24} depth={0.07} color={0xf4e9d2} metal={0.2} />
    <Title3D text="COTTON" t0={C.cotton - T0} t1={C.gurram + 1.0 - T0} pos={[-3.4, 3.05, -1.0]} size={0.42} depth={0.1} color={0xf2c14e} metal={0.6} rough={0.3} />
    <SurveyPole pos={[3.5, 0, -5]} t0={C.survey + 0.3 - T0} />
    <SurveyPole pos={[7.5, 0, -6]} t0={C.survey + 0.65 - T0} />
    <SurveyPole pos={[11.5, 0, -7]} t0={C.survey + 1.0 - T0} />
    <Cam fn={t => {
      const a = t + T0, x = hx(t);
      const pos = track(a, [[26.01, [x + 6.5, 0.9, 4.5]], [C.cotton, [x + 3.2, 1.6, 6.8]], [C.gurram, [x + 0.6, 1.9, 6.2]], [C.survey, [x - 1.9, 2.75, 1.5]], [31.83, [x - 2.1, 2.8, 1.4]]]);
      const look = track(a, [[26.01, [x, 1.6, 0]], [C.cotton, [x, 2.0, 0]], [C.gurram, [x, 1.6, 0]], [C.survey, [x + 1.8, 1.9, -2.6]], [31.83, [x + 2.4, 1.8, -3.2]]]);
      return { pos, look, fov: track(a, [[26.01, 40], [C.gurram, 38], [C.survey, 42]]) };
    }} />
  </>);
}

// ================================================================ S7 31.83 - 37.11  the riverbed is all sand
export function S7({ shot }) {
  const T0 = shot.start;
  const cotton = useActor('cotton', 'cotton', a => { withTopi(a); a.play('idle', -2).play('scoop', 31.95 - T0, { fade: 0.4 }).play('think', C.isuka2 + 0.6 - T0, { fade: 0.7 }); }, { seed: 8 });
  const block = useMemo(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.6), std({ ...repeat(stoneBlocks(0x9b9285, 0x6c655b, 0xc9bfae, 5, 2, 2), 1, 1), roughness: 0.9 })); m.castShadow = m.receiveShadow = true; return m; }, []);
  useLocal((t) => {
    const a = t + T0, land = C.isuka2 + 0.45;
    const fall = clamp((a - C.isuka2) / 0.45);
    const sink = clamp((a - land) / 1.1);
    block.visible = a > C.isuka2;
    block.position.set(-1.35, 0.28 + (1 - fall * fall) * 2.6 - softBack(sink) * 0.24, -0.8);
    block.rotation.set(0, 0.3, -0.16 * softBack(sink));
  });
  let hand = useMemo(() => new THREE.Vector3(), []);
  return (<>
    <Env kind="sky" sky={{ elevation: 34, azimuth: 35, turbidity: 5, rayleigh: 1.5 }} intensity={0.85} bg="env" />
    <fog attach="fog" args={[0xb8b4a6, 30, 220]} />
    <hemisphereLight args={[0xeaf2ff, 0x8a7046, 0.55]} />
    <Sun pos={[8, 12, 7]} target={[0, 0, 0]} intensity={4.6} color={0xfff0d6} size={6} />
    <Ground tex={sand(0xdcc497, 0xb09466, 31)} size={300} rep={80} displace={0.3} />
    <Water w={300} l={14} pos={[0, 0.06, -16]} color={0x5d7f74} flow={[1, 0]} speed={1.4} scale={30} />
    <Palms spots={[[-12, 0, -28, 8], [-3, 0, -32, 7], [6, 0, -27, 9], [15, 0, -31, 7.5]]} seed={44} />
    <ActorNode actor={cotton} pos={[0.1, 0, 0.2]} rotY={-0.25} update={(t, a) => { a.bone('handR').getWorldPosition(hand); return null; }} />
    <Fall count={90} t0={33.35 - T0} t1={35.0 - T0} spread={0.02} jitter={0.01} size={0.0035} color={0xd8bf8e} floor={0.0} fromFn={() => [hand.x - 0.02, hand.y - 0.03, hand.z + 0.02]} seed={9} />
    <Title3D text="ISUKA" t0={C.isuka - T0} t1={C.isuka2 + 0.5 - T0} pos={[1.3, 0.55, -1.4]} rot={[0, -0.3, 0]} size={0.42} depth={0.14} color={0xdcc497} rough={0.95} from={[0, -0.8, 0]} />
    <primitive object={block} />
    <Puffs pos={[-1.35, 0.05, -0.8]} color={0xdcc497} count={24} bursts={[C.isuka2 + 0.45 - T0]} life={1.6} spread={0.7} rise={0.3} size={0.45} grow={2} opacity={0.5} />
    <Title3D text="?" t0={C.kadataru - T0} pos={[-1.3, 1.25, -0.8]} size={0.5} depth={0.12} color={0xf2c14e} metal={0.7} rough={0.3} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[31.83, [2.1, 1.25, 2.7]], [33.0, [1.0, 0.9, 1.7]], [C.isuka - 0.1, [0.55, 0.72, 1.35]], [C.isuka2, [1.6, 1.3, 3.0]], [C.anicutQ, [0.4, 1.5, 3.2]], [37.11, [0.2, 1.55, 3.3]]]);
      const look = track(a, [[31.83, [0, 0.6, 0]], [33.0, [-0.1, 0.45, 0.5]], [C.isuka - 0.1, [-0.05, 0.6, 0.6]], [C.isuka2, [0.2, 0.6, -0.6]], [C.anicutQ, [-0.8, 0.6, -0.6]], [37.11, [-0.7, 0.7, -0.6]]]);
      const sh = shake(a, C.isuka2 + 0.45, 0.03, 0.4);
      return { pos: [pos[0] + sh[0], pos[1] + sh[1], pos[2]], look, fov: track(a, [[31.83, 38], [C.isuka - 0.1, 32], [C.isuka2, 40], [37.11, 40]]) };
    }} />
  </>);
}

// ================================================================ S8 37.11 - 45.32  Kallanai, 2000-year-old weir on sand
function Slab({ pos, rot = 0, t0 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.22), std({ ...repeat(stoneBlocks(0x8e8576, 0x5e574c, 0x8e8576, 51, 1, 1), 1, 1), roughness: 0.95 })); s.position.y = 0.5; s.castShadow = s.receiveShadow = true; grp.add(s);
    grp.position.fromArray(pos); grp.rotation.y = rot; return grp;
  }, []);
  useLocal((t) => { const k = popIn(t, t0, 0.8); g.position.y = pos[1] - (1 - k) * 1.1; g.visible = t > t0 - 0.05; });
  return <primitive object={g} />;
}
export function S8({ shot }) {
  const T0 = shot.start;
  const cotton = useActor('cotton', 'cotton', a => { withTopi(a); a.play('walk', -3, { speed: 0.75 }).play('handsBack', C.nilabadi - 1.2 - T0, { fade: 0.8 }).play('present', C.nilabadiHit - 0.4 - T0, { fade: 0.5 }); }, { seed: 10 });
  const cx = (t) => { const a = Math.min(t + T0, C.nilabadi - 1.0); return -16.6 + 0.72 * (a - 37.11) * 0.75; };
  return (<>
    <Env kind="sky" sky={{ elevation: 32, azimuth: 330, turbidity: 4, rayleigh: 1.4 }} intensity={0.8} bg="env" />
    <fog attach="fog" args={[0xa9bfbf, 45, 260]} />
    <hemisphereLight args={[0xe4f2ff, 0x4e6030, 0.5]} />
    <Sun pos={[-10, 16, 18]} target={[0, 0, 0]} intensity={4.4} color={0xfff0d6} size={18} />
    <Ground tex={sand(0xbfae82, 0x8f7c52, 61)} size={400} rep={70} y={-0.3} />
    <mesh position={[-30, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 400]} /><meshStandardMaterial color={0x5e8236} roughness={1} /></mesh>
    <mesh position={[30, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 400]} /><meshStandardMaterial color={0x5e8236} roughness={1} /></mesh>
    <Water w={20} l={200} pos={[0, 1.15, -101]} color={0x34605a} flow={[0, 1]} speed={1.2} scale={20} />
    <Water w={20} l={200} pos={[0, 0.12, 103]} color={0x2e544e} flow={[0, 1]} speed={2.4} scale={20} />
    <Weir length={20} height={1.15} width={2.4} pos={[0, 0, 0]} rotY={0} ancient flow={1} />
    <Puffs pos={[0, 0.25, 4.2]} color={0xffffff} count={60} rate={20} life={1.4} spread={8} rise={0.5} size={0.6} grow={1.5} opacity={0.22} wind={[0, 0.1, 0.6]} />
    <Palms spots={[[-14, 0, -6, 8], [-17, 0, 6, 9], [-12, 0, 14, 7], [14, 0, -4, 8], [17, 0, 8, 9], [13, 0, 16, 7.5], [-20, 0, -18, 8], [20, 0, -16, 8]]} seed={70} />
    <Slab pos={[-11.6, 0.1, 5.4]} rot={0.5} t0={C.karikala - T0} />
    <Title3D text="KARIKALA CHOLA" t0={C.karikala + 0.15 - T0} t1={C.kallanai - 0.3 - T0} pos={[-11.45, 0.82, 5.66]} rot={[0, 0.5, 0]} size={0.12} depth={0.03} color={0x3a342c} rough={0.9} from={[0, -0.4, 0]} />
    <Title3D text="TAMIL NADU" t0={C.tamil - T0} t1={C.karikala - T0} pos={[0, 5.0, 0]} size={0.8} depth={0.2} color={0xf4e9d2} />
    <Title3D text="2,000 YEARS" t0={C.y2000 - T0} t1={C.nilabadi - T0} pos={[-10.6, 2.2, 4.4]} rot={[0, 0.45, 0]} size={0.22} depth={0.07} color={0xf2c14e} metal={0.6} rough={0.3} />
    <Title3D text="KALLANAI" t0={C.kallanai - T0} t1={C.nilabadi + 0.4 - T0} pos={[0, 4.0, -1.0]} size={0.85} depth={0.25} color={0xe9dcc0} rough={0.6} />
    <ActorNode actor={cotton} update={(t, a) => { a.root.position.set(cx(t), 0.1, 3.2); a.root.rotation.y = (t + T0) < C.nilabadi - 1.0 ? Math.PI / 2 : Math.PI / 2 + 0.25; return null; }} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[37.11, [8, 9, 24]], [C.tamil + 0.9, [6, 7.5, 21]], [C.karikala, [-8.6, 1.5, 9.4]], [C.y2000, [-8.0, 1.8, 9.6]], [C.kallanai, [7.0, 7.5, 17]], [C.nilabadi, [-12.0, 0.8, 7.6]], [C.nilabadiHit, [-12.6, 0.5, 6.0]], [45.32, [-12.7, 0.5, 5.9]]]);
      const look = track(a, [[37.11, [0, 1.5, 0]], [C.tamil + 0.9, [0, 2.5, 0]], [C.karikala, [-11.4, 0.9, 5.5]], [C.y2000, [-10.8, 1.6, 4.6]], [C.kallanai, [0, 1.6, -1]], [C.nilabadi, [-14.1, 1.3, 3.2]], [C.nilabadiHit, [-14.1, 1.5, 3.2]], [45.32, [-14.1, 1.5, 3.2]]]);
      return { pos, look, fov: track(a, [[37.11, 46], [C.karikala, 36], [C.kallanai, 50], [C.nilabadi, 42], [45.32, 44]]) };
    }} />
  </>);
}
