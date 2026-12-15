// Shots 9-16: construction 1847, officers object, 1852 anicut + canals, dry land turns green, rice bowl,
// Cotton museum, "Cotton Dora" statue, the family meal.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { C } from '../cues.js';
import { Spot, Env, Sun, Cam, ActorNode, useActor, Title3D, Diya, PictureFrame, usePortrait, sepiaMaterial, garlandGeometry, marigoldMat, Motes, useLocal, shake } from '../props.jsx';
import { Room, Ground, Water, Weir, Hut, Palms, Puffs, Fall, Paddy } from '../sets.jsx';
import { plaster, wood, tiles, crackedEarth, sand, repeat, mud, stoneBlocks, canvasTex, fbm } from '../textures.js';
import { track, popIn, spring, clamp, smooth, ramp, mix, softBack, rng } from '../lib.js';
import { withTopi } from './shots_a.jsx';

const std = (o) => new THREE.MeshStandardMaterial(o);
const stoneMat = () => std({ ...repeat(stoneBlocks(0xa79d8c, 0x6e665a, 0xbdb3a0, 5, 2, 2), 1, 1), roughness: 0.92 });

// ================================================================ S9 45.32 - 53.05  1847, Dowleswaram, thousands of workers
function Scaffold({ pos, h = 3.2, w = 2.4 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group(); const m = std({ color: 0xa88a52, roughness: 0.8 });
    const pole = (x, z, len, rx = 0, rz = 0, y = len / 2) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, len, 8), m); p.position.set(x, y, z); p.rotation.set(rx, 0, rz); p.castShadow = true; grp.add(p); };
    for (const x of [-w / 2, w / 2]) for (const z of [-0.6, 0.6]) pole(x, z, h);
    for (const y of [1.1, 2.2, 3.1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, w, 8), m); b.rotation.z = Math.PI / 2; b.position.set(0, y, 0.6); grp.add(b); const b2 = b.clone(); b2.position.z = -0.6; grp.add(b2); }
    const plank = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 1.3), std({ ...repeat(wood(0x8a6a3a, 0x5a4020, 40, 4), 2, 1), roughness: 0.8 })); plank.position.y = 2.22; plank.castShadow = plank.receiveShadow = true; grp.add(plank);
    grp.position.fromArray(pos); return grp;
  }, []);
  return <primitive object={g} />;
}
function Crane({ pos, t0 }) {   // wooden shear-legs with a stone lowered on a rope
  const g = useMemo(() => {
    const grp = new THREE.Group(); const m = std({ color: 0x6e5230, roughness: 0.8 });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.2, 8), m); p.position.set(s * 0.9, 2.4, 0); p.rotation.z = -s * 0.36; p.castShadow = true; grp.add(p); }
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), std({ color: 0xc9b48a })); grp.add(rope);
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), stoneMat()); stone.castShadow = true; grp.add(stone);
    grp.userData = { rope, stone }; grp.position.fromArray(pos); return grp;
  }, []);
  useLocal((t) => {
    const k = clamp((t - (t0 - 1.6)) / 1.6), y = 4.6 - smooth(k) * 3.6 + (t > t0 ? -0.02 * Math.exp(-(t - t0) * 6) * Math.sin((t - t0) * 30) : 0);
    g.userData.stone.position.set(0, y, 0);
    const top = 4.85, len = top - y - 0.25; g.userData.rope.scale.y = len; g.userData.rope.position.set(0, y + 0.25 + len / 2, 0);
  });
  return <primitive object={g} />;
}
function StonePile({ pos, n = 12, seed = 1 }) {
  const m = useMemo(() => {
    const r = rng(seed); const geos = [];
    for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(0.6 + r() * 0.3, 0.35 + r() * 0.1, 0.45 + r() * 0.2); b.rotateY(r() * 0.6); b.translate((i % 4) * 0.7 - 1, Math.floor(i / 4) * 0.38 + 0.18, (r() - 0.5) * 0.3); geos.push(b); }
    const mesh = new THREE.Mesh(mergeGeos(geos), stoneMat()); mesh.castShadow = mesh.receiveShadow = true; mesh.position.fromArray(pos); return mesh;
  }, []);
  return <primitive object={m} />;
}
import { mergeGeometries as mergeGeos } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
function Kiln({ pos }) {
  return (<group position={pos}>
    <mesh position={[0, 0.8, 0]} castShadow receiveShadow><cylinderGeometry args={[0.9, 1.2, 1.6, 24]} /><meshStandardMaterial {...repeat(mud(0x9a7a5a, 0x5e4630, 70), 3, 1)} roughness={1} /></mesh>
    <mesh position={[0, 1.61, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.85, 24]} /><meshBasicMaterial color={0xff7a2a} toneMapped={false} /></mesh>
    <mesh position={[1.7, 0.25, 0.4]} castShadow><sphereGeometry args={[0.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={0xf2efe6} roughness={1} /></mesh>
  </group>);
}
export function S9({ shot }) {
  const T0 = shot.start;
  const cotton = useActor('cotton', 'cotton', a => { withTopi(a); a.play('handsBack', -2).play('present', C.start - 0.3 - T0, { fade: 0.5 }).play('handsBack', C.raallu + 0.3 - T0, { fade: 0.8 }); }, { seed: 12 });
  const carriers = useMemo(() => Array.from({ length: 7 }, (_, i) => ({ mesh: i < 3 ? 'worker' : 'worker_lo', pal: i % 2 ? 'worker2' : 'worker', lane: i % 2, off: i * 3.1 })), []);
  const carrierActors = carriers.map((c, i) => useActor(c.mesh, c.pal, a => { a.play('idle', -5).play('carryHead', C.start - T0 + (i % 3) * 0.15, { offset: i * 0.37 }); a.attach('head', new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.3), stoneMat()), [0, 0.2 * a.scale, 0]); }, { seed: i * 1.9, noEyes: i >= 3 }));
  const hammerers = [useActor('worker', 'worker2', a => a.play('hammer', -1)), useActor('worker_lo', 'worker', a => a.play('hammer', -1.4)), useActor('worker_lo', 'worker2', a => a.play('hammer', -0.7))];
  const crowd = useMemo(() => { const r = rng(91); return Array.from({ length: 10 }, (_, i) => ({ x: -16 + r() * 32, z: -1.6 + r() * 1.2, ry: r() * 6, clip: ['hammer', 'idle2', 'plant'][i % 3] })); }, []);
  const crowdActors = crowd.map((c, i) => useActor(i % 3 === 1 ? 'farmer_lo' : 'worker_lo', i % 2 ? 'worker' : 'worker2', a => a.play(c.clip, -i * 0.5), { seed: i, noEyes: true }));
  const pathX = (t, c) => { const a = t + T0; const s = Math.max(0, a - C.start) * 0.7 * 0.95; return ((c.off + s) % 22) - 11; };
  return (<>
    <Env kind="sky" sky={{ elevation: 30, azimuth: 40, turbidity: 5, rayleigh: 1.5 }} intensity={0.8} bg="env" />
    <fog attach="fog" args={[0xb6bcb6, 45, 260]} />
    <hemisphereLight args={[0xe6f0ff, 0x6a5a3a, 0.55]} />
    <Sun pos={[12, 15, 10]} target={[0, 0, 0]} intensity={4.4} color={0xfff0d6} size={18} />
    <Ground tex={sand(0xc9b089, 0x9a8258, 81)} size={400} rep={70} displace={0.2} />
    <Water w={400} l={120} pos={[0, 0.05, -64]} color={0x3f6a66} flow={[1, 0]} speed={1.2} scale={40} />
    <Water w={400} l={60} pos={[0, 0.03, 36]} color={0x46726a} flow={[1, 0]} speed={1.6} scale={30} />
    {/* the weir under construction: three finished courses along the line */}
    <Weir length={34} height={1.0} width={2.2} pos={[0, 0, -2.6]} flow={0} />
    <StonePile pos={[-4.5, 0, 1.6]} seed={2} /><StonePile pos={[6, 0, 2.2]} seed={3} n={9} />
    <Scaffold pos={[2.5, 0, -2.6]} /><Scaffold pos={[-9, 0, -2.6]} />
    <Crane pos={[-2.6, 0, -0.6]} t0={C.raallu - T0} />
    <Kiln pos={[7.5, 0, 3.5]} />
    <Puffs pos={[7.5, 1.7, 3.5]} color={0xb8b0a6} count={40} rate={8} life={5} spread={0.4} rise={0.6} size={0.9} grow={2.5} opacity={0.28} wind={[0.4, 0, -0.2]} />
    <Puffs pos={[9.2, 0.6, 3.9]} color={0xffffff} count={30} bursts={[C.sunnam - T0]} life={2.4} spread={0.8} rise={0.5} size={0.8} grow={2.5} opacity={0.6} />
    <Puffs pos={[-2.6, 0.2, -0.6]} color={0xcdb990} count={20} bursts={[C.raallu - T0]} life={1.6} spread={0.8} rise={0.25} size={0.6} grow={2} opacity={0.5} />
    <ActorNode actor={cotton} pos={[3.2, 0, 4.6]} rotY={-2.4} />
    {carriers.map((c, i) => <ActorNode key={i} actor={carrierActors[i]} update={(t, a) => { a.root.position.set(pathX(t, c), 0, 1.0 + c.lane * 1.1); a.root.rotation.y = Math.PI / 2; return null; }} />)}
    <ActorNode actor={hammerers[0]} pos={[-1.2, 0, 2.6]} rotY={2.6} />
    <ActorNode actor={hammerers[1]} pos={[-6.5, 0, 2.4]} rotY={0.4} />
    <ActorNode actor={hammerers[2]} pos={[5.2, 0, 1.0]} rotY={-1.2} />
    {crowd.map((c, i) => <ActorNode key={i} actor={crowdActors[i]} pos={[c.x, 1.0, c.z - 2.4]} rotY={c.ry} />)}
    <Title3D text="1847" t0={C.y1847 - T0} t1={C.velalla - T0} pos={[0.5, 2.0, 3.0]} size={0.6} depth={0.18} color={0xf1e2c4} from={[0, 2.5, 0]} drop />
    <Title3D text="DOWLESWARAM" t0={C.dowleswaram - T0} t1={C.velalla + 0.2 - T0} pos={[0.5, 1.25, 3.0]} size={0.26} depth={0.07} color={0xf2c14e} metal={0.6} rough={0.35} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[45.32, [8.5, 3.4, 13]], [C.y1847 - 0.2, [2.4, 1.9, 8.4]], [C.start, [4.8, 2.2, 9.5]], [C.velalla, [0, 11, 22]], [C.raallu - 0.6, [-0.4, 2.6, 6.2]], [C.sunnam, [5.0, 2.1, 9.0]], [53.05, [5.6, 2.0, 9.2]]]);
      const look = track(a, [[45.32, [0, 1, 0]], [C.y1847 - 0.2, [0.5, 1.6, 3]], [C.start, [0, 1.2, 1]], [C.velalla, [0, 0.5, -1]], [C.raallu - 0.6, [-2.6, 1.3, -0.6]], [C.sunnam, [8.2, 1.0, 3.6]], [53.05, [8.4, 1.1, 3.6]]]);
      const sh = shake(a, C.raallu, 0.04, 0.4), sh2 = shake(a, C.y1847 + 0.1, 0.04, 0.4);
      return { pos: [pos[0] + sh[0] + sh2[0], pos[1] + sh[1] + sh2[1], pos[2]], look, fov: track(a, [[45.32, 42], [C.velalla, 48], [C.raallu - 0.6, 40], [53.05, 40]]) };
    }} />
  </>);
}

// ================================================================ S10 53.05 - 57.44  "a waste of money" - Cotton does not stop
function Coins({ t0, center = [0, 0.8, 0] }) {
  const mesh = useMemo(() => {
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.004, 20), new THREE.MeshPhysicalMaterial({ color: 0xd8a83a, metalness: 1, roughness: 0.25 }), 30);
    im.castShadow = true; im.userData.p = Array.from({ length: 30 }, (_, i) => { const r = rng(i + 5); return [r(), r(), r(), r()]; }); return im;
  }, []);
  const M = useMemo(() => new THREE.Matrix4(), []), Q = useMemo(() => new THREE.Quaternion(), []), E = useMemo(() => new THREE.Euler(), []), V = useMemo(() => new THREE.Vector3(), []), S = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  useLocal((t) => {
    mesh.userData.p.forEach((p, i) => {
      const born = t0 + p[0] * 0.5, u = t - born;
      if (u < 0) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); return; }
      const land = 0.32 + p[1] * 0.1;
      const k = Math.min(1, u / land);
      const tx = center[0] + (p[2] - 0.5) * 0.5, tz = center[2] + (p[3] - 0.5) * 0.3;
      const y = u < land ? center[1] + 0.55 * (1 - k * k) : center[1] + 0.002 + 0.01 * Math.abs(Math.sin((u - land) * 25)) * Math.exp(-(u - land) * 8) + Math.floor(i / 10) * 0.004;
      E.set(u < land ? u * 20 : 0, p[1] * 6, u < land ? u * 13 : 0); Q.setFromEuler(E); V.set(tx, y, tz); M.compose(V, Q, S); mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}
export function S10({ shot }) {
  const T0 = shot.start;
  const o1 = useActor('officer', 'officer', a => a.play('crossShake', -3), { seed: 2 });
  const o2 = useActor('officer', 'officer2', a => a.play('idle2', -2).play('crossShake', C.waste - 0.6 - T0, { offset: 2.6 }), { seed: 4 });
  const cotton = useActor('cotton', 'cotton', a => a.play('idle', -2).play('slam', C.aagaledu - 0.6 - T0, { fade: 0.25 }), { seed: 9 });
  const table = useMemo(() => {
    const g = new THREE.Group(); const wm = std({ ...repeat(wood(0x5a3420, 0x2a160c, 88, 3), 1, 1), roughness: 0.45 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.95), wm); top.position.y = 0.77; top.castShadow = top.receiveShadow = true; g.add(top);
    for (const x of [-0.85, 0.85]) for (const z of [-0.4, 0.4]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.74, 0.07), wm); l.position.set(x, 0.37, z); l.castShadow = true; g.add(l); }
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.004, 0.3), std({ color: 0xf1e8d2, roughness: 0.9 })); paper.position.set(-0.25, 0.803, 0.05); paper.rotation.y = 0.1; g.add(paper);
    const map = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.003, 0.5), std({ map: canvasTex(512, 360, (c, w, h) => { c.fillStyle = '#e8dcbc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3d6a8a'; c.lineWidth = 10; c.beginPath(); c.moveTo(0, 90); c.bezierCurveTo(150, 140, 260, 60, 512, 210); c.stroke(); c.strokeStyle = '#7a4a2a'; c.lineWidth = 6; c.beginPath(); c.moveTo(250, 40); c.lineTo(300, 200); c.stroke(); c.fillStyle = '#5a4030'; c.font = 'italic 26px Georgia'; c.fillText('Godavery Anicut - plan', 40, 320); }), roughness: 0.9 }));
    map.position.set(0.38, 0.802, 0.0); map.rotation.y = -0.08; g.add(map);
    const ink = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.06, 16), std({ color: 0x1a1a22, roughness: 0.2 })); ink.position.set(-0.7, 0.83, -0.25); g.add(ink);
    return g;
  }, []);
  const panel = wood(0x4a2a18, 0x26140a, 92, 8);
  return (<>
    <Env kind="room" intensity={0.55} bg={0x120c08} />
    <hemisphereLight args={[0xfff0dc, 0x3a2414, 0.6]} />
    <pointLight position={[-1.6, 2.6, 1.2]} intensity={2.5} distance={7} color={0xffe2b8} />
    <Sun pos={[-1.5, 4.5, -6]} target={[0, 0.8, 0.2]} intensity={7} color={0xffe2b4} size={3} />
    <pointLight position={[1.5, 2.4, 2.0]} intensity={3} distance={8} color={0xffd9a8} />
    <Room w={5} d={4.4} h={3.4} wall={wood(0x7a5232, 0x4a2e1a, 92, 8)} wallRepeat={[3, 2]} floor={wood(0x6a4428, 0x3a2414, 95, 10)} floorRepeat={[3, 3]} skirting={0x2a160c} window={{ wall: 'back', rect: [-0.9, 1.9, 1.1, 1.8] }} />
    <mesh position={[-0.9, 1.9, -2.6]}><planeGeometry args={[1.2, 1.9]} /><meshBasicMaterial color={0xffe9c0} toneMapped={false} /></mesh>
    <primitive object={table} />
    <mesh position={[0, 1.7, 2.3]} rotation={[0, Math.PI, 0]} receiveShadow><planeGeometry args={[5.4, 3.4]} /><meshStandardMaterial {...repeat(wood(0x7a5232, 0x4a2e1a, 92, 8), 3, 2)} roughness={0.8} /></mesh>
    <PictureFrame tex={canvasTex(256, 320, (c, w, h) => { c.fillStyle = '#3a2a1e'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9a26a'; c.beginPath(); c.arc(w / 2, h * 0.4, 60, 0, 7); c.fill(); c.fillRect(w / 2 - 80, h * 0.6, 160, 120); })} w={0.5} h={0.62} pos={[1.4, 2.0, -2.18]} />
    <ActorNode actor={o1} pos={[-0.55, 0, -0.85]} rotY={0.15} />
    <ActorNode actor={o2} pos={[0.5, 0, -0.9]} rotY={-0.2} />
    <ActorNode actor={cotton} pos={[0.55, 0, 0.88]} rotY={Math.PI} />
    <Coins t0={C.dabbu - T0} center={[-0.2, 0.802, 0.1]} />
    <Title3D text="WASTE" t0={C.waste - T0} t1={C.kaniCotton - 0.2 - T0} pos={[-0.25, 0.86, 0.08]} rot={[-Math.PI / 2 + 0.25, 0, 0.12]} size={0.13} depth={0.02} color={0xc0221a} rough={0.6} from={[0, 0.5, 0]} />
    <Motes count={200} box={[3, 2, 3]} center={[-0.4, 1.6, -0.5]} size={0.003} opacity={0.6} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[53.05, [-0.4, 1.75, 3.6]], [C.dabbu - 0.2, [-0.45, 1.45, 1.3]], [C.waste, [-0.4, 1.35, 1.1]], [55.3, [-0.6, 1.65, 2.3]], [C.kaniCotton, [-0.2, 1.55, -0.75]], [C.aagaledu + 0.2, [-0.12, 1.5, -0.6]], [57.44, [-0.1, 1.48, -0.55]]]);
      const look = track(a, [[53.05, [0, 1.1, -0.2]], [C.dabbu - 0.2, [-0.2, 0.82, 0.08]], [C.waste, [-0.25, 0.8, 0.05]], [55.3, [0, 1.35, -0.8]], [C.kaniCotton, [0.55, 1.45, 0.88]], [57.44, [0.55, 1.42, 0.88]]]);
      const sh = shake(a, C.aagaledu + 0.02, 0.035, 0.5), sh2 = shake(a, C.waste + 0.12, 0.02, 0.35);
      return { pos: [pos[0] + sh[0] + sh2[0], pos[1] + sh[1] + sh2[1], pos[2]], look, fov: track(a, [[53.05, 42], [C.dabbu, 34], [55.3, 40], [C.kaniCotton, 40], [57.44, 36]]) };
    }} />
  </>);
}

// ================================================================ S11 57.44 - 63.59  1852: the anicut is ready, water runs into canals and fields
function CanalWater({ x0, x1, z, w = 3, t0, dur }) {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0x6a9a90, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.92 }), []);
  const g = useMemo(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, w), mat); m.rotation.x = -Math.PI / 2; return m; }, []);
  const foam = useMemo(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 8), new THREE.MeshStandardMaterial({ color: 0xf4f8f6, roughness: 0.5, transparent: true, opacity: 0.85 })); m.scale.set(1.2, 0.35, w * 0.6); return m; }, []);
  useLocal((t) => {
    const k = clamp((t - t0) / dur); const e = 1 - Math.pow(1 - k, 2);
    const len = Math.max(0.01, Math.abs(x1 - x0) * e);
    g.scale.set(len, 1, 1); g.position.set(x0 + Math.sign(x1 - x0) * len / 2, -0.12, z); g.visible = t > t0;
    foam.position.set(x0 + Math.sign(x1 - x0) * len, -0.05, z); foam.visible = t > t0 && k < 1; foam.scale.x = 1.2 + 0.3 * Math.sin(t * 20);
  });
  return (<><primitive object={g} /><primitive object={foam} /></>);
}
export function S11({ shot }) {
  const T0 = shot.start;
  const flow = (t) => { const a = t + T0; return 0.25 + 0.75 * clamp((a - C.ready + 0.2) / 0.8); };
  const f1 = useActor('farmer', 'farmer', a => a.play('idle', -2).play('cheer', C.polalloki - 0.2 - T0, { fade: 0.3 }), { seed: 3 });
  const f2 = useActor('farmer', 'farmer2', a => a.play('idle2', -3).play('cheer', C.polalloki + 0.1 - T0, { fade: 0.3 }), { seed: 6 });
  const w1 = useActor('woman', 'woman2', a => a.play('idle', -1).play('cheer', C.polalloki + 0.3 - T0, { fade: 0.3 }), { seed: 8 });
  return (<>
    <Env kind="sky" sky={{ elevation: 36, azimuth: 35, turbidity: 3, rayleigh: 1.2 }} intensity={0.85} bg="env" />
    <fog attach="fog" args={[0xa8bcc2, 60, 340]} />
    <hemisphereLight args={[0xe8f4ff, 0x5a6a30, 0.6]} />
    <Sun pos={[16, 20, 14]} target={[-10, 0, 0]} intensity={4.6} color={0xfff2da} size={30} />
    <Ground tex={sand(0x8f8a56, 0x6a6a3c, 141)} size={500} rep={120} y={-0.02} rough={1} />
    <Water w={36} l={200} pos={[0, 1.5, -101]} color={0x34605a} flow={[0, 1]} speed={1.2} scale={25} />
    <Water w={36} l={200} pos={[0, 0.08, 103]} color={0x3e6a62} flow={[0, 1]} speed={3} scale={25} />
    <mesh position={[-40, 0.0, -5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[44, 0.4]} /><meshStandardMaterial color={0x8a7a56} /></mesh>
    <Weir length={36} height={1.5} width={2.6} pos={[0, 0, 0]} flow={flow} />
    <Puffs pos={[0, 0.25, 5]} color={0xffffff} count={70} rate={24} life={1.4} spread={14} rise={0.6} size={0.8} grow={1.5} opacity={0.25} wind={[0, 0.1, 0.8]} />
    {/* canal from the left bank, upstream side */}
    <mesh position={[-48, -0.16, -6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 3.4]} /><meshStandardMaterial {...repeat(mud(0x5a4428, 0x3a2a16, 33), 20, 1)} roughness={1} /></mesh>
    <CanalWater x0={-18.5} x1={-78} z={-6} w={3.1} t0={C.neeru - 0.2 - T0} dur={C.polalloki + 1.2 - C.neeru} />
    <mesh position={[-19, 1.2, -6]} castShadow><boxGeometry args={[0.5, 2.4, 4]} /><meshStandardMaterial {...repeat(stoneBlocks(0xa79d8c, 0x6e665a, 0xbdb3a0, 5, 3, 2), 1, 1)} /></mesh>
    <Paddy x0={-70} x1={-21} z0={-15} z1={-8.2} step={0.4} growth={0.55} height={0.5} seed={5} />
    <Paddy x0={-70} x1={-21} z0={-3.8} z1={2} step={0.4} growth={0.55} height={0.5} seed={6} />
    <Palms spots={[[-24, 0, -20, 8], [-36, 0, 6, 9], [-52, 0, -22, 7], [22, 0, -14, 8], [26, 0, 10, 9], [-62, 0, 8, 8]]} seed={90} />
    <ActorNode actor={f1} pos={[-30.5, 0, -3.2]} rotY={-0.4} />
    <ActorNode actor={f2} pos={[-32.2, 0, -2.6]} rotY={0.3} />
    <ActorNode actor={w1} pos={[-34.0, 0, -3.4]} rotY={0.1} />
    <Title3D text="1852" t0={C.y1852 - T0} t1={C.neeru - 0.3 - T0} pos={[0, 4.4, 2]} size={1.1} depth={0.3} color={0xf1e2c4} from={[0, 3, 0]} drop />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[57.44, [12, 9, 22]], [C.ready, [6.5, 2.6, 10]], [C.neeru, [-18, 3.4, 2.8]], [C.canals, [-23, 2.8, 1.0]], [C.polalloki, [-29, 2.2, 2.8]], [63.59, [-31, 2.0, 3.2]]]);
      const look = track(a, [[57.44, [0, 1.5, 0]], [C.ready, [0, 1.0, 3.0]], [C.neeru, [-26, 0.0, -6]], [C.canals, [-34, 0.0, -6]], [C.polalloki, [-32, 1.2, -3]], [63.59, [-33, 1.3, -3]]]);
      return { pos, look, fov: track(a, [[57.44, 46], [C.ready, 40], [C.neeru, 44], [63.59, 40]]) };
    }} />
  </>);
}

// ================================================================ S12 63.59 - 70.18  dry land becomes green paddy, 10 lakh acres
function Patchwork({ size = 900, y = -0.05 }) {
  const m = useMemo(() => {
    const tex = canvasTex(1024, 1024, (c, w, h) => {
      const r = rng(5);
      for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) { const g = 0.38 + r() * 0.14; c.fillStyle = `hsl(${88 + r() * 22}, ${50 + r() * 20}%, ${24 + r() * 14}%)`; c.fillRect(i * w / 26, j * h / 26, w / 26, h / 26); }
      c.strokeStyle = '#4b6f62'; c.lineWidth = 6; for (let i = 0; i < 26; i += 3) { c.beginPath(); c.moveTo(i * w / 26, 0); c.lineTo(i * w / 26 + 40, h); c.stroke(); }
      c.strokeStyle = '#6b5a36'; c.lineWidth = 2; for (let i = 0; i <= 26; i++) { c.beginPath(); c.moveTo(0, i * h / 26); c.lineTo(w, i * h / 26); c.stroke(); }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), std({ map: tex, roughness: 0.95 })); mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.receiveShadow = true; return mesh;
  }, []);
  return <primitive object={m} />;
}
export function S12({ shot }) {
  const T0 = shot.start;
  const grow = (t, delay, rnd) => { const a = t + T0; return spring(Math.max(0, a - C.pachani - delay - rnd * 0.15) / 0.9) * (0.2 + 0.8 * smooth((a - C.pachani - delay) / 1.5)); };
  const crackMat = useMemo(() => std({ ...repeat(crackedEarth(0xc08a56, 0x5e3a22, 9), 30, 30), transparent: true, roughness: 1 }), []);
  useLocal((t) => { crackMat.opacity = 1 - smooth((t + T0 - C.pachani + 0.4) / 1.2); });
  const p1 = useActor('farmer', 'farmer', a => a.play('lookSky', -2).play('plant', C.pachani + 0.6 - T0, { fade: 0.6 }), { seed: 2 });
  const p2 = useActor('woman', 'woman2', a => a.play('idle', -2).play('plant', C.pachani + 0.9 - T0, { fade: 0.6, offset: 1.1 }), { seed: 4 });
  const p3 = useActor('farmer', 'farmer2', a => a.play('plant', -1, { offset: 0.5 }), { seed: 5 });
  return (<>
    <Env kind="sky" sky={{ elevation: 30, azimuth: 25, turbidity: 3, rayleigh: 1.2 }} intensity={0.85} bg="env" />
    <fog attach="fog" args={[0xa8bcc0, 80, 520]} />
    <hemisphereLight args={[0xe8f4ff, 0x4a6028, 0.6]} />
    <Sun pos={[14, 18, 12]} target={[0, 0, -4]} intensity={4.4} color={0xfff2da} size={18} />
    <Patchwork />
    <Ground tex={mud(0x8a6e48, 0x5e4a30, 21)} size={44} rep={12} y={-0.01} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} material={crackMat}><planeGeometry args={[44, 44]} /></mesh>
    <Water w={2.6} l={44} pos={[-6, 0.0, 0]} color={0x6a9a90} flow={[0, -1]} speed={2} scale={4} />
    <Paddy x0={-4.6} x1={18} z0={-20} z1={8} step={0.36} origin={[-6, 0]} waveSpeed={18} growth={grow} height={0.62} seed={9} />
    <Paddy x0={-20} x1={-7.4} z0={-20} z1={8} step={0.4} origin={[-6, 0]} waveSpeed={18} growth={grow} height={0.6} seed={10} />
    <Palms spots={[[-12, 0, -18, 8], [6, 0, -24, 9], [20, 0, -12, 8], [-24, 0, 2, 8], [30, 0, -30, 9], [-40, 0, -40, 9], [44, 0, -60, 9], [-10, 0, -70, 8]]} seed={120} />
    <ActorNode actor={p1} pos={[0.6, 0, 1.6]} rotY={-0.3} />
    <ActorNode actor={p2} pos={[-1.8, 0, 0.6]} rotY={0.5} />
    <ActorNode actor={p3} pos={[3.2, 0, -1.8]} rotY={-0.8} />
    <Title3D text="10 LAKH ACRES" t0={C.lakh10 - T0} pos={[0, 9.6, -6]} rot={[-0.35, 0, 0]} size={1.5} depth={0.35} color={0xf6eed8} rough={0.5} from={[0, -3, 0]} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[63.59, [3.2, 1.0, 6.6]], [C.pachani, [2.4, 0.8, 5.0]], [C.ippudu, [1.5, 3.0, 9.0]], [C.lakh10, [0, 16, 22]], [70.18, [0, 18, 24]]]);
      const look = track(a, [[63.59, [0.4, 0.5, 0]], [C.pachani, [0.2, 0.5, 0]], [C.ippudu, [0, 0.5, -2]], [C.lakh10, [0, 4, -12]], [70.18, [0, 4.5, -14]]]);
      return { pos, look, fov: track(a, [[63.59, 40], [C.lakh10, 50], [70.18, 52]]), far: 1200 };
    }} />
  </>);
}

// ================================================================ S13 70.18 - 74.34  "Rice Bowl of Andhra Pradesh"
export function S13({ shot }) {
  const T0 = shot.start;
  const bowl = useMemo(() => {
    const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector2(0.4 + 2.6 * Math.sin(u * Math.PI / 2), -Math.cos(u * Math.PI / 2) * 1.6 + 1.6)); }
    pts.push(new THREE.Vector2(3.0, 1.62)); pts.push(new THREE.Vector2(2.9, 1.6));
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), new THREE.MeshPhysicalMaterial({ color: 0xc8922e, metalness: 0.95, roughness: 0.22, clearcoat: 0.5, side: THREE.DoubleSide }));
    m.castShadow = true; m.receiveShadow = true;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 0.4, 48), m.material); base.position.y = -0.2; m.add(base);
    return m;
  }, []);
  const rice = useMemo(() => {
    const g = new THREE.SphereGeometry(2.75, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position; const n = fbm(64, 8, 3, 4);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const ix = Math.floor((x / 5.5 + 0.5) * 63), iz = Math.floor((z / 5.5 + 0.5) * 63); p.setY(i, p.getY(i) * 0.55 + (n[iz * 64 + ix] - 0.5) * 0.12); }
    g.computeVertexNormals();
    const grainN = (() => { const S = 256, h = fbm(S, 64, 2, 9); return h; })();
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xf6f2e8, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) })); m.castShadow = true; m.receiveShadow = true;
    return m;
  }, []);
  useLocal((t) => {
    const a = t + T0;
    const k = popIn(a, 70.25, 0.9);
    bowl.position.set(0, -1.9 * (1 - k) + 0.25, 0); bowl.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * k));
    bowl.rotation.y = a * 0.15;
    const r = popIn(a, C.delta, 0.8); rice.scale.set(Math.max(0.001, r), Math.max(0.001, r), Math.max(0.001, r)); rice.position.set(0, bowl.position.y + 1.55 * bowl.scale.y, 0); rice.visible = a > C.delta;
  });
  return (<>
    <Env kind="sky" sky={{ elevation: 12, azimuth: 250, turbidity: 6, rayleigh: 2 }} intensity={0.9} bg="env" />
    <fog attach="fog" args={[0xc8a882, 60, 420]} />
    <hemisphereLight args={[0xffe6c4, 0x4a5a28, 0.6]} />
    <Sun pos={[-20, 9, -10]} target={[0, 0, 0]} intensity={4.6} color={0xffd49a} size={10} />
    <Patchwork />
    <Paddy x0={-14} x1={14} z0={-14} z1={14} step={0.42} growth={1} height={0.75} seed={13} golden={0.6} />
    <primitive object={bowl} />
    <primitive object={rice} />
    <Fall from={[0, 7, 0]} count={160} t0={C.delta - T0} t1={C.riceBowl + 0.9 - T0} spread={3.0} size={0.035} color={0xfbf7ee} geo="grain" floor={2.0} seed={21} />
    <Palms spots={[[-16, 0, -12, 8], [15, 0, -16, 9], [-22, 0, 10, 8], [20, 0, 14, 8]]} seed={150} />
    <Title3D text="RICE BOWL" t0={C.riceBowl - T0} pos={[0, 6.2, 0.5]} size={0.78} depth={0.3} color={0xf6eed8} rough={0.45} from={[0, -2, 0]} />
    <Title3D text="OF ANDHRA PRADESH" t0={C.riceBowl + 0.55 - T0} pos={[0, 5.3, 0.6]} size={0.34} depth={0.12} color={0xf2c14e} metal={0.6} rough={0.3} from={[0, -1.5, 0]} />
    <Cam fn={t => {
      const a = t + T0;
      const ang = 0.35 + (a - 70.18) * 0.07;
      const rad = track(a, [[70.18, 17], [C.delta, 15], [C.riceBowl, 14.5], [74.34, 14]]);
      const hgt = track(a, [[70.18, 7], [C.riceBowl, 5.2], [74.34, 5.4]]);
      return { pos: [Math.sin(ang) * rad, hgt, Math.cos(ang) * rad], look: [0, track(a, [[70.18, 1.5], [C.riceBowl, 4.0], [74.34, 4.0]]), 0], fov: 46 };
    }} />
  </>);
}

// ================================================================ S14 74.34 - 79.56  Cotton Museum, Dowleswaram
function Theodolite({ pos }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const brass = new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.95, roughness: 0.25 });
    const wood_ = std({ color: 0x6a4426, roughness: 0.6 });
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.62, 8), wood_); const a = i / 3 * Math.PI * 2; l.position.set(Math.cos(a) * 0.1, 0.3, Math.sin(a) * 0.1); l.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); grp.add(l); }
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.04, 24), brass); head.position.y = 0.62; grp.add(head);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.3, 24), brass); tube.rotation.z = Math.PI / 2; tube.position.y = 0.7; grp.add(tube);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 8, 24, Math.PI), brass); arc.position.y = 0.66; grp.add(arc);
    grp.traverse(o => { o.castShadow = true; });
    grp.position.fromArray(pos); return grp;
  }, []);
  return <primitive object={g} />;
}
function GlassCase({ pos, w = 1.2, d = 0.6, h = 0.7 }) {
  return (<group position={pos}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow><boxGeometry args={[w + 0.1, 0.9, d + 0.1]} /><meshStandardMaterial {...repeat(wood(0x8a5a34, 0x4a2e1a, 99, 3), 1, 1)} roughness={0.4} /></mesh>
    <mesh position={[0, 0.9 + h / 2, 0]}><boxGeometry args={[w, h, d]} /><meshPhysicalMaterial color={0xffffff} roughness={0.02} transmission={0.95} thickness={0.01} transparent opacity={0.25} /></mesh>
  </group>);
}
export function S14({ shot }) {
  const T0 = shot.start;
  const dad = useActor('farmer', 'farmer2', a => a.play('handsBack', -2), { seed: 3 });
  const kid = useActor('child', 'child', a => a.play('idle', -1).play('present', C.model + 0.3 - T0, { fade: 0.4 }), { seed: 5 });
  const portraitActor = useActor('cotton', 'cotton', a => a.play('idle', 0));
  const portrait = usePortrait(portraitActor, { camPos: [0, 1.66, 1.4], look: [0, 1.5, 0], fov: 28, bg: 0x5a4a3a, pose: 1.5 });
  const sep = useMemo(() => sepiaMaterial(portrait, 0.92), []);

  return (<>
    <Env kind="room" intensity={0.6} bg={0x111111} />
    <hemisphereLight args={[0xf4f8ff, 0x4a4030, 0.7]} />
    <Sun pos={[4, 6, 5]} target={[0, 0, -1]} intensity={2.6} color={0xfff4e6} size={6} />
    <Spot pos={[-1.8, 3.2, 0.6]} target={[-1.9, 1.0, -1.2]} color={0xfff0d8} fn={t => 2 + 14 * popIn(t + T0, C.tools, 0.6)} />
    <Spot pos={[1.8, 3.2, 0.6]} target={[1.6, 0.9, -0.8]} color={0xfff0d8} fn={t => 2 + 14 * popIn(t + T0, C.model, 0.6)} />
    <Room w={7} d={6} h={3.6} wall={plaster(0xdfe3d6, 0xb4baa4, 31)} wallRepeat={[3, 1.6]} floor={tiles(0xd8cdb8, 0xa89a80, 41, 3)} floorRepeat={[3, 3]} skirting={0x3e2a1a} beams={false} />
    <mesh position={[0, 0.5, -2.98]} receiveShadow><boxGeometry args={[7, 1.0, 0.03]} /><meshStandardMaterial {...repeat(wood(0x5a3420, 0x2a160c, 102, 6), 3, 1)} roughness={0.5} /></mesh>
    <PictureFrame material={sep} w={0.8} h={1.0} pos={[0, 2.1, -2.95]} />
    <Title3D text="SIR ARTHUR COTTON MUSEUM" t0={C.museum - T0} pos={[0, 3.05, -2.9]} size={0.17} depth={0.03} color={0xc99a3a} metal={0.9} rough={0.3} from={[0, 0.2, 0]} />
    <Title3D text="DOWLESWARAM" t0={C.museum + 0.4 - T0} pos={[0, 2.78, -2.9]} size={0.1} depth={0.02} color={0x3a2a1a} rough={0.6} from={[0, 0.2, 0]} />
    <GlassCase pos={[-1.9, 0, -1.2]} />
    <Theodolite pos={[-2.15, 0.9, -1.2]} />
    <mesh position={[-1.6, 0.93, -1.15]} castShadow><cylinderGeometry args={[0.07, 0.07, 0.03, 32]} /><meshPhysicalMaterial color={0xc8962e} metalness={0.95} roughness={0.25} /></mesh>
    <mesh position={[-1.6, 0.95, -1.15]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.06, 32]} /><meshStandardMaterial color={0xf2ead6} /></mesh>
    {/* anicut model on a table: miniature weir with running water */}
    <mesh position={[1.6, 0.42, -0.8]} castShadow receiveShadow><boxGeometry args={[1.6, 0.84, 1.0]} /><meshStandardMaterial {...repeat(wood(0x8a5a34, 0x4a2e1a, 99, 3), 1, 1)} roughness={0.4} /></mesh>
    <group position={[1.6, 0.86, -0.8]} scale={0.04}>
      <Weir length={36} height={1.5} width={2.6} flow={1} />
      <Water w={36} l={10} pos={[0, 1.5, -6]} color={0x4f7a70} flow={[0, 1]} speed={1} scale={3} />
      <Water w={36} l={10} pos={[0, 0.2, 9]} color={0x5d8a7c} flow={[0, 1]} speed={2} scale={3} />
    </group>
    <ActorNode actor={dad} pos={[2.75, 0, -1.75]} rotY={-0.35} />
    <ActorNode actor={kid} pos={[2.15, 0, -1.55]} rotY={-0.2} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[74.34, [0, 1.75, 4.6]], [C.tools - 0.2, [-0.9, 1.55, 0.9]], [C.model, [1.2, 1.4, 1.25]], [78.4, [1.6, 1.3, 1.45]], [79.56, [1.7, 1.3, 1.5]]]);
      const look = track(a, [[74.34, [0, 2.2, -2.9]], [C.tools - 0.2, [-1.95, 1.1, -1.2]], [C.model, [1.75, 0.95, -0.95]], [78.4, [1.95, 1.05, -1.2]], [79.56, [1.95, 1.05, -1.2]]]);
      return { pos, look, fov: track(a, [[74.34, 44], [C.tools, 36], [C.model, 32], [79.56, 38]]) };
    }} />
  </>);
}

// ================================================================ S15 79.56 - 83.07  farmers call him "Cotton Dora"
export function S15({ shot }) {
  const T0 = shot.start;
  const statue = useActor('cotton', 'statue', a => a.play('handsBack', 3.0), { seed: 0 });
  const f1 = useActor('farmer', 'farmer', a => a.play('garland', C.raithulu - 0.3 - T0, { fade: 0.3 }), { seed: 2 });
  const f2 = useActor('farmer', 'farmer2', a => a.play('namaste', -0.6), { seed: 4 });
  const w1 = useActor('woman', 'woman', a => a.play('namaste', -1.4), { seed: 6 });
  const garl = useMemo(() => { const m = new THREE.Mesh(garlandGeometry(0.42, 0.42, 44, 0.03), marigoldMat()); m.castShadow = true; return m; }, []);
  useMemo(() => { statue.attach('chest', garl, [0, 0.27, 0.06], [0.25, 0, 0]); }, []);
  return (<>
    <Env kind="sky" sky={{ elevation: 18, azimuth: 320, turbidity: 5, rayleigh: 1.8 }} intensity={0.8} bg="env" />
    <fog attach="fog" args={[0xc4ae8e, 40, 240]} />
    <hemisphereLight args={[0xffe8cc, 0x5a4a30, 0.6]} />
    <Sun pos={[-8, 8, 8]} target={[0, 1, 0]} intensity={4.6} color={0xffd8a8} size={8} />
    <Ground tex={sand(0xc9a77a, 0x9a7a50, 131)} size={300} rep={60} />
    <mesh position={[0, 0.65, 0]} castShadow receiveShadow><boxGeometry args={[1.4, 1.3, 1.4]} /><meshStandardMaterial {...repeat(stoneBlocks(0xd8d0c0, 0xa89e8a, 0xe8e0d0, 7, 3, 2), 1, 1)} roughness={0.8} /></mesh>
    <mesh position={[0, 1.33, 0]} castShadow receiveShadow><boxGeometry args={[1.55, 0.08, 1.55]} /><meshStandardMaterial color={0xe8e0d0} roughness={0.7} /></mesh>
    <ActorNode actor={statue} pos={[0, 1.37, 0]} rotY={0} update={() => ({ yaw: 0, pitch: -0.05 })} />
    <ActorNode actor={f1} pos={[0.62, 0, 1.0]} rotY={Math.PI + 0.35} />
    <ActorNode actor={f2} pos={[-1.0, 0, 1.6]} rotY={Math.PI * 0.85} />
    <ActorNode actor={w1} pos={[1.05, 0, 1.75]} rotY={-Math.PI * 0.85} />
    <Hut pos={[-6, 0, -6]} seed={8} /><Hut pos={[6.5, 0, -7]} seed={9} r={1.9} />
    <Palms spots={[[-9, 0, -3, 8], [9, 0, -2, 8], [-4, 0, -12, 9], [5, 0, -14, 9]]} seed={170} />
    <Fall from={[0, 4.5, 0.4]} count={140} t0={C.cottonDora - T0} t1={83.0 - T0} spread={3.2} geo="petal" size={0.03} floor={0.01} seed={44} />
    <Title3D text="COTTON DORA" t0={C.cottonDora - T0} pos={[0, 3.7, 0.2]} size={0.2} depth={0.13} color={0xf2c14e} metal={0.7} rough={0.3} from={[0, -1, 0]} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[79.56, [3.0, 1.6, 6.0]], [C.cottonDora - 0.3, [-0.6, 1.0, 4.8]], [C.cottonDora + 0.6, [-0.9, 0.6, 4.3]], [83.07, [-1.3, 0.6, 4.1]]]);
      const look = track(a, [[79.56, [0, 1.7, 0.6]], [C.cottonDora + 0.6, [0, 2.9, 0]], [83.07, [0, 2.9, 0]]]);
      return { pos, look, fov: track(a, [[79.56, 40], [C.cottonDora + 0.6, 46], [83.07, 46]]) };
    }} />
  </>);
}

// ================================================================ S16 83.07 - 87.95  "remember: a little of Cotton's toil is in your rice"
function Leaf({ pos, rot = 0 }) {
  const g = useMemo(() => {
    const sh = new THREE.Shape(); sh.moveTo(-0.32, 0); sh.bezierCurveTo(-0.25, 0.2, 0.25, 0.2, 0.34, 0.02); sh.bezierCurveTo(0.25, -0.18, -0.25, -0.18, -0.32, 0);
    const geo = new THREE.ShapeGeometry(sh, 24); geo.rotateX(-Math.PI / 2);
    const tex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#3f8a2e'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(200,240,160,0.35)'; c.lineWidth = 2; for (let i = 0; i < 40; i++) { c.beginPath(); c.moveTo(i * w / 40, h / 2); c.lineTo(i * w / 40 + 20, 0); c.moveTo(i * w / 40, h / 2); c.lineTo(i * w / 40 + 20, h); c.stroke(); } c.fillStyle = '#9ac46a'; c.fillRect(0, h / 2 - 2, w, 4); });
    const uv = geo.attributes.uv; const p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.68 + 0.5, p.getZ(i) / 0.4 + 0.5);
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide })); m.receiveShadow = true;
    const riceG = new THREE.SphereGeometry(0.09, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2); const rp = riceG.attributes.position; const r = rng(3);
    for (let i = 0; i < rp.count; i++) rp.setY(i, rp.getY(i) * 0.6 + (r() - 0.5) * 0.006);
    riceG.computeVertexNormals();
    const rice = new THREE.Mesh(riceG, new THREE.MeshPhysicalMaterial({ color: 0xfbf8f0, roughness: 0.5, sheen: 0.6 })); rice.position.set(0.02, 0.002, 0); rice.castShadow = true; m.add(rice);
    const dal = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xe0a020, roughness: 0.3, clearcoat: 1 })); dal.scale.y = 0.4; dal.position.set(0.17, 0.002, -0.04); m.add(dal);
    const pickle = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), std({ color: 0xa82a14, roughness: 0.4 })); pickle.scale.y = 0.5; pickle.position.set(-0.18, 0.005, 0.05); m.add(pickle);
    m.position.fromArray(pos); m.rotation.y = rot; return m;
  }, []);
  return <primitive object={g} />;
}
export function S16({ shot }) {
  const T0 = shot.start;
  const dad = useActor('farmer', 'farmer', a => a.play('eat', -1.2), { seed: 2 });
  const kid = useActor('child', 'child', a => a.play('eat', -0.4), { seed: 4 });
  const mom = useActor('woman', 'woman', a => a.play('sitCross', -1), { seed: 6 });
  const portraitActor = useActor('cotton', 'cotton', a => a.play('idle', 0));
  const portrait = usePortrait(portraitActor, { camPos: [0, 1.72, 1.05], look: [0, 1.6, 0], fov: 22, bg: 0x7a6650, pose: 1.2 });
  const sep = useMemo(() => sepiaMaterial(portrait, 0.85), []);
  const glow = useMemo(() => ({ l: null }), []);
  useLocal((t) => { if (glow.l) glow.l.intensity = 0.3 + 1.1 * popIn(t + T0, C.kastam, 0.8); });
  const garl = useMemo(() => { const m = new THREE.Mesh(garlandGeometry(0.62, 0.5, 46, 0.024), marigoldMat()); m.position.set(0, 2.05, -1.42); m.castShadow = true; return m; }, []);
  return (<>
    <Env kind="room" intensity={0.35} bg={0x1c140e} />
    <hemisphereLight args={[0xffe7c4, 0x5a2a18, 0.35]} />
    <Sun pos={[-5, 3.4, 1.5]} target={[0.3, 0.3, 0]} intensity={3.0} color={0xffd6a0} size={3.5} />
    <pointLight position={[1.0, 2.2, 1.6]} intensity={1.2} distance={7} color={0xffe2b8} />
    <pointLight ref={o => (glow.l = o)} position={[0, 1.8, -1.0]} intensity={0.5} distance={2.5} color={0xffb460} />
    <Room w={4} d={3.0} h={2.8} wall={plaster(0xe9d8b0, 0xbf9e66, 5)} wallRepeat={[2.5, 1.6]} floor={tiles(0x8a3b2a, 0x5e261a, 23, 5)} floorRepeat={[2, 2]} window={{ wall: 'left', rect: [0.4, 1.5, 0.9, 1.0] }} />
    <PictureFrame material={sep} w={0.5} h={0.64} pos={[0, 1.75, -1.44]} />
    <primitive object={garl} />
    <mesh position={[0, 1.2, -1.38]} castShadow><boxGeometry args={[0.7, 0.05, 0.22]} /><meshStandardMaterial {...repeat(wood(0x6b4426, 0x3a2213, 21, 3), 1, 1)} /></mesh>
    <Diya pos={[0, 1.31, -1.36]} scale={1.0} lit={1} />
    <ActorNode actor={dad} pos={[-0.55, 0, 0.1]} rotY={0.5} />
    <ActorNode actor={kid} pos={[0.55, 0, 0.15]} rotY={-0.5} />
    <ActorNode actor={mom} pos={[0.05, 0, -0.65]} rotY={0.0} />
    <Leaf pos={[-0.35, 0.012, 0.42]} rot={0.5} />
    <Leaf pos={[0.38, 0.012, 0.44]} rot={-0.5} />
    <Leaf pos={[0.05, 0.012, -0.25]} rot={0.05} />
    <Puffs pos={[-0.33, 0.08, 0.42]} color={0xffffff} count={20} rate={5} life={3} spread={0.04} rise={0.12} size={0.06} grow={3} opacity={0.18} />
    <Puffs pos={[0.4, 0.08, 0.44]} color={0xffffff} count={20} rate={5} life={3} spread={0.04} rise={0.12} size={0.06} grow={3} opacity={0.18} seed={9} />
    <Motes count={150} box={[3, 2, 2.4]} center={[-0.5, 1.2, 0]} size={0.003} opacity={0.5} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [[83.07, [0.2, 1.3, 2.6]], [C.annam, [-0.15, 0.5, 1.15]], [C.aaAnnam - 0.1, [-0.2, 0.42, 1.0]], [C.kastam, [0.0, 1.55, 0.75]], [87.95, [0.0, 1.62, 0.5]]]);
      const look = track(a, [[83.07, [0, 0.5, 0]], [C.annam, [-0.33, 0.06, 0.42]], [C.aaAnnam - 0.1, [-0.33, 0.05, 0.42]], [C.kastam, [0, 1.72, -1.44]], [87.95, [0, 1.74, -1.44]]]);
      return { pos, look, fov: track(a, [[83.07, 42], [C.annam, 34], [C.kastam, 36], [87.95, 32]]) };
    }} />
  </>);
}
