// Shots 1-8 with Full 3D World Backgrounds:
// S1-S2: Detailed 3D Andhra Heritage Pooja Room + Sunlit 3D Courtyard outside window
// S3: Full 3D Parched Village World (tiled houses, huts, dry stone well, bullock cart, dead trees, Eastern Ghats)
// S4: Full 3D Godavari River Valley World (layered mountains, clouds, boats, temple mandapam, groves, ghats)
// S5: Full 3D Dry Farmland & Village World
// S6: Full 3D Riverside Survey Trail (boats, groves, ghat, village across river, mountains)
// S7: Full 3D Riverbed Sandbar World (boulders, moored boat, stone mandapam, mountains)
// S8: Full 3D Ancient Kallanai Chola Stone Weir World (mandapam, boulders, lush groves, mountains)
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { C } from '../cues.js';
import {
  Env, Sun, Cam, ActorNode, useActor, Title3D, Diya, PictureFrame,
  usePortrait, sepiaMaterial, garlandGeometry, marigoldMat, Motes, useLocal, shake
} from '../props.jsx';
import {
  Room, VillageWall, GhatWall, MountainRange3D, Clouds3D, LushTrees, Rocks3D,
  WoodenBoat, TiledHouse, Mandapam, BullockCart, Well3D, Ground, Water, Weir,
  Hut, Palms, DeadTrees, Puffs, Fall
} from '../sets.jsx';
import { plaster, wood, tiles, crackedEarth, sand, repeat, canvasTex, mud, stoneBlocks } from '../textures.js';
import { track, popIn, clamp, mix, softBack, rng } from '../lib.js';

const std = (o) => new THREE.MeshStandardMaterial(o);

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
export function withTopi(a) {
  a.attach('head', topi(), [0, 0.140 * a.scale / 1.028, -0.008]);
  return a;
}
function spyglass() {
  const g = new THREE.Group();
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.9, roughness: 0.26 });
  const leather = std({ color: 0x4a2c18, roughness: 0.65 });
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.021, 0.16, 16), leather); t1.rotation.x = Math.PI / 2; t1.position.z = 0.08; g.add(t1);
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.14, 16), brass); t2.rotation.x = Math.PI / 2; t2.position.z = 0.20; g.add(t2);
  return g;
}

function poojaPicture() {
  return canvasTex(420, 540, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.42, h * 0.72);
    g.addColorStop(0, '#ffd878'); g.addColorStop(0.38, '#ea851c'); g.addColorStop(1, '#7c1a10');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,240,180,0.48)'; c.lineWidth = 3;
    for (let i = 0; i < 36; i++) {
      const a = i / 36 * Math.PI * 2;
      c.beginPath();
      c.moveTo(w / 2 + Math.cos(a) * 58, h * 0.42 + Math.sin(a) * 58);
      c.lineTo(w / 2 + Math.cos(a) * 380, h * 0.42 + Math.sin(a) * 380);
      c.stroke();
    }
    c.fillStyle = '#fff4c8'; c.beginPath(); c.arc(w / 2, h * 0.42, 56, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#b63418'; c.font = 'bold 80px "Nirmala UI", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('ॐ', w / 2, h * 0.43);
    const petal = (x, y, rx, ry, rot, col) => {
      c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col;
      c.beginPath(); c.ellipse(0, -ry, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.restore();
    };
    for (let i = -3; i <= 3; i++) petal(w / 2, h * 0.85, 23, 60, i * 0.32, i % 2 ? '#f5a0b5' : '#e06689');
    c.fillStyle = '#2d7638'; c.fillRect(0, h * 0.9, w, h * 0.1);
    c.strokeStyle = '#e6b448'; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24);
  });
}

function PoojaSet({ t0, garlandDrop = null }) {
  const portraitActor = useActor('cotton', 'cotton', a => a.play('idle', 0));
  const portrait = usePortrait(portraitActor, { camPos: [0.16, 1.62, 1.25], look: [0, 1.57, 0], fov: 23, bg: 0x9c886c, pose: 1.2 });
  const pic = useMemo(() => poojaPicture(), []);
  const sep = useMemo(() => sepiaMaterial(portrait, 0.80), []);
  const deity = useMemo(() => new THREE.MeshStandardMaterial({ map: pic, roughness: 0.52, emissive: 0x350e00, emissiveIntensity: 0.12 }), []);

  const shelf = useMemo(() => {
    const g = new THREE.Group();
    const wm = std({ ...repeat(wood(0x684124, 0x382011, 21, 3), 1, 1), roughness: 0.54 });
    const brass = new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.88, roughness: 0.28 });
    const box = (w, h, d, x, y, z, m = wm) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b;
    };
    box(1.48, 0.82, 0.48, 0, 0.41, -1.24);
    box(1.56, 0.055, 0.54, 0, 0.848, -1.23);
    for (const x of [-0.73, 0.73]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 1.16, 16), wm);
      p.position.set(x, 1.44, -1.18); p.castShadow = true; g.add(p);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 8), brass);
      chain.position.set(x * 0.78, 1.92, -1.15); g.add(chain);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.075, 16), brass);
      bell.position.set(x * 0.78, 1.81, -1.15); bell.castShadow = true; g.add(bell);
    }
    // Carved temple gopuram crown on top of pooja mandapam
    box(1.64, 0.11, 0.16, 0, 2.05, -1.18);
    box(1.12, 0.14, 0.14, 0, 2.17, -1.20);
    box(0.64, 0.12, 0.12, 0, 2.29, -1.22);
    const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), brass);
    kalash.position.set(0, 2.38, -1.22); g.add(kalash);
    box(1.38, 0.014, 0.46, 0, 0.88, -1.23, std({ color: 0x9c1b26, roughness: 0.82 }));
    // Woven grass prayer mat on the floor
    box(1.15, 0.012, 0.75, -0.1, 0.006, -0.52, std({ color: 0xc2985c, roughness: 0.92 }));
    return g;
  }, []);

  const leaves = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.058, 8, 6); geo.scale(0.35, 1, 0.08);
    const im = new THREE.InstancedMesh(geo, std({ color: 0x3b7628, roughness: 0.6 }), 20);
    const M = new THREE.Matrix4();
    for (let i = 0; i < 20; i++) {
      const x = -0.72 + i * 1.44 / 19;
      M.compose(
        new THREE.Vector3(x, 1.95 - 0.02 * Math.sin(i), -1.11),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0, i % 2 ? 0.14 : -0.14)),
        new THREE.Vector3(1, 1, 1)
      );
      im.setMatrixAt(i, M);
    }
    return im;
  }, []);

  const garl = useMemo(() => {
    const g1 = new THREE.Mesh(garlandGeometry(0.48, 0.28, 40, 0.019), marigoldMat());
    g1.castShadow = true;
    const g2 = g1.clone();
    return [g1, g2];
  }, []);
  const brass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.88, roughness: 0.28 }), []);

  useLocal((t) => {
    const sw = 0.04 * Math.sin(t * 2.0) * Math.exp(-Math.max(0, t - (garlandDrop ?? 99)) * 0.8) + 0.015 * Math.sin(t * 1.3);
    garl[0].position.set(-0.32, 1.72, -1.39); garl[0].rotation.z = sw;
    let gy = 1.72;
    if (garlandDrop != null) {
      const k = popIn(t, garlandDrop, 0.85);
      gy = 1.72 + (1 - k) * 0.55;
      garl[1].visible = t >= garlandDrop - 0.35;
    }
    garl[1].position.set(0.32, gy, -1.39); garl[1].rotation.z = -sw;
  });

  return (<>
    <Room
      w={3.6} d={3.2} h={2.9}
      wall={plaster(0xeadbc0, 0xc4ab80, 2)} wallRepeat={[2.2, 1.6]}
      floor={tiles(0x883825, 0x562115, 19, 5)} floorRepeat={[2.2, 2.2]}
      niches={[{ x: -1.22, y: 1.42, w: 0.36, h: 0.54 }, { x: 1.22, y: 1.42, w: 0.36, h: 0.54 }]}
      window={{ wall: 'left', rect: [0.35, 1.52, 0.90, 1.04] }}
    />
    {/* 3D Sunlit Courtyard World visible outside the left window! */}
    <VillageWall length={8} h={1.7} pos={[-4.8, 0, 0]} rotY={Math.PI / 2} gate={false} color={0xe0cca4} seed={3} />
    <Palms spots={[[-4.2, 0, -1.2, 5.2], [-3.8, 0, 1.4, 4.8]]} seed={4} />
    <primitive object={shelf} />
    <primitive object={leaves} />
    <PictureFrame tex={pic} material={deity} w={0.41} h={0.53} pos={[-0.32, 1.42, -1.43]} />
    <PictureFrame material={sep} w={0.41} h={0.53} pos={[0.32, 1.42, -1.43]} />
    <primitive object={garl[0]} /><primitive object={garl[1]} />
    <mesh position={[-0.44, 0.98, -1.19]} material={brass} castShadow><sphereGeometry args={[0.085, 24, 16]} /></mesh>
    <mesh position={[-0.44, 1.08, -1.19]} castShadow><coneGeometry args={[0.048, 0.11, 12]} /><meshStandardMaterial color={0x3b7628} /></mesh>
    <mesh position={[0.44, 0.89, -1.15]} material={brass} castShadow><cylinderGeometry args={[0.125, 0.105, 0.02, 32]} /></mesh>
    <Diya pos={[0.0, 0.97, -1.11]} scale={1.05} lit={t => popIn(t + t0, C.chalaIntlo + 0.35, 0.5)} />
    <Diya pos={[-0.22, 0.97, -1.18]} scale={0.8} lit={t => popIn(t + t0, C.chalaIntlo + 0.65, 0.5)} />
    <Diya pos={[0.22, 0.97, -1.18]} scale={0.8} lit={t => popIn(t + t0, C.chalaIntlo + 0.85, 0.5)} />
    <Diya pos={[-1.22, 1.24, -1.52]} scale={0.7} lit={1} light={false} />
    <Diya pos={[1.22, 1.24, -1.52]} scale={0.7} lit={1} light={false} />
    <Puffs pos={[0.48, 1.0, -1.16]} color={0xd8d0c4} count={26} rate={5} life={3.8} spread={0.02} rise={0.15} size={0.045} grow={2.8} opacity={0.15} wind={[0.02, 0, 0.01]} />
  </>);
}

function Beam({ from, to, r0 = 0.35, r1 = 0.78, opacity = 0.045, color = 0xffd8a0 }) {
  const m = useMemo(() => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r1, r0, len, 24, 1, true); g.translate(0, -len / 2, 0);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    mesh.position.copy(a);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), b.clone().sub(a).normalize());
    return mesh;
  }, []);
  return <primitive object={m} />;
}

// ================================================================ S1 (0.00 - 6.15) Godavari Pooja Room
export function S1({ shot }) {
  const T0 = shot.start;
  const woman = useActor('woman', 'woman', a => a.play('idle', -2).play('lamp', C.chalaIntlo - 0.50 - T0, { fade: 0.5 }), { seed: 1.3 });
  return (<>
    <Env intensity={0.28} bg={0x6d92ab} />
    <hemisphereLight args={[0xffe6c4, 0x542816, 0.38]} />
    <Sun pos={[-4.8, 3.3, 0.8]} target={[0.2, 0.8, -0.8]} intensity={2.3} color={0xffd59e} size={3.2} />
    <pointLight position={[0.5, 2.3, 0.9]} intensity={0.85} distance={6} color={0xffe2ba} />
    <Beam from={[-1.85, 1.9, 0.35]} to={[0.15, 0.25, -0.55]} />
    <PoojaSet t0={T0} />
    <ActorNode actor={woman} pos={[-0.14, 0, -0.56]} rotY={Math.PI * 0.95} />
    <Fall from={[0.32, 1.92, -1.30]} count={36} t0={C.pooja - T0} t1={C.pooja - T0 + 1.8} spread={0.44} geo="petal" size={0.012} floor={0.885} seed={5} />
    <Motes count={130} box={[2.4, 1.6, 2]} center={[-0.2, 1.25, -0.35]} size={0.0032} opacity={0.45} drift={[0.03, 0.02, 0]} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [0.0, [0.95, 1.56, 1.32]],
        [C.british, [0.68, 1.48, 0.42]],
        [C.photo, [0.42, 1.45, -0.32]],
        [C.pooja + 0.8, [0.38, 1.44, -0.44]],
        [C.devudi - 0.15, [0.46, 1.47, 0.08]],
        [6.15, [0.42, 1.47, 0.02]]
      ]);
      const look = track(a, [
        [0.0, [0.02, 1.15, -1.20]],
        [C.british, [0.22, 1.34, -1.42]],
        [C.photo, [0.32, 1.42, -1.44]],
        [C.devudi - 0.15, [0.0, 1.38, -1.44]],
        [6.15, [0.0, 1.38, -1.44]]
      ]);
      const fov = track(a, [[0.0, 42], [C.photo, 32], [C.devudi - 0.15, 40], [6.15, 39]]);
      return { pos, look, fov };
    }} />
  </>);
}

// ================================================================ S2 (6.15 - 9.85) "Enduku? Oka Britisher ki intha gauravam enti?"
export function S2({ shot }) {
  const T0 = shot.start;
  const woman = useActor('woman', 'woman', a => a.play('namaste', -5.5), { seed: 2.1 });
  return (<>
    <Env intensity={0.28} bg={0x6d92ab} />
    <hemisphereLight args={[0xffe6c4, 0x542816, 0.38]} />
    <Sun pos={[-4.8, 3.3, 0.8]} target={[0.2, 0.8, -0.8]} intensity={2.3} color={0xffd59e} size={3.2} />
    <pointLight position={[0.5, 2.3, 0.9]} intensity={0.85} distance={6} color={0xffe2ba} />
    <PoojaSet t0={T0} garlandDrop={C.gauravam - T0} />
    <ActorNode actor={woman} pos={[-0.26, 0, -0.52]} rotY={Math.PI * 0.88} />
    <Title3D text="?" t0={C.enduku - T0} t1={C.britisher - 0.15 - T0} pos={[0.04, 1.46, -1.02]} size={0.24} depth={0.06} color={0xf2c14e} metal={0.75} rough={0.28} />
    <Fall from={[0.32, 1.85, -1.36]} count={45} t0={C.gauravam - T0 + 0.15} t1={C.gauravam - T0 + 1.5} spread={0.42} geo="petal" size={0.012} floor={0.885} seed={8} />
    <Motes count={110} box={[2, 1.4, 1.6]} center={[0, 1.3, -0.6]} size={0.0032} opacity={0.45} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [6.15, [0.36, 1.46, 0.55]],
        [C.enduku + 0.25, [0.28, 1.45, 0.35]],
        [C.britisher, [0.22, 1.44, 0.22]],
        [C.gauravam + 0.35, [0.20, 1.45, 0.18]],
        [C.enti, [0.12, 1.44, 0.42]],
        [9.85, [0.08, 1.44, 0.48]]
      ]);
      const look = track(a, [
        [6.15, [0.06, 1.34, -1.35]],
        [C.britisher, [0.14, 1.38, -1.42]],
        [C.enti, [0.08, 1.36, -1.35]],
        [9.85, [0.06, 1.36, -1.35]]
      ]);
      const fov = track(a, [[6.15, 40], [C.britisher, 36], [C.enti, 40], [9.85, 40]]);
      return { pos, look, fov };
    }} />
  </>);
}

// ================================================================ S3 (9.85 - 18.10) Full 3D Parched 1833 Andhra Village World
function Pots({ spots }) {
  const items = useMemo(() => spots.map(([x, z, ry, tip], i) => {
    const pts = [];
    for (let k = 0; k <= 16; k++) {
      const u = k / 16;
      pts.push(new THREE.Vector2(0.06 + 0.16 * Math.sin(u * Math.PI * 0.95) + (u > 0.85 ? 0.028 : 0), u * 0.32));
    }
    const m = new THREE.Mesh(
      new THREE.LatheGeometry(pts, 28),
      std({ ...repeat(mud(0xad5e38, 0x68321e, 60 + i), 2, 1), roughness: 0.82, side: THREE.DoubleSide })
    );
    m.position.set(x, tip ? 0.16 : 0, z);
    m.rotation.set(tip ? Math.PI / 2 : 0, ry, 0);
    m.castShadow = m.receiveShadow = true;
    return m;
  }), []);
  return <>{items.map((m, i) => <primitive key={i} object={m} />)}</>;
}

export function S3({ shot }) {
  const T0 = shot.start;
  const man = useActor('famine', 'famine', a => a.play('idle2', -3).play('collapse', C.chanipoyaru - 1.1 - T0, { fade: 0.45 }), { seed: 3 });
  const mother = useActor('woman', 'woman2', a => a.play('sitSad', -2), { seed: 5 });
  const kid = useActor('child', { skin: 0x7a4a30, hair: 0x120d0a, top: 0x9a8f7a, bottom: 0x6b6356, accent: 0xffffff, shoe: 0x222222, lips: 0x6a3a2e, extra: 0x111111, iris: 0x1e130b }, a => a.play('sitSad', -4), { seed: 6 });
  const crowd = useMemo(() => {
    const r = rng(33); const list = [];
    for (let i = 0; i < 10; i++) {
      list.push({
        mesh: i % 3 === 0 ? 'woman_lo' : 'famine_lo',
        pal: i % 3 === 0 ? (i % 2 ? 'woman2' : 'woman') : 'famine',
        x: (r() - 0.5) * 8.5,
        z: -2.6 - r() * 7.5,
        ry: (r() - 0.5) * 2.2,
        clip: r() < 0.82 ? 'sitSad' : 'idle2'
      });
    }
    return list;
  }, []);
  const crowdActors = crowd.map((c, i) => useActor(c.mesh, c.pal, a => a.play(c.clip, -i * 0.7), { seed: i, noEyes: true }));

  return (<>
    <Env intensity={0.42} bg={0xc48b58} sky={{ zenith: '#7d4627', mid: '#ba7a46', horizon: '#e6be8a', clouds: 0.16, seed: 31 }} />
    <fog attach="fog" args={[0xd49c68, 22, 130]} />
    <hemisphereLight args={[0xffd8a8, 0x7a4a28, 0.48]} />
    <Sun pos={[9, 8, 6]} target={[0, 0, -2]} intensity={3.4} color={0xffca8c} size={14} />
    <MountainRange3D radius={85} height={24} baseColor={0x7c5438} peakColor={0xa87c56} mistColor={0xd49c68} seed={14} layers={2} />
    <Clouds3D count={10} radius={75} y={28} color={0xe6c8a2} seed={32} />
    <Ground tex={crackedEarth(0xb98250, 0x58351f, 7)} size={180} rep={72} displace={0.22} />
    <VillageWall length={28} h={1.6} pos={[0, 0, -12.5]} color={0xc9a87c} seed={19} />
    <TiledHouse pos={[-7.5, 0, -15.5]} rotY={0.35} w={4.4} d={3.6} wallColor={0xc9a87c} seed={11} />
    <TiledHouse pos={[7.2, 0, -16.5]} rotY={-0.45} w={4.0} d={3.4} wallColor={0xbfa074} seed={12} />
    <Hut pos={[-3.8, 0, -6.2]} seed={2} rotY={0.4} />
    <Hut pos={[3.6, 0, -7.8]} seed={3} r={1.75} rotY={-0.6} />
    <Hut pos={[-6.8, 0, -8.5]} seed={5} r={1.5} rotY={0.9} />
    <Well3D pos={[2.2, 0, -4.6]} />
    <BullockCart pos={[-4.5, 0, -2.5]} rotY={0.85} />
    <Rocks3D spots={[[-2.4, 0.1, -3.5, 0.45], [4.5, 0.1, -5.2, 0.55], [-6.2, 0.1, -5.0, 0.6], [5.8, 0.1, -2.8, 0.4]]} color={0x7c6248} />
    <DeadTrees spots={[[-5.2, 0, -3.8, 3.4], [5.4, 0, -3.5, 3.8], [-6.8, 0, -10.5, 3.6], [6.8, 0, -10.2, 4.0]]} seed={2} />
    <Pots spots={[[-0.75, 1.1, 0.3, true], [-1.25, 0.7, 1.2, false], [1.35, 0.5, 2.2, true]]} />
    <ActorNode actor={man} pos={[0.32, 0, 0.15]} rotY={-0.22} />
    <ActorNode actor={mother} pos={[-1.05, 0, -1.05]} rotY={0.42} />
    <ActorNode actor={kid} pos={[-0.58, 0, -1.18]} rotY={0.18} />
    {crowd.map((c, i) => <ActorNode key={i} actor={crowdActors[i]} pos={[c.x, 0, c.z]} rotY={c.ry} />)}
    <Title3D text="1833" t0={C.y1833 - T0} t1={C.dokkala - 0.30 - T0} pos={[0, 0.38, 1.45]} size={0.38} depth={0.12} color={0xf2e4c8} from={[0, 2.2, 0]} drop />
    <Puffs pos={[0, 0.05, 1.45]} color={0xd9b38a} count={26} bursts={[C.y1833 + 0.15 - T0]} life={1.6} spread={0.8} rise={0.32} size={0.45} grow={2.0} opacity={0.42} seed={4} />
    <Title3D text="DOKKALA KARUVU" t0={C.dokkala - T0} t1={C.lakshala + 0.6 - T0} pos={[0.0, 2.15, -0.4]} size={0.19} depth={0.06} color={0xc84628} rough={0.65} />
    <Motes count={220} box={[14, 4, 12]} center={[0, 1.5, -3]} size={0.007} color={0xf3d6a8} drift={[0.5, 0.05, 0]} opacity={0.48} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [9.85,  [0.0, 0.75, 4.4]],
        [C.andhra, [1.5, 1.35, 5.2]],
        [C.dokkala, [0.2, 1.55, 4.8]],
        [C.lakshala, [0.0, 3.2, 8.6]],
        [C.chanipoyaru - 0.5, [1.15, 1.25, 3.4]],
        [18.10, [0.95, 1.10, 2.95]]
      ]);
      const look = track(a, [
        [9.85,  [0, 0.55, 1.1]],
        [C.andhra, [-0.1, 0.95, -0.6]],
        [C.dokkala, [0.0, 1.45, -0.5]],
        [C.lakshala, [0, 0.65, -3.2]],
        [C.chanipoyaru - 0.5, [0.25, 0.78, 0.0]],
        [18.10, [0.28, 0.62, 0.0]]
      ]);
      const fov = track(a, [[9.85, 40], [C.lakshala, 43], [C.chanipoyaru, 37], [18.10, 35]]);
      const sh = shake(a, C.y1833 + 0.1, 0.04, 0.45);
      return { pos: [pos[0] + sh[0], pos[1] + sh[1], pos[2] + sh[2]], look, fov };
    }} />
  </>);
}

// ================================================================ S4 (18.10 - 23.68) Full 3D Godavari River Valley to the Sea
function Birds({ t0, from = [-32, 18, -30], vel = [10, 0.6, -4], n = 7 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group(); const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.55, 0, 0, 0, 0, 0.22, 0, 0.05, -0.1, 0, 0, 0.22, 0.55, 0, 0, 0, 0.05, -0.1], 3));
    geo.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ color: 0x26221e, side: THREE.DoubleSide });
    for (let i = 0; i < n; i++) {
      const b = new THREE.Mesh(geo, m);
      b.userData.o = [Math.abs(i - n / 2) * 1.4, 0, Math.abs(i - n / 2) * 1.1 * (i % 2 ? 1 : -1)];
      grp.add(b);
    }
    return grp;
  }, []);
  useLocal((t) => {
    const u = t - t0; g.visible = u > 0;
    g.children.forEach((b, i) => {
      b.position.set(from[0] + vel[0] * u - b.userData.o[0], from[1] + vel[1] * u + Math.sin(u * 2 + i) * 0.25, from[2] + vel[2] * u + b.userData.o[2]);
      b.rotation.y = Math.atan2(vel[0], vel[2]);
      b.scale.set(1.3, 1 + 0.55 * Math.sin(u * 9 + i), 1.3);
    });
  });
  return <primitive object={g} />;
}

export function S4({ shot }) {
  const T0 = shot.start;
  const palmSpots = useMemo(() => {
    const r = rng(12); const s = [];
    for (let i = 0; i < 64; i++) {
      const side = i % 2 ? 1 : -1;
      s.push([side * (33 + r() * 18), 0.7, 50 - i * 6.5 - r() * 3, 6.5 + r() * 3.5]);
    }
    return s;
  }, []);
  const treeSpots = useMemo(() => {
    const r = rng(18); const s = [];
    for (let i = 0; i < 32; i++) {
      const side = i % 2 ? 1 : -1;
      s.push([side * (36 + r() * 24), 0.7, 45 - i * 11, 5.5 + r() * 3.0]);
    }
    return s;
  }, []);
  const rockSpots = useMemo(() => {
    const r = rng(25); const s = [];
    for (let i = 0; i < 36; i++) {
      const side = i % 2 ? 1 : -1;
      s.push([side * (29 + r() * 2.5), 0.25, 40 - i * 10, 0.7 + r() * 1.0]);
    }
    return s;
  }, []);

  return (<>
    <Env intensity={0.5} bg={0x8eb4cc} sky={{ zenith: '#1d538a', mid: '#538ebe', horizon: '#ded1b2', clouds: 0.30, seed: 42 }} />
    <fog attach="fog" args={[0xa6bfcb, 140, 680]} />
    <hemisphereLight args={[0xdff0ff, 0x62563c, 0.52]} />
    <Sun pos={[40, 58, 70]} target={[0, 0, -120]} intensity={3.1} color={0xfff0d8} size={130} />
    <MountainRange3D radius={320} height={68} baseColor={0x375d45} peakColor={0x6e7868} mistColor={0xa6bfcb} seed={22} y={-2} layers={2} />
    <Clouds3D count={18} radius={260} y={74} spreadY={18} seed={43} />
    <Ground tex={sand(0xceb484, 0xa2885a, 11)} size={900} rep={120} y={-0.2} />
    <mesh position={[-115, 0.7, -130]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[170, 460]} /><meshStandardMaterial color={0x507432} roughness={0.96} /></mesh>
    <mesh position={[115, 0.7, -130]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[170, 460]} /><meshStandardMaterial color={0x507432} roughness={0.96} /></mesh>
    <GhatWall length={160} steps={4} pos={[-31, 0, -30]} rotY={Math.PI / 2} />
    <GhatWall length={160} steps={4} pos={[31, 0, -30]} rotY={-Math.PI / 2} />
    <Mandapam pos={[-35, 0.7, -18]} rotY={Math.PI / 2} w={3.6} h={3.0} />
    <TiledHouse pos={[-38, 0.7, -36]} rotY={Math.PI / 2} />
    <TiledHouse pos={[38, 0.7, -28]} rotY={-Math.PI / 2} />
    <Hut pos={[36, 0.7, -48]} r={2.2} h={2.3} />
    <Water w={60} l={480} pos={[0, 0.08, -170]} color={0x27636a} flow={[0, -1]} speed={2.2} scale={42} />
    <Water w={900} l={360} pos={[0, 0.12, -520]} color={0x19465e} flow={[0, 1]} speed={0.8} scale={80} />
    <WoodenBoat pos={[-10, 0.10, -25]} rotY={1.35} scale={1.3} />
    <WoodenBoat pos={[12, 0.10, -75]} rotY={1.65} scale={1.25} />
    <WoodenBoat pos={[-7, 0.10, -145]} rotY={1.45} scale={1.35} />
    <Palms spots={palmSpots} seed={30} />
    <LushTrees spots={treeSpots} seed={35} />
    <Rocks3D spots={rockSpots} />
    <Birds t0={18.8 - T0} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [18.10, [-26, 9.5, 42]],
        [20.20, [-20, 11, -15]],
        [C.kani4, [-14, 13, -75]],
        [C.samudram, [-8, 22, -190]],
        [23.68, [-5, 25, -225]]
      ]);
      const look = track(a, [
        [18.10, [2, 1.0, -35]],
        [20.20, [0, 0.5, -120]],
        [C.kani4, [0, 0.5, -220]],
        [C.samudram, [0, 0.0, -420]],
        [23.68, [0, 0.0, -450]]
      ]);
      return { pos, look, fov: track(a, [[18.10, 46], [C.samudram, 52], [23.68, 54]]), far: 950, near: 0.4 };
    }} />
  </>);
}

// ================================================================ S5 (23.68 - 26.15) Full 3D Dry Farmland & Village World
function Drop({ t0, t1, from, to }) {
  const g = useMemo(() => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.034, 24, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, roughness: 0.0, transmission: 0.88, thickness: 0.05, ior: 1.33, clearcoat: 1 })
    );
    m.scale.set(1, 1.45, 1);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.03, 0.055, 32),
      new THREE.MeshBasicMaterial({ color: 0xd4ecff, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    return { m, ring };
  }, []);
  useLocal((t) => {
    const u = clamp((t - t0) / (t1 - t0));
    g.m.visible = t >= t0 && t < t1 + 0.12;
    const e = u * u;
    g.m.position.set(mix(from[0], to[0], e), mix(from[1], to[1], e), mix(from[2], to[2], e));
    if (t > t1) {
      const s = Math.max(0.01, 1 - (t - t1) / 0.12);
      g.m.scale.set(1 + (1 - s) * 2, s * 0.5, 1 + (1 - s) * 2);
    }
    const ru = (t - t1) / 0.85;
    g.ring.visible = ru > 0 && ru < 1;
    g.ring.position.set(to[0], to[1] + 0.005, to[2]);
    g.ring.scale.setScalar(1 + ru * 5.5);
    g.ring.material.opacity = 0.72 * (1 - ru);
  });
  return (<><primitive object={g.m} /><primitive object={g.ring} /></>);
}

export function S5({ shot }) {
  const T0 = shot.start;
  const farmer = useActor('farmer', 'farmer', a => a.play('lookSky', -2).play('idle2', 25.15 - T0, { fade: 0.55 }), { seed: 7 });
  return (<>
    <Env intensity={0.44} bg={0xd6a472} sky={{ zenith: '#885330', mid: '#c48650', horizon: '#ead2a8', clouds: 0.16, seed: 55 }} />
    <fog attach="fog" args={[0xdcb080, 18, 100]} />
    <hemisphereLight args={[0xffe2b8, 0x7a4a28, 0.5]} />
    <Sun pos={[6, 10, 5]} target={[0, 0, 0]} intensity={3.3} color={0xffd8a0} size={8} />
    <MountainRange3D radius={75} height={20} baseColor={0x865d3f} peakColor={0xb28862} mistColor={0xdcb080} seed={52} layers={2} />
    <Clouds3D count={10} radius={68} y={24} color={0xead0ae} seed={54} />
    <Ground tex={crackedEarth(0xc08a56, 0x5c3820, 9)} size={140} rep={64} displace={0.16} />
    <VillageWall length={24} h={1.55} pos={[0, 0, -10.5]} gate color={0xcbb088} seed={53} />
    <TiledHouse pos={[-5.8, 0, -13.5]} rotY={0.35} wallColor={0xcbb088} />
    <Hut pos={[5.2, 0, -8.2]} rotY={-0.6} seed={17} />
    <Well3D pos={[-3.2, 0, -6.5]} />
    <BullockCart pos={[3.5, 0, -4.8]} rotY={-0.7} />
    <Rocks3D spots={[[-1.8, 0.1, -3.5, 0.45], [2.4, 0.1, -2.8, 0.35], [-4.5, 0.1, -2.5, 0.5]]} color={0x7e6448} />
    <mesh position={[-1.1, -0.01, -2]} rotation={[-Math.PI / 2, 0, 0.18]} receiveShadow>
      <planeGeometry args={[0.85, 24]} />
      <meshStandardMaterial {...repeat(crackedEarth(0x885c36, 0x3c2414, 5), 1, 16)} roughness={1} />
    </mesh>
    <DeadTrees spots={[[-3.6, 0, -5.5, 3.2], [4.2, 0, -7.2, 3.8]]} seed={7} />
    <ActorNode actor={farmer} pos={[0.08, 0, -0.35]} rotY={0.15} />
    <Drop t0={C.chukka - T0 - 0.22} t1={C.chukka - T0 + 0.30} from={[0.02, 2.3, 0.55]} to={[0.02, 0.0, 0.55]} />
    <Puffs pos={[0.02, 0.02, 0.55]} color={0xe6d6c0} count={12} bursts={[C.chukka - T0 + 0.35]} life={1.1} spread={0.05} rise={0.28} size={0.12} grow={2} opacity={0.42} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [23.68, [1.25, 1.05, 3.25]],
        [C.chukka - 0.2, [0.92, 0.85, 2.55]],
        [C.chukka + 0.35, [0.78, 0.65, 2.25]],
        [26.15, [0.84, 0.72, 2.35]]
      ]);
      const look = track(a, [
        [23.68, [0.05, 1.08, -0.25]],
        [C.chukka - 0.2, [0.05, 0.92, 0.0]],
        [C.chukka + 0.35, [0.04, 0.68, 0.15]],
        [26.15, [0.05, 0.78, 0.05]]
      ]);
      return { pos, look, fov: 40 };
    }} />
  </>);
}

// ================================================================ S6 (26.15 - 31.60) Full 3D Riverside Survey Trail World
function SurveyPole({ pos, t0 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.32, 10), std({ color: i % 2 ? 0xf2f0ea : 0xc22a20, roughness: 0.6 }));
      m.position.y = 0.16 + i * 0.32; m.castShadow = true; grp.add(m);
    }
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.24), std({ color: 0xc22a20, side: THREE.DoubleSide }));
    flag.position.set(0.19, 1.80, 0); grp.add(flag);
    grp.userData.flag = flag;
    return grp;
  }, []);
  useLocal((t) => {
    const k = popIn(t, t0, 0.75);
    g.scale.set(1, Math.max(0.001, k), 1);
    g.position.fromArray(pos);
    g.visible = t > t0;
    g.userData.flag.rotation.y = 0.28 * Math.sin(t * 4 + pos[0]);
  });
  return <primitive object={g} />;
}

export function S6({ shot }) {
  const T0 = shot.start;
  const horse = useActor('horse', 'horse', a => a.play('walk', -1), { seed: 1 });
  const cotton = useActor('cotton', 'cotton', a => {
    withTopi(a);
    a.attach('handR', spyglass(), [0, -0.04, 0.03]);
    a.play('ride', -1).play('rideSurvey', C.survey - 0.55 - T0, { fade: 0.45 });
  }, { seed: 4 });
  useMemo(() => { horse.bone('body').add(cotton.root); }, []);
  const hx = (t) => -3.4 + 1.18 * t;

  return (<>
    <Env intensity={0.5} bg={0x7eaac4} sky={{ zenith: '#1c538c', mid: '#5690bf', horizon: '#e6d4b2', clouds: 0.32, seed: 61 }} />
    <fog attach="fog" args={[0xb4c6ce, 65, 320]} />
    <hemisphereLight args={[0xe4f2ff, 0x625232, 0.55]} />
    <Sun pos={[-10, 15, 11]} target={[0, 1, 0]} intensity={3.1} color={0xfff0d6} size={16} />
    <MountainRange3D radius={175} height={38} baseColor={0x3a6149} peakColor={0x717968} mistColor={0xb4c6ce} seed={63} layers={2} />
    <Clouds3D count={14} radius={140} y={42} seed={64} />
    <Ground tex={sand(0xceb588, 0x9e8657, 21)} size={360} rep={70} displace={0.16} />
    <GhatWall length={100} steps={3} pos={[0, 0, 5.2]} />
    <Water w={360} l={115} pos={[0, 0.05, -60]} color={0x286368} flow={[1, 0]} speed={1.6} scale={36} />
    <WoodenBoat pos={[1.5, 0.08, -14]} rotY={0.18} scale={1.15} />
    <WoodenBoat pos={[9.5, 0.08, -24]} rotY={-0.12} scale={1.2} />
    <Rocks3D spots={[[-5.5, 0.1, -3.2, 0.6], [-1.2, 0.1, -3.5, 0.5], [4.8, 0.1, -3.8, 0.7], [11.2, 0.1, -4.0, 0.65]]} />
    <Palms spots={[[-12, 0.7, 9, 8], [-4, 0.7, 11, 7.2], [4, 0.7, 9.5, 8.5], [12, 0.7, 11, 7.6], [20, 0.7, 9, 8], [-8, 0.2, -55, 8], [8, 0.2, -58, 9]]} seed={12} />
    <LushTrees spots={[[-9, 0.7, 10, 6], [0, 0.7, 11, 5.5], [9, 0.7, 10, 6.2], [17, 0.7, 11, 5.8]]} seed={66} />
    <Mandapam pos={[-14, 0.7, 9.5]} rotY={0.2} w={2.8} h={2.5} />
    <TiledHouse pos={[16, 0.7, 10]} rotY={-0.25} />
    <ActorNode actor={horse} pos={[0, 0, 0]} update={(t, a) => { a.root.position.set(hx(t), 0, 0); a.root.rotation.y = Math.PI / 2; return null; }} />
    <ActorNode actor={cotton} attached update={(t, a) => { a.root.position.set(0, -0.60, 0.03); return { yaw: t > C.survey - T0 ? 0 : 0.18 * Math.sin(t * 0.7), pitch: 0 }; }} />
    <Title3D text="SIR ARTHUR" t0={C.sirArthur - T0} t1={C.gurram + 0.8 - T0} pos={[-1.35, 3.25, -0.8]} size={0.18} depth={0.05} color={0xf6eed8} metal={0.2} />
    <Title3D text="COTTON" t0={C.cotton - T0} t1={C.gurram + 0.8 - T0} pos={[-1.35, 2.88, -0.8]} size={0.28} depth={0.07} color={0xf2c14e} metal={0.65} rough={0.3} />
    <SurveyPole pos={[3.2, 0, -2.8]} t0={C.survey - 0.1 - T0} />
    <SurveyPole pos={[6.4, 0, -3.6]} t0={C.survey + 0.3 - T0} />
    <SurveyPole pos={[9.6, 0, -4.4]} t0={C.survey + 0.7 - T0} />
    <Cam fn={t => {
      const a = t + T0, x = hx(t);
      const pos = track(a, [
        [26.15, [x + 3.8, 1.45, 5.4]],
        [C.cotton, [x + 0.8, 1.75, 6.2]],
        [C.gurram, [x + 0.4, 1.75, 5.8]],
        [C.survey, [x - 2.2, 2.35, 3.2]],
        [31.60, [x - 2.3, 2.38, 3.0]]
      ]);
      const look = track(a, [
        [26.15, [x, 1.65, 0]],
        [C.cotton, [x - 0.1, 2.10, -0.3]],
        [C.gurram, [x, 1.65, 0]],
        [C.survey, [x + 2.0, 1.75, -2.0]],
        [31.60, [x + 2.5, 1.72, -2.4]]
      ]);
      return { pos, look, fov: track(a, [[26.15, 40], [C.cotton, 42], [C.survey, 42]]) };
    }} />
  </>);
}

// ================================================================ S7 (31.60 - 37.10) Full 3D Riverbed Sandbar World
export function S7({ shot }) {
  const T0 = shot.start;
  const cotton = useActor('cotton', 'cotton', a => {
    withTopi(a);
    a.play('idle', -2).play('scoop', 31.85 - T0, { fade: 0.4 }).play('think', C.isuka2 + 0.55 - T0, { fade: 0.65 });
  }, { seed: 8 });
  const block = useMemo(() => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.48, 0.54),
      std({ ...repeat(stoneBlocks(0x9b9285, 0x6c655b, 0xc9bfae, 5, 2, 2), 1, 1), roughness: 0.9 })
    );
    m.castShadow = m.receiveShadow = true;
    return m;
  }, []);

  useLocal((t) => {
    const a = t + T0, land = C.isuka2 + 0.42;
    const fall = clamp((a - C.isuka2) / 0.42);
    const sink = clamp((a - land) / 1.05);
    block.visible = a > C.isuka2;
    block.position.set(-0.62, 0.24 + (1 - fall * fall) * 2.3 - softBack(sink) * 0.20, -0.45);
    block.rotation.set(0.05 * softBack(sink), 0.24, -0.17 * softBack(sink));
  });
  const hand = useMemo(() => new THREE.Vector3(), []);

  return (<>
    <Env intensity={0.48} bg={0x86aec2} sky={{ zenith: '#225890', mid: '#5d95c2', horizon: '#e6d2ad', clouds: 0.28, seed: 71 }} />
    <fog attach="fog" args={[0xc2bfae, 45, 250]} />
    <hemisphereLight args={[0xeaf2ff, 0x8a7046, 0.55]} />
    <Sun pos={[8, 12, 7]} target={[0, 0.6, 0]} intensity={3.2} color={0xfff0d6} size={8} />
    <MountainRange3D radius={155} height={32} baseColor={0x3e644a} peakColor={0x767c6a} mistColor={0xc2bfae} seed={73} layers={2} />
    <Clouds3D count={12} radius={130} y={38} seed={74} />
    <Ground tex={sand(0xdcc497, 0xb09466, 31)} size={280} rep={72} displace={0.20} />
    <GhatWall length={56} steps={3} pos={[0, 0, -18]} rotY={Math.PI} />
    <Mandapam pos={[3.5, 0.6, -20.5]} rotY={0.15} w={2.8} h={2.5} />
    <TiledHouse pos={[-5.2, 0.6, -22]} rotY={-0.1} />
    <Water w={280} l={14} pos={[0, 0.05, -11]} color={0x2e686b} flow={[1, 0]} speed={1.4} scale={28} />
    <WoodenBoat pos={[2.2, 0.08, -7.5]} rotY={0.28} scale={1.1} />
    <Rocks3D spots={[[-2.6, 0.1, -3.5, 0.55], [-1.8, 0.1, -4.2, 0.42], [2.4, 0.1, -3.2, 0.5], [3.6, 0.1, -4.5, 0.65]]} />
    <Palms spots={[[-10, 0.6, -21, 8], [-3, 0.6, -22, 7.2], [5, 0.6, -21, 8.5], [12, 0.6, -22, 7.5]]} seed={44} />
    <LushTrees spots={[[-7.5, 0.6, -21, 5.5], [0.5, 0.6, -22, 5.2], [8.5, 0.6, -21, 5.8]]} seed={77} />
    <ActorNode actor={cotton} pos={[0.38, 0, 0.15]} rotY={-0.32} update={(t, a) => { a.bone('handR').getWorldPosition(hand); return null; }} />
    <Fall count={85} t0={33.15 - T0} t1={34.95 - T0} spread={0.022} jitter={0.01} size={0.0038} color={0xdcc28e} floor={0.0} fromFn={() => [hand.x - 0.02, hand.y - 0.03, hand.z + 0.02]} seed={9} />
    <Title3D text="ISUKA" t0={C.isuka - T0} t1={C.isuka2 + 0.35 - T0} pos={[0.26, 1.24, 0.10]} size={0.16} depth={0.05} color={0xf2d394} rough={0.7} from={[0, -0.3, 0]} />
    <primitive object={block} />
    <Puffs pos={[-0.62, 0.05, -0.45]} color={0xdcc497} count={22} bursts={[C.isuka2 + 0.42 - T0]} life={1.5} spread={0.65} rise={0.28} size={0.42} grow={2} opacity={0.48} />
    <Title3D text="?" t0={C.kadataru - T0} pos={[-0.60, 1.15, -0.45]} size={0.38} depth={0.09} color={0xf2c14e} metal={0.7} rough={0.3} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [31.60, [0.45, 1.35, 3.45]],
        [33.10, [0.35, 1.05, 2.55]],
        [C.isuka, [0.32, 1.12, 2.65]],
        [C.isuka2, [0.05, 1.35, 3.65]],
        [C.anicutQ, [-0.05, 1.38, 3.75]],
        [37.10, [-0.08, 1.40, 3.80]]
      ]);
      const look = track(a, [
        [31.60, [0.32, 0.85, 0.15]],
        [33.10, [0.28, 0.68, 0.35]],
        [C.isuka, [0.22, 0.92, 0.15]],
        [C.isuka2, [-0.10, 0.85, -0.20]],
        [37.10, [-0.12, 0.88, -0.20]]
      ]);
      const sh = shake(a, C.isuka2 + 0.42, 0.025, 0.38);
      return { pos: [pos[0] + sh[0], pos[1] + sh[1], pos[2]], look, fov: 40 };
    }} />
  </>);
}

// ================================================================ S8 (37.10 - 45.35) Full 3D Ancient Kallanai Chola Weir World
export function S8({ shot }) {
  const T0 = shot.start;
  const cotton = useActor('cotton', 'cotton', a => {
    withTopi(a);
    a.play('walk', -2, { speed: 0.72 })
     .play('inspectStone', C.nilabadi - 0.85 - T0, { fade: 0.55 });
  }, { seed: 10 });
  const cx = (t) => {
    const a = Math.min(t + T0, C.nilabadi - 0.8);
    return -13.2 + 0.55 * (a - 37.10);
  };

  return (<>
    <Env intensity={0.5} bg={0x82b0c4} sky={{ zenith: '#1b558c', mid: '#5492bf', horizon: '#dfd2b0', clouds: 0.30, seed: 81 }} />
    <fog attach="fog" args={[0xb0c4c4, 65, 300]} />
    <hemisphereLight args={[0xe4f2ff, 0x4e6232, 0.52]} />
    <Sun pos={[-10, 16, 16]} target={[0, 1, 0]} intensity={3.2} color={0xfff0d6} size={18} />
    <MountainRange3D radius={175} height={38} baseColor={0x345e42} peakColor={0x6a7560} mistColor={0xb0c4c4} seed={83} layers={2} />
    <Clouds3D count={14} radius={150} y={44} seed={84} />
    <Ground tex={sand(0xbfae82, 0x8f7c52, 61)} size={360} rep={68} y={-0.25} />
    <mesh position={[-28, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[36, 360]} /><meshStandardMaterial color={0x527832} roughness={0.95} /></mesh>
    <mesh position={[28, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[36, 360]} /><meshStandardMaterial color={0x527832} roughness={0.95} /></mesh>
    <GhatWall length={40} steps={3} pos={[-10.5, 0, 4]} rotY={Math.PI / 2} />
    <Mandapam pos={[-14.5, 0.15, -3.5]} rotY={Math.PI / 3} w={3.2} h={2.8} />
    <Mandapam pos={[14.5, 0.15, -2.5]} rotY={-Math.PI / 3} w={2.8} h={2.6} />
    <Water w={20} l={180} pos={[0, 1.15, -91]} color={0x285e5c} flow={[0, 1]} speed={1.2} scale={20} />
    <Water w={20} l={180} pos={[0, 0.12, 93]} color={0x265250} flow={[0, 1]} speed={2.4} scale={20} />
    <Weir length={20} height={1.15} width={2.5} pos={[0, 0, 0]} ancient flow={1} />
    <WoodenBoat pos={[4.5, 1.18, -12]} rotY={0.35} scale={1.1} />
    <Rocks3D spots={[[-7.5, 0.15, 5.5, 0.65], [7.2, 0.15, 6.2, 0.7], [-5.2, 0.15, 8.2, 0.5], [5.8, 0.15, 9.5, 0.6]]} />
    <Puffs pos={[0, 0.25, 4.1]} color={0xffffff} count={55} rate={18} life={1.4} spread={7.5} rise={0.48} size={0.55} grow={1.5} opacity={0.22} wind={[0, 0.1, 0.6]} />
    <Palms spots={[[-13, 0.4, -6, 8], [-15, 0.4, 5, 9], [-12, 0.4, 13, 7], [13, 0.4, -4, 8], [15, 0.4, 8, 9]]} seed={70} />
    <LushTrees spots={[[-16, 0.2, -10, 6.2], [-17, 0.2, 1, 5.8], [16, 0.2, -9, 6.0], [17, 0.2, 3, 5.6]]} seed={85} />
    <Title3D text="TAMIL NADU" t0={C.tamil - T0} t1={C.karikala - 0.15 - T0} pos={[0, 3.6, 0]} size={0.38} depth={0.10} color={0xf6eed8} />
    <Title3D text="2,000 YEARS" t0={C.y2000 - T0} t1={C.nilabadi - 0.1 - T0} pos={[0, 4.05, -0.5]} size={0.32} depth={0.08} color={0xf2c14e} metal={0.65} rough={0.3} />
    <Title3D text="KALLANAI" t0={C.kallanai - T0} t1={C.nilabadi + 0.3 - T0} pos={[0, 3.35, -0.5]} size={0.44} depth={0.12} color={0xf4e8ce} rough={0.5} />
    <ActorNode actor={cotton} update={(t, a) => {
      a.root.position.set(cx(t), 0.18, 1.9);
      a.root.rotation.y = (t + T0) < C.nilabadi - 0.8 ? Math.PI / 2 : Math.PI * 0.72;
      return null;
    }} />
    <Cam fn={t => {
      const a = t + T0;
      const pos = track(a, [
        [37.10, [0.5, 6.2, 17.5]],
        [C.karikala, [0.0, 4.8, 15.2]],
        [C.kallanai, [0.0, 4.5, 14.8]],
        [C.nilabadi, [-8.6, 1.72, 6.0]],
        [C.nilabadiHit, [-8.5, 1.62, 5.5]],
        [45.35, [-8.4, 1.62, 5.3]]
      ]);
      const look = track(a, [
        [37.10, [0, 1.9, 0]],
        [C.karikala, [0, 2.3, -0.3]],
        [C.kallanai, [0, 2.4, -0.5]],
        [C.nilabadi, [-10.35, 1.18, 1.4]],
        [C.nilabadiHit, [-10.25, 1.20, 1.2]],
        [45.35, [-10.15, 1.20, 1.1]]
      ]);
      return { pos, look, fov: track(a, [[37.10, 44], [C.kallanai, 45], [C.nilabadi, 42], [45.35, 42]]) };
    }} />
  </>);
}
