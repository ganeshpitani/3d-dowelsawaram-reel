// Shots 9-16 with Full 3D World Backgrounds:
// S9:  Full 3D 1847 Dowleswaram Engineering Site (bullock carts, riverboats, kilns, scaffolds, Eastern Ghats)
// S10: Full 3D Colonial Council Chamber (teak bookshelves with ledgers, brass chandelier, shuttered windows to 3D veranda)
// S11: Full 3D 1852 Arched Anicut & Delta World (boats, tiled houses, mandapam, stone canal, palms, mountains)
// S12: Full 3D Lush Godavari Delta (earthen paddy bunds, tiled houses, bullock cart, dense groves, mountains)
// S13: Full 3D Harvest Valley & Golden Rice Bowl (tiled houses, mandapam, granary huts, mountains, clouds)
// S14: Full 3D Heritage Museum Hall (classical columns, archival bookshelves, display vitrines, barrage diorama)
// S15: Full 3D Andhra Village Chowk ("Cotton Dora" monument, temple mandapam, tiled houses, well, trees)
// S16: Full 3D Warm Village Home Dining Room (niches, brass vessels, wooden shelves, twilight courtyard outside window)
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries as mergeGeos } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { C } from '../cues.js';
import {
  Spot, Env, Sun, Cam, ActorNode, useActor, Title3D, Diya, PictureFrame,
  usePortrait, sepiaMaterial, garlandGeometry, marigoldMat, Motes, useLocal, shake
} from '../props.jsx';
import {
  Room, VillageWall, GhatWall, MountainRange3D, Clouds3D, LushTrees, Rocks3D,
  WoodenBoat, TiledHouse, Mandapam, Bookshelf3D, BullockCart, Well3D,
  Ground, Water, Weir, Hut, Palms, Puffs, Fall, Paddy
} from '../sets.jsx';
import { plaster, wood, tiles, crackedEarth, sand, repeat, mud, stoneBlocks, brickWall, canvasTex, fbm } from '../textures.js';
import { track, popIn, spring, clamp, smooth, rng } from '../lib.js';
import { withTopi } from './shots_a.jsx';

const std = (o) => new THREE.MeshStandardMaterial(o);
const stoneMat = () => std({ ...repeat(stoneBlocks(0xa79d8c, 0x6e665a, 0xbdb3a0, 5, 2, 2), 1, 1), roughness: 0.90 });

function blueprintScroll() {
  const g = new THREE.Group();
  const paper = std({ color: 0xefe5cc, roughness: 0.85 });
  const ribbon = std({ color: 0x8e241c, roughness: 0.7 });
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 16), paper);
  cyl.rotation.z = Math.PI / 2; cyl.castShadow = true; g.add(cyl);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 16), ribbon);
  band.rotation.z = Math.PI / 2; g.add(band);
  return g;
}

// ================================================================ S9 (45.35 - 53.08) Full 3D 1847 Dowleswaram Construction World
function Scaffold({ pos, h = 3.1, w = 2.3 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group(); const m = std({ color: 0xa6874e, roughness: 0.82 });
    for (const x of [-w / 2, w / 2]) for (const z of [-0.55, 0.55]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, h, 8), m);
      p.position.set(x, h / 2, z); p.castShadow = true; grp.add(p);
    }
    for (const y of [1.05, 2.15, 3.0]) {
      for (const z of [-0.55, 0.55]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, w, 8), m);
        b.rotation.z = Math.PI / 2; b.position.set(0, y, z); grp.add(b);
      }
    }
    const plank = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 1.25), std({ ...repeat(wood(0x886838, 0x583e1e, 40, 4), 2, 1), roughness: 0.8 }));
    plank.position.y = 2.18; plank.castShadow = plank.receiveShadow = true; grp.add(plank);
    grp.position.fromArray(pos); return grp;
  }, []);
  return <primitive object={g} />;
}

function Crane({ pos, t0 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group(); const m = std({ color: 0x6c502e, roughness: 0.8 });
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.0, 8), m);
      p.position.set(s * 0.85, 2.3, 0); p.rotation.z = -s * 0.35; p.castShadow = true; grp.add(p);
    }
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), std({ color: 0xc9b48a })); grp.add(rope);
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, 0.56), stoneMat()); stone.castShadow = true; grp.add(stone);
    grp.userData = { rope, stone }; grp.position.fromArray(pos); return grp;
  }, []);
  useLocal((t) => {
    const k = clamp((t - (t0 - 1.5)) / 1.5);
    const y = 4.4 - smooth(k) * 3.4 + (t > t0 ? -0.02 * Math.exp(-(t - t0) * 6) * Math.sin((t - t0) * 30) : 0);
    g.userData.stone.position.set(0, y, 0);
    const top = 4.65, len = top - y - 0.24;
    g.userData.rope.scale.y = len;
    g.userData.rope.position.set(0, y + 0.24 + len / 2, 0);
  });
  return <primitive object={g} />;
}

function StonePile({ pos, n = 10, seed = 1 }) {
  const m = useMemo(() => {
    const r = rng(seed); const geos = [];
    for (let i = 0; i < n; i++) {
      const b = new THREE.BoxGeometry(0.55 + r() * 0.25, 0.32 + r() * 0.1, 0.42 + r() * 0.18);
      b.rotateY(r() * 0.6);
      b.translate((i % 4) * 0.65 - 0.9, Math.floor(i / 4) * 0.35 + 0.17, (r() - 0.5) * 0.28);
      geos.push(b);
    }
    const mesh = new THREE.Mesh(mergeGeos(geos), stoneMat());
    mesh.castShadow = mesh.receiveShadow = true; mesh.position.fromArray(pos);
    return mesh;
  }, []);
  return <primitive object={m} />;
}

function Kiln({ pos }) {
  return (<group position={pos}>
    <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.82, 1.12, 1.5, 24]} />
      <meshStandardMaterial {...repeat(brickWall(0x9a5238, 0x62301e, 0xd0c2aa, 70), 3, 1.5)} roughness={0.92} />
    </mesh>
    <mesh position={[0, 1.51, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.78, 24]} /><meshBasicMaterial color={0xf27824} /></mesh>
    <mesh position={[1.45, 0.24, 0.3]} castShadow>
      <sphereGeometry args={[0.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={0xefeae0} roughness={0.95} />
    </mesh>
  </group>);
}

export function S9({ shot }) {
  const T0 = shot.start;
  const cotton = useActor('cotton', 'cotton', a => {
    withTopi(a);
    a.attach('handL', blueprintScroll(), [0, -0.05, 0.04]);
    a.play('directWorks', -1);
  }, { seed: 12 });
  const carriers = useMemo(() => Array.from({ length: 6 }, (_, i) => ({
    mesh: i < 3 ? 'worker' : 'worker_lo',
    pal: i % 2 ? 'worker2' : 'worker',
    lane: i % 2,
    off: i * 2.8
  })), []);
  const carrierActors = carriers.map((c, i) => useActor(c.mesh, c.pal, a => {
    a.play('carryHead', -i * 0.4);
    a.attach('head', new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.17, 0.28), stoneMat()), [0, 0.19 * a.scale, 0]);
  }, { seed: i * 1.9, noEyes: i >= 3 }));
  const hammerers = [
    useActor('worker', 'worker2', a => a.play('hammer', -1)),
    useActor('worker_lo', 'worker', a => a.play('hammer', -1.4))
  ];
  const pathX = (t, c) => (((c.off + t * 0.68) % 16) - 8);

  return (<>
    <Env intensity={0.48} bg={0x86aec2} sky={{ zenith: '#1d568e', mid: '#5992bf', horizon: '#e5d1ad', clouds: 0.28, seed: 91 }} />
    <fog attach="fog" args={[0xb8c2bc, 55, 280]} />
    <hemisphereLight args={[0xe6f0ff, 0x6a5a3a, 0.55]} />
    <Sun pos={[12, 15, 10]} target={[0, 1, 0]} intensity={3.2} color={0xfff0d6} size={16} />
    <MountainRange3D radius={165} height={36} baseColor={0x3c6248} peakColor={0x767c6a} mistColor={0xb8c2bc} seed={92} layers={2} />
    <Clouds3D count={14} radius={135} y={40} seed={93} />
    <Ground tex={sand(0xc9b089, 0x9a8258, 81)} size={320} rep={64} displace={0.16} />
    <GhatWall length={44} steps={3} pos={[-16, 0, -2]} rotY={Math.PI / 2} />
    <Water w={320} l={100} pos={[0, 0.05, -56]} color={0x286266} flow={[1, 0]} speed={1.2} scale={36} />
    <WoodenBoat pos={[-6, 0.08, -12]} rotY={0.2} scale={1.15} />
    <WoodenBoat pos={[7, 0.08, -18]} rotY={-0.15} scale={1.2} />
    <Weir length={30} height={1.05} width={2.3} pos={[0, 0, -2.6]} flow={0} />
    <StonePile pos={[-3.2, 0, 1.4]} seed={2} /><StonePile pos={[4.2, 0, 1.8]} seed={3} n={8} />
    <BullockCart pos={[-6.8, 0, 4.2]} rotY={1.1} />
    <BullockCart pos={[6.2, 0, 5.2]} rotY={-1.2} />
    <Rocks3D spots={[[-8, 0.1, -6, 0.65], [8, 0.1, -6, 0.7], [-2, 0.1, -5, 0.45]]} />
    <Palms spots={[[-12, 0.4, -8, 8], [12, 0.4, -8, 8.5], [-10, 0.4, 8, 7.5], [10, 0.4, 8, 8.2]]} seed={94} />
    <LushTrees spots={[[-14, 0.4, -3, 6], [14, 0.4, -3, 5.8]]} seed={95} />
    <Scaffold pos={[1.8, 0, -2.6]} /><Scaffold pos={[-5.2, 0, -2.6]} />
    <Crane pos={[-1.4, 0, -0.6]} t0={C.raallu - T0} />
    <Kiln pos={[3.6, 0, 2.8]} />
    <Puffs pos={[3.6, 1.6, 2.8]} color={0xb8b0a6} count={36} rate={7} life={4.5} spread={0.35} rise={0.55} size={0.75} grow={2.2} opacity={0.26} wind={[0.3, 0, -0.2]} />
    <Puffs pos={[5.0, 0.5, 3.1]} color={0xffffff} count={26} bursts={[C.sunnam - T0]} life={2.2} spread={0.7} rise={0.45} size={0.7} grow={2.2} opacity={0.52} />
    <Puffs pos={[-1.4, 0.2, -0.6]} color={0xcdb990} count={18} bursts={[C.raallu - T0]} life={1.5} spread={0.7} rise={0.24} size={0.5} grow={1.8} opacity={0.45} />
    <ActorNode actor={cotton} pos={[1.35, 0, 3.8]} rotY={-2.55} />
    {carriers.map((c, i) => <ActorNode key={i} actor={carrierActors[i]} update={(t, a) => { a.root.position.set(pathX(t, c), 0, 0.7 + c.lane * 0.95); a.root.rotation.y = Math.PI / 2; return null; }} />)}
    <ActorNode actor={hammerers[0]} pos={[-0.9, 0, 2.3]} rotY={2.5} />
    <ActorNode actor={hammerers[1]} pos={[-4.2, 0, 2.1]} rotY={0.4} />
    <Title3D text="1847" t0={C.y1847 - T0} t1={C.velalla - 0.1 - T0} pos={[0.0, 2.55, 1.5]} size={0.52} depth={0.14} color={0xf4e8ce} from={[0, 2.2, 0]} drop />
    <Title3D text="DOWLESWARAM" t0={C.dowleswaram - T0} t1={C.velalla + 0.1 - T0} pos={[0.0, 1.92, 1.5]} size={0.21} depth={0.06} color={0xf2c14e} metal={0.65} rough={0.32} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [45.35, [2.2, 2.6, 10.5]],
        [C.y1847, [0.8, 2.0, 8.2]],
        [C.start, [1.4, 2.0, 8.6]],
        [C.velalla, [0.0, 6.2, 14.5]],
        [C.raallu - 0.4, [-0.3, 2.2, 6.4]],
        [C.sunnam, [2.2, 2.0, 8.0]],
        [53.08, [2.4, 2.0, 8.2]]
      ]);
      const look = track(a, [
        [45.35, [0, 1.2, -0.5]],
        [C.y1847, [0.1, 1.8, 1.0]],
        [C.start, [0.4, 1.3, 1.0]],
        [C.velalla, [0, 0.9, -0.8]],
        [C.raallu - 0.4, [-1.1, 1.3, -0.4]],
        [C.sunnam, [3.2, 1.1, 2.6]],
        [53.08, [3.2, 1.1, 2.6]]
      ]);
      const sh = shake(a, C.raallu, 0.03, 0.35);
      return { pos: [pos[0] + sh[0], pos[1] + sh[1], pos[2]], look, fov: track(a, [[45.35, 42], [C.velalla, 46], [C.raallu - 0.4, 40], [53.08, 40]]) };
    }} />
  </>);
}

// ================================================================ S10 (53.08 - 57.42) Full 3D Colonial Council Chamber
function Coins({ t0, center = [0, 0.805, 0] }) {
  const mesh = useMemo(() => {
    const im = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.020, 0.020, 0.005, 20),
      new THREE.MeshPhysicalMaterial({ color: 0xd8a83a, metalness: 0.92, roughness: 0.25 }),
      28
    );
    im.castShadow = true;
    im.userData.p = Array.from({ length: 28 }, (_, i) => { const r = rng(i + 5); return [r(), r(), r(), r()]; });
    return im;
  }, []);
  const M = useMemo(() => new THREE.Matrix4(), []), Q = useMemo(() => new THREE.Quaternion(), []), E = useMemo(() => new THREE.Euler(), []), V = useMemo(() => new THREE.Vector3(), []), S = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  useLocal((t) => {
    mesh.userData.p.forEach((p, i) => {
      const born = t0 + p[0] * 0.45, u = t - born;
      if (u < 0) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); return; }
      const land = 0.30 + p[1] * 0.1;
      const k = Math.min(1, u / land);
      const tx = center[0] + (p[2] - 0.5) * 0.42, tz = center[2] + (p[3] - 0.5) * 0.26;
      const y = u < land
        ? center[1] + 0.24 * (1 - k * k)
        : center[1] + 0.003 + 0.008 * Math.abs(Math.sin((u - land) * 24)) * Math.exp(-(u - land) * 8) + Math.floor(i / 10) * 0.004;
      E.set(u < land ? u * 18 : 0, p[1] * 6, u < land ? u * 12 : 0);
      Q.setFromEuler(E); V.set(tx, y, tz); M.compose(V, Q, S); mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}

export function S10({ shot }) {
  const T0 = shot.start;
  const o1 = useActor('officer', 'officer', a => a.play('crossShake', -2.5), { seed: 2 });
  const o2 = useActor('officer', 'officer2', a => a.play('dismissWave', -0.4), { seed: 4 });
  const cotton = useActor('cotton', 'cotton', a => a.play('idle', -2).play('slam', C.kaniCotton - 0.25 - T0, { fade: 0.25 }), { seed: 9 });

  const table = useMemo(() => {
    const g = new THREE.Group();
    const wm = std({ ...repeat(wood(0x5c3620, 0x2c180c, 88, 3), 1, 1), roughness: 0.46 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.06, 0.92), wm); top.position.y = 0.77; top.castShadow = top.receiveShadow = true; g.add(top);
    for (const x of [-0.78, 0.78]) for (const z of [-0.38, 0.38]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.74, 0.07), wm);
      l.position.set(x, 0.37, z); l.castShadow = true; g.add(l);
    }
    const ledgerTex = canvasTex(512, 360, (c, w, h) => {
      c.fillStyle = '#cbb894'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#7a6344'; c.lineWidth = 3;
      for (let y = 45; y < h - 30; y += 30) { c.beginPath(); c.moveTo(30, y); c.lineTo(w - 30, y); c.stroke(); }
      c.fillStyle = '#8e2218'; c.font = 'bold 40px Georgia'; c.fillText('COST ESTIMATE: £50,000', 34, 85);
    });
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.005, 0.32), std({ map: ledgerTex, roughness: 0.92 }));
    paper.position.set(-0.26, 0.803, -0.05); paper.rotation.y = 0.08; g.add(paper);

    const mapTex = canvasTex(512, 360, (c, w, h) => {
      c.fillStyle = '#c8b692'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#255a78'; c.lineWidth = 14;
      c.beginPath(); c.moveTo(0, 110); c.bezierCurveTo(150, 155, 270, 70, 512, 215); c.stroke();
      c.strokeStyle = '#6e3b1e'; c.lineWidth = 8;
      c.beginPath(); c.moveTo(255, 45); c.lineTo(295, 215); c.stroke();
      c.fillStyle = '#3e2a1a'; c.font = 'bold italic 28px Georgia'; c.fillText('Godavery Anicut Plan', 36, 318);
    });
    const map = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.005, 0.46), std({ map: mapTex, roughness: 0.92 }));
    map.position.set(0.32, 0.803, 0.06); map.rotation.y = -0.06; g.add(map);

    const brass = new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.88, roughness: 0.28 });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.28, 16), brass); stand.position.set(-0.68, 0.94, -0.26); g.add(stand);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 16), std({ color: 0x1f6238, roughness: 0.35 })); shade.position.set(-0.68, 1.09, -0.26); g.add(shade);
    return g;
  }, []);

  const wallMapTex = useMemo(() => canvasTex(420, 520, (c, w, h) => {
    c.fillStyle = '#cab792'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#35667e'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(40, 140); c.quadraticCurveTo(210, 210, 380, 380); c.stroke();
    c.strokeStyle = '#5c4328'; c.lineWidth = 10; c.strokeRect(18, 18, w - 36, h - 36);
    c.fillStyle = '#3e2b18'; c.font = 'bold 26px Georgia'; c.fillText('MADRAS PRESIDENCY', 58, 72);
  }), []);

  return (<>
    <Env intensity={0.48} bg={0x769db8} />
    <hemisphereLight args={[0xfff0dc, 0x482e1a, 0.62]} />
    <Sun pos={[-2.2, 4.0, 2.8]} target={[0, 1.1, 0]} intensity={2.4} color={0xffe4bc} size={4.5} />
    <pointLight position={[1.4, 2.5, -1.0]} intensity={1.8} distance={8} color={0xffe2b8} />
    <pointLight position={[-1.2, 2.4, 1.8]} intensity={1.6} distance={8} color={0xffdfb2} />
    <Room
      w={4.8} d={4.6} h={3.35} front
      wall={plaster(0xd8ccb2, 0xae9c7b, 14)} wallRepeat={[2.5, 1.6]}
      floor={wood(0x684226, 0x3a2313, 95, 10)} floorRepeat={[3, 3]}
      skirting={0x422614} trim={0x4c2c18}
      window={{ wall: 'left', rect: [0.0, 1.75, 1.25, 1.75] }}
    />
    {/* Sunlit 3D Veranda & Palm Garden visible outside the colonial window */}
    <Palms spots={[[-4.2, 0, -1.5, 6.0], [-4.5, 0, 1.8, 5.5]]} seed={104} />
    <VillageWall length={8} h={1.8} pos={[-5.2, 0, 0]} rotY={Math.PI / 2} gate={false} color={0xe0cca4} seed={105} />
    {/* Teak wainscoting dado + full 3D bookshelves packed with ledgers on both sides & back */}
    <mesh position={[0, 0.52, -2.28]} receiveShadow><boxGeometry args={[4.7, 1.04, 0.04]} /><meshStandardMaterial {...repeat(wood(0x58341e, 0x2c180c, 92, 6), 3, 1)} roughness={0.55} /></mesh>
    <mesh position={[0, 0.52, 2.28]} receiveShadow><boxGeometry args={[4.7, 1.04, 0.04]} /><meshStandardMaterial {...repeat(wood(0x58341e, 0x2c180c, 92, 6), 3, 1)} roughness={0.55} /></mesh>
    <Bookshelf3D pos={[-1.45, 0, -2.05]} seed={11} />
    <Bookshelf3D pos={[ 1.45, 0, -2.05]} seed={12} />
    <Bookshelf3D pos={[-1.45, 0,  2.05]} rotY={Math.PI} seed={13} />
    <Bookshelf3D pos={[ 1.45, 0,  2.05]} rotY={Math.PI} seed={14} />
    <PictureFrame tex={wallMapTex} w={0.62} h={0.78} pos={[0, 1.88, -2.26]} gold />
    <PictureFrame tex={wallMapTex} w={0.62} h={0.78} pos={[0, 1.88, 2.26]} rot={[0, Math.PI, 0]} gold />
    <ActorNode actor={o1} pos={[-0.36, 0, -0.82]} rotY={0.14} />
    <ActorNode actor={o2} pos={[0.36, 0, -0.82]} rotY={-0.16} />
    <ActorNode actor={cotton} pos={[0.46, 0, 0.88]} rotY={Math.PI + 0.22} />
    <primitive object={table} />
    <Coins t0={C.dabbu - T0} center={[-0.22, 0.805, -0.02]} />
    <Title3D text="WASTE?" t0={C.waste - T0} t1={C.kaniCotton - 0.15 - T0} pos={[0.0, 1.86, -0.45]} size={0.19} depth={0.05} color={0xc8281e} rough={0.55} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [53.08, [-0.32, 1.56, 2.35]],
        [C.dabbu, [-0.26, 1.50, 2.10]],
        [55.65, [-0.24, 1.50, 2.12]],
        [C.kaniCotton, [-0.14, 1.55, -0.52]],
        [C.aagaledu + 0.25, [-0.10, 1.52, -0.44]],
        [57.42, [-0.08, 1.50, -0.40]]
      ]);
      const look = track(a, [
        [53.08, [0.02, 1.18, -0.72]],
        [C.dabbu, [-0.02, 1.12, -0.58]],
        [55.65, [0.0, 1.16, -0.66]],
        [C.kaniCotton, [0.42, 1.42, 0.86]],
        [57.42, [0.42, 1.40, 0.86]]
      ]);
      const sh = shake(a, C.aagaledu + 0.08, 0.025, 0.42);
      return { pos: [pos[0] + sh[0], pos[1] + sh[1], pos[2]], look, fov: track(a, [[53.08, 42], [55.65, 42], [C.kaniCotton, 42], [57.42, 40]]) };
    }} />
  </>);
}

// ================================================================ S11 (57.42 - 63.35) Full 3D 1852 Arched Anicut & Delta World
function CanalWater({ x0, x1, z, w = 2.8, t0, dur }) {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0x358288, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.94 }), []);
  const g = useMemo(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, w), mat); m.rotation.x = -Math.PI / 2; return m; }, []);
  const foam = useMemo(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 8), new THREE.MeshStandardMaterial({ color: 0xf4f8f6, roughness: 0.5, transparent: true, opacity: 0.88 }));
    m.scale.set(1.1, 0.32, w * 0.58); return m;
  }, []);
  useLocal((t) => {
    const k = clamp((t - t0) / dur); const e = 1 - Math.pow(1 - k, 2);
    const len = Math.max(0.01, Math.abs(x1 - x0) * e);
    g.scale.set(len, 1, 1); g.position.set(x0 + Math.sign(x1 - x0) * len / 2, -0.06, z); g.visible = t > t0;
    foam.position.set(x0 + Math.sign(x1 - x0) * len, -0.01, z); foam.visible = t > t0 && k < 1; foam.scale.x = 1.1 + 0.25 * Math.sin(t * 20);
  });
  return (<><primitive object={g} /><primitive object={foam} /></>);
}

export function S11({ shot }) {
  const T0 = shot.start;
  const flow = (t) => 0.35 + 0.65 * clamp((t + T0 - C.ready + 0.2) / 0.8);
  const f1 = useActor('farmer', 'farmer', a => a.play('idle', -2).play('cheer', C.polalloki - 0.25 - T0, { fade: 0.3 }), { seed: 3 });
  const f2 = useActor('farmer', 'farmer2', a => a.play('idle2', -3).play('cheer', C.polalloki + 0.05 - T0, { fade: 0.3 }), { seed: 6 });
  const w1 = useActor('woman', 'woman2', a => a.play('idle', -1).play('cheer', C.polalloki + 0.25 - T0, { fade: 0.3 }), { seed: 8 });

  return (<>
    <Env intensity={0.5} bg={0x82b2c8} sky={{ zenith: '#19548e', mid: '#5090c0', horizon: '#e3d5b6', clouds: 0.30, seed: 111 }} />
    <fog attach="fog" args={[0xb0c6cc, 75, 360]} />
    <hemisphereLight args={[0xe8f4ff, 0x566a30, 0.58]} />
    <Sun pos={[16, 20, 14]} target={[-8, 1, 0]} intensity={3.2} color={0xfff2da} size={28} />
    <MountainRange3D radius={190} height={42} baseColor={0x345e40} peakColor={0x6a7660} mistColor={0xb0c6cc} seed={112} layers={2} />
    <Clouds3D count={16} radius={160} y={48} seed={113} />
    <Ground tex={sand(0x768c48, 0x566c30, 141)} size={420} rep={100} y={-0.02} rough={0.96} />
    <Water w={32} l={180} pos={[0, 1.5, -91]} color={0x265e62} flow={[0, 1]} speed={1.2} scale={24} />
    <Water w={32} l={180} pos={[0, 0.08, 93]} color={0x2d6c70} flow={[0, 1]} speed={3.0} scale={24} />
    <Weir length={32} height={1.5} width={2.6} pos={[0, 0, 0]} flow={flow} arches />
    <WoodenBoat pos={[4, 1.54, -14]} rotY={0.25} scale={1.15} />
    <Rocks3D spots={[[-10, 0.1, 7, 0.7], [9, 0.1, 8, 0.75], [-6, 0.1, 11, 0.55]]} />
    <Puffs pos={[0, 0.25, 4.8]} color={0xffffff} count={65} rate={22} life={1.4} spread={12} rise={0.55} size={0.75} grow={1.5} opacity={0.25} wind={[0, 0.1, 0.8]} />
    <mesh position={[-42, -0.12, -5.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[52, 3.2]} />
      <meshStandardMaterial {...repeat(mud(0x5a4428, 0x3a2a16, 33), 18, 1)} roughness={1} />
    </mesh>
    <mesh position={[-42, 0.18, -7.25]} castShadow receiveShadow><boxGeometry args={[52, 0.5, 0.35]} /><meshStandardMaterial {...repeat(stoneBlocks(0xa79d8c, 0x6e665a, 0xbdb3a0, 5, 4, 2), 14, 0.5)} roughness={0.9} /></mesh>
    <mesh position={[-42, 0.18, -3.75]} castShadow receiveShadow><boxGeometry args={[52, 0.5, 0.35]} /><meshStandardMaterial {...repeat(stoneBlocks(0xa79d8c, 0x6e665a, 0xbdb3a0, 5, 4, 2), 14, 0.5)} roughness={0.9} /></mesh>
    <CanalWater x0={-16.5} x1={-66} z={-5.5} w={2.8} t0={C.neeru - 0.25 - T0} dur={C.polalloki + 1.0 - C.neeru} />
    <mesh position={[-16.8, 1.35, -5.5]} castShadow><boxGeometry args={[0.6, 2.7, 4.2]} /><meshStandardMaterial {...repeat(stoneBlocks(0xa79d8c, 0x6e665a, 0xbdb3a0, 5, 3, 2), 1, 1)} /></mesh>
    <Mandapam pos={[-20, 0, -10.5]} rotY={0.4} w={3.0} h={2.6} />
    <TiledHouse pos={[-35, 0, -12.5]} rotY={0.15} />
    <Hut pos={[-25, 0, 3.2]} r={1.8} />
    <Paddy x0={-62} x1={-19} z0={-14} z1={-7.8} step={0.38} growth={0.65} height={0.55} seed={5} />
    <Paddy x0={-62} x1={-19} z0={-3.2} z1={3.0} step={0.38} growth={0.65} height={0.55} seed={6} />
    <Palms spots={[[-22, 0, -16, 8], [-32, 0, 5, 8.8], [-44, 0, -17, 7.5], [20, 0, -12, 8], [22, 0, 9, 8.8]]} seed={90} />
    <LushTrees spots={[[-27, 0, -13, 5.8], [-38, 0, -14, 6.2], [-22, 0, 6, 5.4], [21, 0, -3, 6.0]]} seed={115} />
    <ActorNode actor={f1} pos={[-27.8, 0, -2.5]} rotY={-0.3} />
    <ActorNode actor={f2} pos={[-29.0, 0, -2.1]} rotY={0.2} />
    <ActorNode actor={w1} pos={[-30.2, 0, -2.6]} rotY={0.05} />
    <Title3D text="1852" t0={C.y1852 - T0} t1={C.neeru - 0.25 - T0} pos={[0, 4.6, 1.5]} size={0.85} depth={0.22} color={0xf4e8ce} from={[0, 2.5, 0]} drop />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [57.42, [8.5, 6.2, 18.0]],
        [C.ready, [4.5, 3.2, 11.2]],
        [C.neeru, [-18.5, 2.8, 1.8]],
        [C.canals, [-23.5, 2.4, 1.2]],
        [C.polalloki, [-28.8, 1.95, 2.6]],
        [63.35, [-29.2, 1.9, 2.8]]
      ]);
      const look = track(a, [
        [57.42, [0, 2.2, 0]],
        [C.ready, [0, 1.8, 1.2]],
        [C.neeru, [-24.5, 0.2, -5.5]],
        [C.canals, [-30.0, 0.4, -5.0]],
        [C.polalloki, [-29.0, 1.15, -3.2]],
        [63.35, [-29.0, 1.18, -3.2]]
      ]);
      return { pos, look, fov: track(a, [[57.42, 44], [C.ready, 42], [C.neeru, 42], [63.35, 40]]) };
    }} />
  </>);
}

// ================================================================ S12 (63.35 - 70.18) Full 3D Lush Godavari Delta (10 Lakh Acres)
function Patchwork({ size = 700, y = -0.05 }) {
  const m = useMemo(() => {
    const tex = canvasTex(1024, 1024, (c, w, h) => {
      const r = rng(5);
      for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) {
        c.fillStyle = `hsl(${92 + r() * 20}, ${52 + r() * 18}%, ${24 + r() * 13}%)`;
        c.fillRect(i * w / 24, j * h / 24, w / 24, h / 24);
      }
      c.strokeStyle = '#387076'; c.lineWidth = 7;
      for (let i = 0; i < 24; i += 3) { c.beginPath(); c.moveTo(i * w / 24, 0); c.lineTo(i * w / 24 + 35, h); c.stroke(); }
      c.strokeStyle = '#625432'; c.lineWidth = 2;
      for (let i = 0; i <= 24; i++) { c.beginPath(); c.moveTo(0, i * h / 24); c.lineTo(w, i * h / 24); c.stroke(); }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), std({ map: tex, roughness: 0.95 }));
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.receiveShadow = true;
    return mesh;
  }, []);
  return <primitive object={m} />;
}

export function S12({ shot }) {
  const T0 = shot.start;
  const grow = (t, delay, rnd) => {
    const a = t + T0;
    return spring(Math.max(0, a - C.pachani - delay - rnd * 0.15) / 0.85) * (0.25 + 0.75 * smooth((a - C.pachani - delay) / 1.4));
  };
  const crackMat = useMemo(() => std({ ...repeat(crackedEarth(0xc08a56, 0x5e3a22, 9), 28, 28), transparent: true, roughness: 1 }), []);
  useLocal((t) => { crackMat.opacity = 1 - smooth((t + T0 - C.pachani + 0.35) / 1.15); });

  const p1 = useActor('farmer', 'farmer', a => a.play('lookSky', -2).play('plant', C.pachani + 0.5 - T0, { fade: 0.55 }), { seed: 2 });
  const p2 = useActor('woman', 'woman2', a => a.play('idle', -2).play('plant', C.pachani + 0.8 - T0, { fade: 0.55, offset: 1.1 }), { seed: 4 });
  const p3 = useActor('farmer', 'farmer2', a => a.play('plant', -1, { offset: 0.5 }), { seed: 5 });

  return (<>
    <Env intensity={0.5} bg={0x80b2c8} sky={{ zenith: '#18548e', mid: '#5092c2', horizon: '#e2d6b6', clouds: 0.30, seed: 121 }} />
    <fog attach="fog" args={[0xb0c6ca, 100, 480]} />
    <hemisphereLight args={[0xe8f4ff, 0x486026, 0.58]} />
    <Sun pos={[14, 18, 12]} target={[0, 0, -4]} intensity={3.2} color={0xfff2da} size={18} />
    <MountainRange3D radius={260} height={54} baseColor={0x345f40} peakColor={0x6d7762} mistColor={0xb0c6ca} seed={122} layers={2} />
    <Clouds3D count={16} radius={220} y={62} seed={123} />
    <Patchwork />
    <Ground tex={mud(0x7c6442, 0x524028, 21)} size={42} rep={12} y={-0.01} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} material={crackMat}><planeGeometry args={[42, 42]} /></mesh>
    <Water w={2.4} l={42} pos={[-4.5, 0.01, 0]} color={0x348086} flow={[0, -1]} speed={2} scale={4} />
    {/* 3D Earthen Paddy Bunds & Village Houses along the delta */}
    <mesh position={[-3.2, 0.14, -6]} receiveShadow castShadow><boxGeometry args={[0.35, 0.28, 36]} /><meshStandardMaterial color={0x68723a} roughness={0.95} /></mesh>
    <mesh position={[-5.8, 0.14, -6]} receiveShadow castShadow><boxGeometry args={[0.35, 0.28, 36]} /><meshStandardMaterial color={0x68723a} roughness={0.95} /></mesh>
    <TiledHouse pos={[-12, 0, -24]} rotY={0.3} />
    <TiledHouse pos={[14, 0, -28]} rotY={-0.35} />
    <Hut pos={[9, 0, -18]} r={1.8} />
    <BullockCart pos={[-8, 0, -16]} rotY={0.4} />
    <Paddy x0={-3.0} x1={16} z0={-18} z1={8} step={0.35} origin={[-4.5, 0]} waveSpeed={16} growth={grow} height={0.64} seed={9} />
    <Paddy x0={-18} x1={-6.0} z0={-18} z1={8} step={0.38} origin={[-4.5, 0]} waveSpeed={16} growth={grow} height={0.62} seed={10} />
    <Palms spots={[[-10, 0, -16, 8], [5, 0, -20, 8.8], [16, 0, -12, 8], [-18, 0, 2, 8], [22, 0, -26, 9], [-28, 0, -32, 9]]} seed={120} />
    <LushTrees spots={[[-15, 0, -22, 6], [11, 0, -24, 6.4], [-22, 0, -14, 5.8], [20, 0, -18, 6.2]]} seed={125} />
    <ActorNode actor={p1} pos={[0.35, 0, 1.4]} rotY={-0.25} />
    <ActorNode actor={p2} pos={[-1.25, 0, 0.5]} rotY={0.45} />
    <ActorNode actor={p3} pos={[1.85, 0, -1.5]} rotY={-0.65} />
    <Title3D text="10 LAKH" t0={C.lakh10 - T0} pos={[0, 8.4, -7]} rot={[-0.28, 0, 0]} size={0.95} depth={0.24} color={0xf2c14e} metal={0.65} rough={0.3} from={[0, -2.5, 0]} />
    <Title3D text="ACRES" t0={C.lakh10 + 0.22 - T0} pos={[0, 7.1, -6.7]} rot={[-0.28, 0, 0]} size={0.82} depth={0.20} color={0xf6eed8} rough={0.45} from={[0, -2.5, 0]} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [63.35, [1.8, 1.25, 5.8]],
        [C.pachani, [1.3, 1.05, 4.8]],
        [C.ippudu, [0.8, 3.4, 8.8]],
        [C.lakh10, [0, 13.5, 19.5]],
        [70.18, [0, 15.0, 21.5]]
      ]);
      const look = track(a, [
        [63.35, [0.1, 0.7, 0.2]],
        [C.pachani, [0.0, 0.65, 0.0]],
        [C.ippudu, [0, 0.8, -2.5]],
        [C.lakh10, [0, 5.2, -9.5]],
        [70.18, [0, 5.4, -10.5]]
      ]);
      return { pos, look, fov: track(a, [[63.35, 40], [C.lakh10, 48], [70.18, 50]]), far: 900 };
    }} />
  </>);
}

// ================================================================ S13 (70.18 - 74.30) Full 3D Harvest Valley & Golden Rice Bowl
export function S13({ shot }) {
  const T0 = shot.start;
  const bowl = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      pts.push(new THREE.Vector2(0.4 + 2.35 * Math.sin(u * Math.PI / 2), -Math.cos(u * Math.PI / 2) * 1.45 + 1.45));
    }
    pts.push(new THREE.Vector2(2.75, 1.48)); pts.push(new THREE.Vector2(2.65, 1.45));
    const m = new THREE.Mesh(
      new THREE.LatheGeometry(pts, 64),
      new THREE.MeshPhysicalMaterial({ color: 0xc8922e, metalness: 0.92, roughness: 0.24, clearcoat: 0.45, side: THREE.DoubleSide })
    );
    m.castShadow = true; m.receiveShadow = true;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 0.38, 48), m.material);
    base.position.y = -0.19; m.add(base);
    return m;
  }, []);

  const rice = useMemo(() => {
    const g = new THREE.SphereGeometry(2.52, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = g.attributes.position; const n = fbm(64, 8, 3, 4);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const ix = Math.min(63, Math.max(0, Math.floor((x / 5.1 + 0.5) * 63)));
      const iz = Math.min(63, Math.max(0, Math.floor((z / 5.1 + 0.5) * 63)));
      p.setY(i, p.getY(i) * 0.55 + (n[iz * 64 + ix] - 0.5) * 0.11);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xf6f0e4, roughness: 0.58, sheen: 0.5, sheenColor: new THREE.Color(0xffffff) }));
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }, []);

  useLocal((t) => {
    const a = t + T0;
    const k = popIn(a, 70.25, 0.85);
    bowl.position.set(0, -1.8 * (1 - k) + 0.25, 0);
    bowl.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * k));
    bowl.rotation.y = a * 0.14;
    const r = popIn(a, C.delta, 0.78);
    rice.scale.setScalar(Math.max(0.001, r));
    rice.position.set(0, bowl.position.y + 1.42 * bowl.scale.y, 0);
    rice.visible = a > C.delta;
  });

  return (<>
    <Env intensity={0.5} bg={0xc49c6e} sky={{ zenith: '#2c5a8a', mid: '#8e8878', horizon: '#edb876', clouds: 0.32, seed: 131 }} />
    <fog attach="fog" args={[0xd4b288, 70, 380]} />
    <hemisphereLight args={[0xffe6c4, 0x4a5a28, 0.58]} />
    <Sun pos={[-16, 10, 10]} target={[0, 1.5, 0]} intensity={3.2} color={0xffd498} size={10} />
    <MountainRange3D radius={240} height={46} baseColor={0x585e42} peakColor={0x8a7d60} mistColor={0xd4b288} seed={132} layers={2} />
    <Clouds3D count={14} radius={200} y={54} color={0xf5dec0} seed={133} />
    <Patchwork />
    <Paddy x0={-14} x1={14} z0={-14} z1={14} step={0.42} growth={1} height={0.74} seed={13} golden={0.55} />
    <Mandapam pos={[-12, 0, -18]} rotY={0.4} w={3.0} h={2.8} />
    <TiledHouse pos={[11, 0, -19]} rotY={-0.45} />
    <Hut pos={[-16, 0, -10]} r={1.8} />
    <BullockCart pos={[9, 0, -12]} rotY={-0.6} />
    <LushTrees spots={[[-15, 0, -15, 6.2], [15, 0, -16, 6.0], [-18, 0, 5, 5.8]]} seed={134} autumn />
    <primitive object={bowl} />
    <primitive object={rice} />
    <Fall from={[0, 6.8, 0]} count={150} t0={C.delta - T0} t1={C.riceBowl + 0.9 - T0} spread={2.6} size={0.034} color={0xfaf5eb} geo="grain" floor={1.8} seed={21} />
    <Palms spots={[[-14, 0, -12, 8], [14, 0, -15, 9], [-18, 0, 10, 8], [18, 0, 13, 8]]} seed={150} />
    <Title3D text="RICE BOWL" t0={C.riceBowl - T0} pos={[0, 5.25, 0.4]} size={0.54} depth={0.18} color={0xf6eed8} rough={0.45} from={[0, -1.6, 0]} />
    <Title3D text="OF ANDHRA PRADESH" t0={C.riceBowl + 0.45 - T0} pos={[0, 4.52, 0.5]} size={0.22} depth={0.08} color={0xf2c14e} metal={0.65} rough={0.3} from={[0, -1.2, 0]} />
    <Cam fn={t => {
      const a = t + T0;
      const ang = 0.24 + (a - 70.18) * 0.06;
      const rad = track(a, [[70.18, 16.5], [C.delta, 15.2], [C.riceBowl, 14.8], [74.30, 14.4]]);
      const hgt = track(a, [[70.18, 6.2], [C.riceBowl, 4.8], [74.30, 4.9]]);
      return { pos: [Math.sin(ang) * rad, hgt, Math.cos(ang) * rad], look: [0, track(a, [[70.18, 1.8], [C.riceBowl, 3.1], [74.30, 3.1]]), 0], fov: 44 };
    }} />
  </>);
}

// ================================================================ S14 (74.30 - 79.45) Full 3D Heritage Cotton Museum Hall
function Theodolite({ pos }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const brass = new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.92, roughness: 0.25 });
    const wd = std({ color: 0x6a4426, roughness: 0.6 });
    for (let i = 0; i < 3; i++) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.58, 8), wd);
      const a = i / 3 * Math.PI * 2;
      l.position.set(Math.cos(a) * 0.1, 0.28, Math.sin(a) * 0.1);
      l.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
      grp.add(l);
    }
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.04, 24), brass); head.position.y = 0.58; grp.add(head);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.28, 24), brass); tube.rotation.z = Math.PI / 2; tube.position.y = 0.66; grp.add(tube);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.008, 8, 24, Math.PI), brass); arc.position.y = 0.62; grp.add(arc);
    grp.traverse(o => { o.castShadow = true; });
    grp.position.fromArray(pos); return grp;
  }, []);
  return <primitive object={g} />;
}

function GlassCase({ pos, w = 1.05, d = 0.58, h = 0.68 }) {
  return (<group position={pos}>
    <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
      <boxGeometry args={[w + 0.08, 0.88, d + 0.08]} />
      <meshStandardMaterial {...repeat(wood(0x7c502e, 0x422815, 99, 3), 1, 1)} roughness={0.45} />
    </mesh>
    <mesh position={[0, 0.88 + h / 2, 0]}>
      <boxGeometry args={[w, h, d]} />
      <meshPhysicalMaterial color={0xdff0f8} roughness={0.05} transparent opacity={0.18} clearcoat={1} />
    </mesh>
  </group>);
}

export function S14({ shot }) {
  const T0 = shot.start;
  const dad = useActor('farmer', 'farmer2', a => a.play('guideChild', -1), { seed: 3 });
  const kid = useActor('child', 'child', a => a.play('idle', -1).play('childPoint', C.model - 0.15 - T0, { fade: 0.4 }), { seed: 5 });
  const portraitActor = useActor('cotton', 'cotton', a => a.play('idle', 0));
  const portrait = usePortrait(portraitActor, { camPos: [0.15, 1.63, 1.3], look: [0, 1.56, 0], fov: 24, bg: 0x9c886c, pose: 1.5 });
  const sep = useMemo(() => sepiaMaterial(portrait, 0.82), []);

  return (<>
    <Env intensity={0.48} bg={0x769db8} />
    <hemisphereLight args={[0xf8f4ec, 0x4a3e30, 0.62]} />
    <Sun pos={[3.5, 5.5, 4.5]} target={[0, 1.0, -1.0]} intensity={2.2} color={0xfff2e0} size={5.5} />
    <Spot pos={[-1.2, 3.1, 0.5]} target={[-1.25, 1.0, -1.05]} color={0xfff0d8} fn={t => 1.5 + 3.2 * popIn(t + T0, C.tools - 0.3, 0.6)} />
    <Spot pos={[1.1, 3.1, 0.5]} target={[1.05, 0.9, -0.85]} color={0xfff0d8} fn={t => 1.5 + 2.8 * popIn(t + T0, C.model - 0.3, 0.6)} />
    <Room
      w={5.8} d={5.2} h={3.55}
      wall={plaster(0xe4decb, 0xbab199, 31)} wallRepeat={[2.8, 1.6]}
      floor={tiles(0xc8bba2, 0x988a70, 41, 4)} floorRepeat={[3, 3]}
      skirting={0x3e2818} trim={0x4e321d} beams
      window={{ wall: 'left', rect: [0.0, 1.8, 1.2, 1.7] }}
      niches={[
        { x: -1.65, y: 1.95, w: 0.85, h: 1.15, backColor: 0x7c4e36 },
        { x: 1.65, y: 1.95, w: 0.85, h: 1.15, backColor: 0x7c4e36 }
      ]}
    />
    {/* 3D Garden outside museum window */}
    <Palms spots={[[-4.8, 0, -1, 6.2], [-4.6, 0, 1.8, 5.5]]} seed={144} />
    {/* Classical museum colonnade pillars + archival bookshelves */}
    {[-2.1, -0.75, 0.75, 2.1].map((px, idx) => (
      <mesh key={idx} position={[px, 1.77, -2.42]} castShadow receiveShadow>
        <cylinderGeometry args={[0.09, 0.11, 3.55, 16]} />
        <meshStandardMaterial color={0xd4c8b2} roughness={0.75} />
      </mesh>
    ))}
    <Bookshelf3D pos={[2.45, 0, -1.6]} rotY={-Math.PI / 2} w={1.25} h={2.2} seed={42} />
    <mesh position={[0, 0.48, -2.57]} receiveShadow><boxGeometry args={[5.7, 0.96, 0.03]} /><meshStandardMaterial {...repeat(wood(0x58341e, 0x2a160c, 102, 6), 3, 1)} roughness={0.5} /></mesh>
    <mesh position={[0, 2.92, -2.55]} castShadow><boxGeometry args={[2.9, 0.46, 0.05]} /><meshStandardMaterial color={0x2e1c10} roughness={0.55} /></mesh>
    <PictureFrame material={sep} w={0.72} h={0.92} pos={[0, 2.02, -2.54]} />
    <Title3D text="COTTON MUSEUM" t0={C.museum - T0} pos={[0, 2.98, -2.50]} size={0.16} depth={0.03} color={0xe6b84c} metal={0.85} rough={0.28} from={[0, 0.15, 0]} />
    <Title3D text="DOWLESWARAM" t0={C.museum + 0.3 - T0} pos={[0, 2.78, -2.50]} size={0.095} depth={0.02} color={0xf2ead6} rough={0.5} from={[0, 0.15, 0]} />
    <GlassCase pos={[-1.25, 0, -1.05]} />
    <Theodolite pos={[-1.42, 0.88, -1.05]} />
    <mesh position={[-1.02, 0.91, -1.02]} castShadow><cylinderGeometry args={[0.065, 0.065, 0.03, 32]} /><meshPhysicalMaterial color={0xc8962e} metalness={0.92} roughness={0.25} /></mesh>
    <mesh position={[1.05, 0.39, -0.85]} castShadow receiveShadow>
      <boxGeometry args={[1.45, 0.78, 0.92]} />
      <meshStandardMaterial {...repeat(wood(0x7c502e, 0x422815, 99, 3), 1, 1)} roughness={0.45} />
    </mesh>
    <mesh position={[1.05, 0.79, -0.85]} receiveShadow><boxGeometry args={[1.38, 0.03, 0.85]} /><meshStandardMaterial color={0x4b6e35} roughness={0.9} /></mesh>
    <group position={[1.05, 0.81, -0.85]} scale={0.036}>
      <Weir length={34} height={1.6} width={2.8} flow={1} arches />
      <Water w={34} l={10} pos={[0, 1.5, -6.5]} color={0x246268} flow={[0, 1]} speed={1} scale={3} />
      <Water w={34} l={10} pos={[0, 0.2, 8.5]} color={0x2e767c} flow={[0, 1]} speed={2} scale={3} />
    </group>
    <ActorNode actor={dad} pos={[1.32, 0, -1.62]} rotY={-0.24} />
    <ActorNode actor={kid} pos={[0.78, 0, -1.52]} rotY={0.14} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [74.30, [0, 1.68, 3.85]],
        [75.60, [0, 1.65, 3.45]],
        [C.tools, [-0.82, 1.62, 1.05]],
        [C.model, [1.02, 1.42, 1.38]],
        [78.40, [1.04, 1.38, 1.50]],
        [79.45, [1.05, 1.38, 1.52]]
      ]);
      const look = track(a, [
        [74.30, [0, 2.05, -2.5]],
        [75.60, [0, 1.98, -2.5]],
        [C.tools, [-1.28, 1.18, -1.05]],
        [C.model, [1.05, 1.02, -1.15]],
        [78.40, [1.05, 1.06, -1.25]],
        [79.45, [1.05, 1.06, -1.25]]
      ]);
      return { pos, look, fov: track(a, [[74.30, 44], [C.tools, 38], [C.model, 38], [79.45, 39]]) };
    }} />
  </>);
}

// ================================================================ S15 (79.45 - 82.68) Full 3D Andhra Village Square ("Cotton Dora" Monument)
export function S15({ shot }) {
  const T0 = shot.start;
  const statue = useActor('cotton', 'statue', a => a.play('handsBack', 3.0), { seed: 0 });
  const f1 = useActor('farmer', 'farmer', a => a.play('garland', C.raithulu - 0.35 - T0, { fade: 0.3 }), { seed: 2 });
  const f2 = useActor('farmer', 'farmer2', a => a.play('namaste', -0.6), { seed: 4 });
  const w1 = useActor('woman', 'woman', a => a.play('namaste', -1.2), { seed: 6 });
  const garl = useMemo(() => {
    const m = new THREE.Mesh(garlandGeometry(0.32, 0.34, 38, 0.024), marigoldMat());
    m.castShadow = true; return m;
  }, []);
  useMemo(() => { statue.attach('chest', garl, [0, 0.24, 0.095], [0.22, 0, 0]); }, []);

  return (<>
    <Env intensity={0.5} bg={0xc49c6e} sky={{ zenith: '#255282', mid: '#888076', horizon: '#edb878', clouds: 0.30, seed: 151 }} />
    <fog attach="fog" args={[0xcab290, 50, 260]} />
    <hemisphereLight args={[0xffe8cc, 0x5a4a30, 0.6]} />
    <Sun pos={[-7, 9, 9]} target={[0, 1.5, 0]} intensity={3.3} color={0xffd8a4} size={10} />
    <MountainRange3D radius={150} height={32} baseColor={0x4e5e44} peakColor={0x82765d} mistColor={0xcab290} seed={152} layers={2} />
    <Clouds3D count={12} radius={125} y={36} color={0xf5ddc0} seed={155} />
    <Ground tex={tiles(0x9a7852, 0x6e5236, 131, 14)} size={120} rep={28} />
    <VillageWall length={26} h={1.65} pos={[0, 0, -7.2]} color={0xdfc89e} seed={153} />
    <Mandapam pos={[0, 0, -11.5]} w={3.4} h={3.0} />
    <TiledHouse pos={[-6.2, 0, -10.5]} rotY={0.35} />
    <TiledHouse pos={[6.2, 0, -10.5]} rotY={-0.35} />
    <Well3D pos={[-3.6, 0, -4.5]} />
    <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.25, 1.16, 1.25]} />
      <meshStandardMaterial {...repeat(stoneBlocks(0xc8beac, 0x928876, 0xdcd4c4, 7, 3, 2), 1, 1)} roughness={0.82} />
    </mesh>
    <mesh position={[0, 1.20, 0]} castShadow receiveShadow><boxGeometry args={[1.40, 0.08, 1.40]} /><meshStandardMaterial color={0xd8cfc0} roughness={0.7} /></mesh>
    <mesh position={[0, 0.68, 0.635]}><boxGeometry args={[0.64, 0.28, 0.02]} /><meshPhysicalMaterial color={0xb8892e} metalness={0.85} roughness={0.32} /></mesh>
    <ActorNode actor={statue} pos={[0, 1.24, 0]} rotY={0} update={() => ({ yaw: 0, pitch: -0.04 })} />
    <ActorNode actor={f1} pos={[0.42, 0, 1.12]} rotY={Math.PI + 0.32} />
    <ActorNode actor={f2} pos={[-0.64, 0, 1.48]} rotY={Math.PI * 0.86} />
    <ActorNode actor={w1} pos={[0.66, 0, 1.62]} rotY={-Math.PI * 0.86} />
    <Hut pos={[-5.2, 0, -14.5]} seed={8} /><Hut pos={[5.4, 0, -14.5]} seed={9} r={1.8} />
    <Palms spots={[[-6.5, 0, -5, 8], [6.5, 0, -4.5, 8.2], [-3.5, 0, -12, 9], [4, 0, -13, 9]]} seed={170} />
    <LushTrees spots={[[-9, 0, -7, 6.0], [9, 0, -7, 6.2], [-4.5, 0, -9, 5.5], [4.5, 0, -9, 5.5]]} seed={171} />
    <Fall from={[0, 4.4, 0.4]} count={130} t0={C.cottonDora - 0.2 - T0} t1={82.65 - T0} spread={2.8} geo="petal" size={0.028} floor={0.01} seed={44} />
    <Title3D text="COTTON DORA" t0={C.cottonDora - 0.15 - T0} pos={[0, 3.42, 0.15]} size={0.175} depth={0.07} color={0xf2c14e} metal={0.75} rough={0.28} from={[0, -0.8, 0]} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [79.45, [0.45, 1.55, 5.3]],
        [C.cottonDora - 0.2, [0.0, 1.35, 4.9]],
        [82.68, [-0.15, 1.28, 4.75]]
      ]);
      const look = track(a, [
        [79.45, [0, 1.65, 0.3]],
        [C.cottonDora, [0, 1.95, 0.1]],
        [82.68, [0, 2.00, 0.1]]
      ]);
      return { pos, look, fov: 43 };
    }} />
  </>);
}

// ================================================================ S16 (82.68 - 87.95) Full 3D Village Home Dining Room
function MatAndLeaf({ pos, rot = 0 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const matMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.01, 0.56), std({ color: 0xc29b5e, roughness: 0.92 }));
    matMesh.position.set(0, 0.005, -0.35); matMesh.receiveShadow = true; grp.add(matMesh);

    const sh = new THREE.Shape();
    sh.moveTo(-0.30, 0);
    sh.bezierCurveTo(-0.24, 0.19, 0.24, 0.19, 0.32, 0.02);
    sh.bezierCurveTo(0.24, -0.17, -0.24, -0.17, -0.30, 0);
    const geo = new THREE.ShapeGeometry(sh, 24); geo.rotateX(-Math.PI / 2);
    const tex = canvasTex(256, 128, (c, w, h) => {
      c.fillStyle = '#3b862b'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(195,238,155,0.34)'; c.lineWidth = 2;
      for (let i = 0; i < 36; i++) {
        c.beginPath(); c.moveTo(i * w / 36, h / 2); c.lineTo(i * w / 36 + 18, 0);
        c.moveTo(i * w / 36, h / 2); c.lineTo(i * w / 36 + 18, h); c.stroke();
      }
      c.fillStyle = '#96c266'; c.fillRect(0, h / 2 - 2, w, 4);
    });
    const uv = geo.attributes.uv; const p = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.64 + 0.5, p.getZ(i) / 0.38 + 0.5);
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.36, clearcoat: 0.55, side: THREE.DoubleSide }));
    m.position.y = 0.012; m.receiveShadow = true; grp.add(m);

    const riceG = new THREE.SphereGeometry(0.088, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const rp = riceG.attributes.position; const r = rng(3);
    for (let i = 0; i < rp.count; i++) rp.setY(i, rp.getY(i) * 0.6 + (r() - 0.5) * 0.006);
    riceG.computeVertexNormals();
    const rice = new THREE.Mesh(riceG, new THREE.MeshPhysicalMaterial({ color: 0xfaf6ec, roughness: 0.52, sheen: 0.55 }));
    rice.position.set(0.02, 0.014, 0); rice.castShadow = true; grp.add(rice);

    const dal = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xdea01e, roughness: 0.3, clearcoat: 0.9 }));
    dal.scale.y = 0.4; dal.position.set(0.16, 0.014, -0.04); grp.add(dal);
    const pickle = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), std({ color: 0xa62814, roughness: 0.42 }));
    pickle.scale.y = 0.5; pickle.position.set(-0.17, 0.016, 0.05); grp.add(pickle);

    grp.position.fromArray(pos); grp.rotation.y = rot;
    return grp;
  }, []);
  return <primitive object={g} />;
}

export function S16({ shot }) {
  const T0 = shot.start;
  const dad = useActor('farmer', 'farmer', a => a.play('eat', -1.2), { seed: 2 });
  const kid = useActor('child', 'child', a => a.play('eat', -0.4), { seed: 4 });
  const mom = useActor('woman', 'woman', a => a.play('sitCross', -1), { seed: 6 });
  const portraitActor = useActor('cotton', 'cotton', a => a.play('idle', 0));
  const portrait = usePortrait(portraitActor, { camPos: [0.16, 1.62, 1.25], look: [0, 1.57, 0], fov: 23, bg: 0x9c886c, pose: 1.2 });
  const sep = useMemo(() => sepiaMaterial(portrait, 0.80), []);
  const glow = useMemo(() => ({ l: null }), []);
  useLocal((t) => { if (glow.l) glow.l.intensity = 0.35 + 0.75 * popIn(t + T0, C.kastam - 0.3, 0.8); });
  const garl = useMemo(() => {
    const m = new THREE.Mesh(garlandGeometry(0.56, 0.42, 44, 0.022), marigoldMat());
    m.position.set(0, 2.02, -1.40); m.castShadow = true; return m;
  }, []);

  return (<>
    <Env intensity={0.32} bg={0x4f6880} />
    <hemisphereLight args={[0xffe6c4, 0x562816, 0.42]} />
    <Sun pos={[-4.8, 3.4, 1.5]} target={[0.2, 0.4, 0]} intensity={2.3} color={0xffd59e} size={3.5} />
    <pointLight position={[0.8, 2.2, 1.5]} intensity={1.0} distance={7} color={0xffe2b8} />
    <pointLight ref={o => (glow.l = o)} position={[0, 1.75, -0.95]} intensity={0.45} distance={2.6} color={0xffb25c} />
    <Room
      w={3.8} d={3.0} h={2.85}
      wall={plaster(0xe8d6ae, 0xbe9e66, 5)} wallRepeat={[2.4, 1.6]}
      floor={tiles(0x883928, 0x5c2418, 23, 5)} floorRepeat={[2.2, 2.2]}
      niches={[{ x: -1.15, y: 1.52, w: 0.36, h: 0.54 }, { x: 1.15, y: 1.52, w: 0.36, h: 0.54 }]}
      window={{ wall: 'left', rect: [0.38, 1.5, 0.88, 1.0] }}
    />
    {/* 3D Courtyard outside window */}
    <VillageWall length={8} h={1.6} pos={[-4.5, 0, 0]} rotY={Math.PI / 2} gate={false} color={0xdcc7a0} seed={162} />
    <Palms spots={[[-4.0, 0, -1, 5.5]]} seed={163} />
    <PictureFrame material={sep} w={0.48} h={0.62} pos={[0, 1.74, -1.43]} />
    <primitive object={garl} />
    <mesh position={[0, 1.20, -1.37]} castShadow><boxGeometry args={[0.68, 0.05, 0.22]} /><meshStandardMaterial {...repeat(wood(0x6b4426, 0x3a2213, 21, 3), 1, 1)} /></mesh>
    <Diya pos={[0, 1.31, -1.35]} scale={0.95} lit={1} />
    <Diya pos={[-1.15, 1.33, -1.46]} scale={0.7} lit={1} light={false} />
    <Diya pos={[1.15, 1.33, -1.46]} scale={0.7} lit={1} light={false} />
    <ActorNode actor={dad} pos={[-0.48, 0, 0.12]} rotY={0.48} />
    <ActorNode actor={kid} pos={[0.48, 0, 0.16]} rotY={-0.48} />
    <ActorNode actor={mom} pos={[0.02, 0, -0.58]} rotY={0.0} />
    <MatAndLeaf pos={[-0.29, 0, 0.42]} rot={0.48} />
    <MatAndLeaf pos={[0.31, 0, 0.44]} rot={-0.48} />
    <MatAndLeaf pos={[0.02, 0, -0.18]} rot={0.02} />
    <Puffs pos={[-0.28, 0.08, 0.42]} color={0xffffff} count={18} rate={4.5} life={2.8} spread={0.035} rise={0.12} size={0.055} grow={2.8} opacity={0.16} />
    <Puffs pos={[0.32, 0.08, 0.44]} color={0xffffff} count={18} rate={4.5} life={2.8} spread={0.035} rise={0.12} size={0.055} grow={2.8} opacity={0.16} seed={9} />
    <Motes count={120} box={[2.8, 1.8, 2.2]} center={[-0.3, 1.2, 0]} size={0.003} opacity={0.45} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [82.68, [0.05, 1.32, 2.35]],
        [C.annam + 0.2, [-0.08, 0.82, 1.55]],
        [C.aaAnnam, [-0.04, 1.15, 1.35]],
        [C.kastam, [0.0, 1.62, 0.85]],
        [87.95, [0.0, 1.68, 0.62]]
      ]);
      const look = track(a, [
        [82.68, [0, 0.62, -0.15]],
        [C.annam + 0.2, [-0.18, 0.32, 0.25]],
        [C.aaAnnam, [0.0, 0.95, -0.65]],
        [C.kastam, [0, 1.68, -1.43]],
        [87.95, [0, 1.72, -1.43]]
      ]);
      return { pos, look, fov: track(a, [[82.68, 42], [C.annam + 0.2, 39], [C.kastam, 36], [87.95, 33]]) };
    }} />
  </>);
}
