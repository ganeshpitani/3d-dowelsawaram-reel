// Reusable 3D sets: rooms with real wall thickness, ground, river, stone weir with an overflow sheet,
// paddy fields, mud huts, palms, kiln smoke.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useLocal, palmGeometry, foliageMat, deadTreeGeometry, useWaterMaterial } from './props.jsx';
import { plaster, wood, stoneBlocks, tiles, repeat, fbm, mud } from './textures.js';
import { rng, clamp, spring, smooth } from './lib.js';

const std = (o) => new THREE.MeshStandardMaterial(o);

// ---------------------------------------------------------------- interior room (walls have thickness, skirting, ceiling beams)
export function Room({ w = 4, d = 4, h = 3, wall = plaster(0xe8dcc4, 0xbca783, 2), floor = tiles(0x8a3b2a, 0x5e261a, 19, 4), wallRepeat = [2, 1.5], floorRepeat = [3, 3],
  skirting = 0x7a2f22, beams = true, window: win = null, door = null, back = true, left = true, right = true, ceiling = true }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const wr = repeat(wall, ...wallRepeat), fr = repeat(floor, ...floorRepeat);
    const wm = std({ ...wr, roughness: 0.92 }), fm = std({ ...fr, roughness: 0.45, metalness: 0.0 });
    const T = 0.18;
    const add = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; grp.add(m); return m; };
    add(new THREE.BoxGeometry(w + 2 * T, 0.1, d + 2 * T), fm, 0, -0.05, 0);
    // back wall, optionally with a window opening
    const wallWithHole = (len, hole) => {
      if (!hole) return [new THREE.BoxGeometry(len, h, T)];
      const [hx, hy, hw, hh] = hole; const parts = [];
      const L = (len / 2 + hx - hw / 2), R = (len / 2 - hx - hw / 2);
      if (L > 0) { const b = new THREE.BoxGeometry(L, h, T); b.translate(-len / 2 + L / 2, 0, 0); parts.push(b); }
      if (R > 0) { const b = new THREE.BoxGeometry(R, h, T); b.translate(len / 2 - R / 2, 0, 0); parts.push(b); }
      const bot = hy - hh / 2 + h / 2, top = h / 2 - (hy + hh / 2);
      if (bot > 0) { const b = new THREE.BoxGeometry(hw, bot, T); b.translate(hx, -h / 2 + bot / 2, 0); parts.push(b); }
      if (top > 0) { const b = new THREE.BoxGeometry(hw, top, T); b.translate(hx, h / 2 - top / 2, 0); parts.push(b); }
      return parts;
    };
    if (back) for (const p of wallWithHole(w + 2 * T, win && win.wall === 'back' ? win.rect : null)) add(p, wm, 0, h / 2, -d / 2 - T / 2);
    if (left) for (const p of wallWithHole(d, win && win.wall === 'left' ? win.rect : null)) add(p, wm, -w / 2 - T / 2, h / 2, 0, Math.PI / 2);
    if (right) for (const p of wallWithHole(d, door ? door : null)) add(p, wm, w / 2 + T / 2, h / 2, 0, -Math.PI / 2);
    if (ceiling) add(new THREE.BoxGeometry(w + 2 * T, 0.12, d + 2 * T), std({ color: 0xd9cdb5, roughness: 0.95 }), 0, h + 0.06, 0);
    // skirting band (painted, as in village homes)
    const sk = std({ color: skirting, roughness: 0.7 });
    if (back) add(new THREE.BoxGeometry(w, 0.22, 0.02), sk, 0, 0.11, -d / 2 + 0.01);
    if (left) add(new THREE.BoxGeometry(0.02, 0.22, d), sk, -w / 2 + 0.01, 0.11, 0);
    if (right) add(new THREE.BoxGeometry(0.02, 0.22, d), sk, w / 2 - 0.01, 0.11, 0);
    if (beams && ceiling) { const bm = std({ ...repeat(wood(0x5a3620, 0x2e1a0e, 9, 2), 1, 4), roughness: 0.7 });
      for (let i = -2; i <= 2; i++) add(new THREE.BoxGeometry(0.14, 0.16, d + 0.3), bm, i * w / 5, h - 0.08, 0); }
    if (win) {   // wooden window frame with bars
      const [hx, hy, hw, hh] = win.rect; const fmw = std({ color: 0x3e2614, roughness: 0.6 });
      const z = -d / 2 - T / 2;
      const fr2 = (bw, bh, x, y) => { const m = add(new THREE.BoxGeometry(bw, bh, T + 0.04), fmw, 0, 0, 0); if (win.wall === 'back') m.position.set(x, y, z); else { m.position.set(-w / 2 - T / 2, y, x); m.rotation.y = Math.PI / 2; } };
      fr2(hw + 0.12, 0.08, hx, hy + hh / 2); fr2(hw + 0.12, 0.08, hx, hy - hh / 2); fr2(0.08, hh, hx - hw / 2, hy); fr2(0.08, hh, hx + hw / 2, hy);
      for (let i = 1; i < 6; i++) { const m = add(new THREE.CylinderGeometry(0.012, 0.012, hh, 8), std({ color: 0x222222, metalness: 0.7, roughness: 0.4 }), 0, 0, 0); const x = hx - hw / 2 + hw * i / 6; if (win.wall === 'back') m.position.set(x, hy, z); else m.position.set(-w / 2 - T / 2, hy, x); }
    }
    return grp;
  }, []);
  return <primitive object={g} />;
}

// ---------------------------------------------------------------- ground
export function Ground({ tex, size = 200, rep = 40, color = 0xffffff, y = 0, rough = 0.95, displace = 0 }) {
  const m = useMemo(() => {
    const t = repeat(tex, rep, rep);
    const geo = new THREE.PlaneGeometry(size, size, displace ? 160 : 1, displace ? 160 : 1);
    if (displace) {
      const n = fbm(128, 4, 4, 77); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = (p.getX(i) / size + 0.5), v = (p.getY(i) / size + 0.5); const ix = Math.floor(u * 127), iy = Math.floor(v * 127); p.setZ(i, (n[iy * 128 + ix] - 0.5) * displace); }
      geo.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(geo, std({ ...t, color, roughness: rough }));
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.receiveShadow = true;
    return mesh;
  }, []);
  return <primitive object={m} />;
}

// ---------------------------------------------------------------- river: a long water strip with sandy banks
export function Water({ w = 60, l = 400, pos = [0, 0, 0], rotY = 0, color = 0x4a7672, flow = [0, 1], speed = 0.6, scale = 20, opacity = 1 }) {
  const mat = useWaterMaterial({ color, flow, speed, scale, opacity });
  return (<mesh position={pos} rotation={[-Math.PI / 2, 0, rotY]} receiveShadow material={mat}><planeGeometry args={[w, l]} /></mesh>);
}

// ---------------------------------------------------------------- stone weir (anicut) with an overflow sheet
export function Weir({ length = 40, height = 1.6, width = 3, pos = [0, 0, 0], rotY = 0, flow = 1, ancient = false, built = 1, segments = 14 }) {
  const parts = useMemo(() => {
    const grp = new THREE.Group();
    const st = repeat(stoneBlocks(ancient ? 0x8c8070 : 0xa79d8c, ancient ? 0x5a5044 : 0x6e665a, 0xbdb3a0, ancient ? 23 : 5, 5, 4), length / 6, 1.2);
    const sm = std({ ...st, roughness: 0.92 });
    // body: trapezoid profile extruded along x
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2 - 1.2, 0); shape.lineTo(-width / 2, height); shape.lineTo(width / 2, height); shape.lineTo(width / 2 + 2.2, 0); shape.lineTo(-width / 2 - 1.2, 0);
    const body = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
    body.rotateY(Math.PI / 2); body.translate(-length / 2, 0, 0);
    // planar UVs from world xz/xy so the block texture lands sensibly
    const p = body.attributes.position, uv = body.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6, (p.getY(i) + p.getZ(i) * 0.5) / 1.4);
    body.computeVertexNormals();
    const bm = new THREE.Mesh(body, sm); bm.castShadow = true; bm.receiveShadow = true; grp.add(bm);
    // coping stones on top (individual blocks for silhouette)
    const r = rng(ancient ? 9 : 4);
    const blocks = [];
    for (let x = -length / 2 + 0.4; x < length / 2; x += 0.85 + r() * 0.2) {
      const b = new THREE.BoxGeometry(0.8, 0.22 + r() * 0.08, width * (0.9 + r() * 0.1)); b.translate(x, height + 0.1, (r() - 0.5) * 0.1);
      b.rotateY(0); blocks.push(b);
    }
    const cop = new THREE.Mesh(mergeGeometries(blocks), std({ ...repeat(stoneBlocks(0x9a907f, 0x635b4f, 0xb5ab98, 31, 2, 2), 1, 1), roughness: 0.9 })); cop.castShadow = true; cop.receiveShadow = true;
    grp.add(cop);
    grp.userData.blocks = cop;
    return grp;
  }, []);
  const sheetMat = useWaterMaterial({ color: 0x9fc4c0, flow: [0, -1], speed: 3.5, scale: 4, opacity: 0.88 });
  const foam = useMemo(() => {
    const n = fbm(256, 8, 4, 41);
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); const img = c.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) { const v = clamp((n[i] - 0.35) * 2.6); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = v * 255; }
    c.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(length / 3, 1);
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, depthWrite: false, color: 0xffffff });
  }, []);
  const sheet = useMemo(() => {
    // overflow: curved sheet from the crest down the downstream face
    const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(new THREE.Vector2(width / 2 + u * 2.3, height + 0.26 - Math.pow(u, 1.4) * (height + 0.2))); }
    const geo = new THREE.PlaneGeometry(length, 1, 1, 10);
    const pp = geo.attributes.position;
    for (let j = 0; j <= 10; j++) for (let i = 0; i <= 1; i++) { const k = j * 2 + i; const q = pts[j]; pp.setXYZ(k, (i - 0.5) * length, q.y, q.x); }
    geo.computeVertexNormals();
    return geo;
  }, []);
  const refs = useMemo(() => ({ s: null, f: null }), []);
  useLocal((t) => {
    const k = typeof flow === 'function' ? flow(t) : flow;
    if (refs.s) { refs.s.visible = k > 0.02; refs.s.scale.set(1, 1, 1); sheetMat.opacity = 0.85 * clamp(k * 1.5); }
    if (refs.f) { refs.f.visible = k > 0.02; foam.map.offset.set(t * 0.05, -t * 0.7); foam.opacity = clamp(k); }
    const b = typeof built === 'function' ? built(t) : built;
    parts.userData.blocks.visible = b > 0.5;
  });
  return (<group position={pos} rotation={[0, rotY, 0]}>
    <primitive object={parts} />
    <mesh ref={o => (refs.s = o)} geometry={sheet} material={sheetMat} />
    <mesh ref={o => (refs.f = o)} position={[0, 0.06, width / 2 + 2.9]} rotation={[-Math.PI / 2, 0, 0]} material={foam}><planeGeometry args={[length, 2.4]} /></mesh>
  </group>);
}

// ---------------------------------------------------------------- paddy field: instanced blades with a growth wave
export function Paddy({ x0 = -10, x1 = 10, z0 = -10, z1 = 10, step = 0.28, growth = 1, origin = [0, 0], waveSpeed = 8, height = 0.7, seed = 3, color = 0x5f9a2e, golden = 0, y = 0 }) {
  const mesh = useMemo(() => {
    // one clump = 5 bent blades
    const blades = [];
    for (let b = 0; b < 5; b++) {
      const g = new THREE.PlaneGeometry(0.025, 1, 1, 4); g.translate(0, 0.5, 0);
      const p = g.attributes.position;
      const a = b / 5 * Math.PI * 2, lean = 0.25 + 0.1 * b % 0.3;
      for (let i = 0; i < p.count; i++) { const v = p.getY(i); p.setX(i, p.getX(i) * (1 - v * 0.7) + Math.cos(a) * lean * v * v); p.setZ(i, Math.sin(a) * lean * v * v); }
      g.computeVertexNormals(); blades.push(g);
    }
    const geo = mergeGeometries(blades);
    const pos = []; const r = rng(seed);
    for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) pos.push([x + (r() - 0.5) * step * 0.4, z + (r() - 0.5) * step * 0.4, r()]);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.75, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(geo, mat, pos.length);
    im.userData.pos = pos; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
    const c = new THREE.Color();
    pos.forEach((p, i) => { c.setHSL(0.24 + p[2] * 0.05 - golden * 0.12, 0.55 + p[2] * 0.15, 0.28 + p[2] * 0.1 + golden * 0.12); im.setColorAt(i, c); });
    return im;
  }, []);
  const M = useMemo(() => new THREE.Matrix4(), []), Q = useMemo(() => new THREE.Quaternion(), []), S = useMemo(() => new THREE.Vector3(), []), P = useMemo(() => new THREE.Vector3(), []), E = useMemo(() => new THREE.Euler(), []);
  useLocal((t) => {
    const gfun = typeof growth === 'function' ? growth : null;
    mesh.userData.pos.forEach((p, i) => {
      let k;
      if (gfun) { const d = Math.hypot(p[0] - origin[0], p[1] - origin[1]); k = gfun(t, d / waveSpeed, p[2]); }
      else k = growth;
      const h = Math.max(0.001, k) * height * (0.75 + p[2] * 0.5);
      E.set(0.06 * Math.sin(t * 1.6 + p[0] * 0.4 + p[1] * 0.2), p[2] * 6, 0.06 * Math.cos(t * 1.3 + p[0] * 0.3));
      Q.setFromEuler(E); S.set(h * 0.9, h, h * 0.9); P.set(p[0], y, p[1]);
      M.compose(P, Q, S); mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}

// ---------------------------------------------------------------- mud hut with thatched cone roof
export function Hut({ pos = [0, 0, 0], r = 1.6, h = 1.9, rotY = 0, seed = 1 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const mm = repeat(mud(0xa8784c, 0x6e4a2a, 13 + seed), 3, 1);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h, 28, 1, true), std({ ...mm, roughness: 0.95, side: THREE.DoubleSide })); wall.position.y = h / 2; wall.castShadow = wall.receiveShadow = true; grp.add(wall);
    const roofGeo = new THREE.ConeGeometry(r * 1.45, h * 1.0, 28, 6); const p = roofGeo.attributes.position; const rr = rng(seed);
    for (let i = 0; i < p.count; i++) { const k = 1 + (rr() - 0.5) * 0.06; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    roofGeo.computeVertexNormals();
    const roof = new THREE.Mesh(roofGeo, std({ ...repeat(fbmTex(0xb79a5a, 0x6e5a30, seed), 6, 3), roughness: 1 })); roof.position.y = h + h * 0.45; roof.castShadow = roof.receiveShadow = true; grp.add(roof);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.3), std({ color: 0x24170e, roughness: 1 })); door.position.set(0, 0.65, r * 1.01); grp.add(door);
    grp.position.fromArray(pos); grp.rotation.y = rotY;
    return grp;
  }, []);
  return <primitive object={g} />;
}
function fbmTex(a, b, seed) {
  // straw streaks
  const S = 256, n = fbm(S, 16, 3, seed + 50);
  const ca = new THREE.Color(a), cb = new THREE.Color(b);
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'); const img = c.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const x = i % S; const s = 0.5 + 0.5 * Math.sin(x * 0.9 + n[i] * 12); const col = ca.clone().lerp(cb, s * 0.6 + n[i] * 0.3); img.data[i * 4] = col.r * 255; img.data[i * 4 + 1] = col.g * 255; img.data[i * 4 + 2] = col.b * 255; img.data[i * 4 + 3] = 255; }
  c.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map: t };
}

// ---------------------------------------------------------------- scattered palms / dead trees
export function Palms({ spots, seed = 1 }) {
  const items = useMemo(() => {
    const mat = foliageMat();
    return spots.map((s, i) => { const m = new THREE.Mesh(palmGeometry(seed + i, s[3] || 7), mat); m.position.set(s[0], s[1], s[2]); m.rotation.y = i * 1.7; m.castShadow = true; return m; });
  }, []);
  useLocal((t) => { items.forEach((m, i) => { m.rotation.z = 0.015 * Math.sin(t * 0.9 + i); }); });
  return <>{items.map((m, i) => <primitive key={i} object={m} />)}</>;
}
export function DeadTrees({ spots, seed = 1 }) {
  const items = useMemo(() => {
    const mat = std({ color: 0x4a3626, roughness: 0.95 });
    return spots.map((s, i) => { const m = new THREE.Mesh(deadTreeGeometry(seed + i * 3, s[3] || 3), mat); m.position.set(s[0], s[1], s[2]); m.rotation.y = i * 2.1; m.castShadow = true; return m; });
  }, []);
  return <>{items.map((m, i) => <primitive key={i} object={m} />)}</>;
}

// ---------------------------------------------------------------- puffs: smoke, dust, lime powder, spray (billboard sprites)
const puffTex = (() => { let t; return () => { if (t) return t; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128); t = new THREE.CanvasTexture(cv); return t; }; })();
// emitter: bursts at times `bursts` (or continuous if rate>0)
export function Puffs({ pos = [0, 0, 0], color = 0xffffff, count = 40, bursts = [], rate = 0, life = 2.2, spread = 0.6, rise = 0.6, size = 0.6, grow = 2.0, opacity = 0.5, seed = 2, wind = [0.2, 0, 0] }) {
  const sprites = useMemo(() => {
    const r = rng(seed);
    const mat = () => new THREE.SpriteMaterial({ map: puffTex(), color, transparent: true, depthWrite: false, opacity: 0 });
    return Array.from({ length: count }, (_, i) => { const s = new THREE.Sprite(mat()); s.userData = { r: [r(), r(), r(), r()], i }; return s; });
  }, []);
  useLocal((t) => {
    sprites.forEach((s, i) => {
      const [a, b, c, d] = s.userData.r;
      let born;
      if (rate > 0) { const per = count / rate; born = Math.floor((t - i / rate) / per) * per + i / rate; }
      else { const bi = i % Math.max(1, bursts.length); born = bursts.length ? bursts[bi] + d * 0.15 : -99; }
      const age = t - born;
      if (age < 0 || age > life) { s.visible = false; return; }
      const u = age / life;
      s.visible = true;
      const ang = a * Math.PI * 2, rad = spread * Math.sqrt(b) * (0.4 + 0.6 * Math.sqrt(u));
      s.position.set(pos[0] + Math.cos(ang) * rad + wind[0] * age, pos[1] + rise * age * (0.6 + c * 0.8) + wind[1] * age, pos[2] + Math.sin(ang) * rad + wind[2] * age);
      const sc = size * (0.5 + c * 0.5) * (1 + grow * u);
      s.scale.set(sc, sc, sc);
      s.material.opacity = opacity * Math.sin(Math.min(1, u * 4) * Math.PI / 2) * (1 - u);
      s.material.rotation = d * 6 + age * 0.2;
    });
  });
  return <>{sprites.map((s, i) => <primitive key={i} object={s} />)}</>;
}

// falling particles that land (sand from a hand, petals, rice grains)
export function Fall({ from = [0, 1, 0], count = 60, t0 = 0, t1 = 3, spread = 0.03, color = 0xd8bf8e, size = 0.004, floor = 0, geo = 'ico', seed = 3, jitter = 0.02, fromFn = null }) {
  const mesh = useMemo(() => {
    const g = geo === 'petal' ? new THREE.CircleGeometry(size, 6) : geo === 'grain' ? new THREE.CapsuleGeometry(size * 0.45, size * 1.4, 2, 6) : new THREE.IcosahedronGeometry(size, 0);
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.7, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(g, m, count); im.frustumCulled = false; im.castShadow = geo !== 'ico';
    const r = rng(seed); im.userData.p = Array.from({ length: count }, () => [r(), r(), r(), r()]);
    if (geo === 'petal') { const c = new THREE.Color(); im.userData.p.forEach((p, i) => { c.set(p[3] < 0.3 ? 0xf8f3e6 : p[3] < 0.65 ? 0xf29a12 : 0xf5b820); im.setColorAt(i, c); }); }
    return im;
  }, []);
  const M = useMemo(() => new THREE.Matrix4(), []), E = useMemo(() => new THREE.Euler(), []), Qq = useMemo(() => new THREE.Quaternion(), []), V = useMemo(() => new THREE.Vector3(), []), S1 = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  useLocal((t) => {
    mesh.userData.p.forEach((p, i) => {
      const born = t0 + p[0] * (t1 - t0);
      const age = t - born;
      const src = fromFn ? fromFn(born) : from;
      if (age < 0) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); return; }
      const g = geo === 'petal' ? 0.9 : 9.8;
      let y = src[1] - 0.5 * g * age * age * (geo === 'petal' ? 0.15 : 1) - (geo === 'petal' ? age * 0.25 : 0);
      const flutter = geo === 'petal' ? 0.08 * Math.sin(age * 5 + p[1] * 9) : 0;
      let x = src[0] + (p[1] - 0.5) * spread + (p[3] - 0.5) * jitter * age * 10 + flutter;
      let z = src[2] + (p[2] - 0.5) * spread + flutter * 0.5;
      if (y < floor) y = floor + 0.001;
      E.set(age * 3 + p[1] * 6, p[2] * 6, age * 2); Qq.setFromEuler(E);
      V.set(x, y, z); M.compose(V, Qq, S1); mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}
