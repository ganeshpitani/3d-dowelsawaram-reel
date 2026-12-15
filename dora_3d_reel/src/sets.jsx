// Full 3D World Environment Modules built with Three.js + React:
// - MountainRange3D: multi-layered displaced 3D Eastern Ghats mountain ridges with vertex-colored rocky peaks & forested slopes
// - Clouds3D: sculpted 3D cloud clusters drifting across the sky
// - LushTrees / BanyanTree: 3D branching tropical neem/banyan trees with layered foliage canopies
// - Rocks3D / Reeds3D: instanced 3D boulders & riverbank reeds
// - WoodenBoat: 3D Godavari country boat (nava) with curved hull, ribs, seats & bamboo pole
// - TiledHouse / Mandapam / Well3D / BullockCart / Bookshelf3D / PaddyBunds
// - Room (thick 3D walls, pilasters, recessed arched niches, shuttered windows, ceiling beams)
// - VillageWall, GhatWall, Weir (with masonry piers & sluice wheels), Ground, Water, Paddy, Hut, Palms, DeadTrees, Puffs, Fall
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useLocal, palmGeometry, foliageMat, deadTreeGeometry, useWaterMaterial } from './props.jsx';
import { plaster, wood, stoneBlocks, brickWall, tiles, repeat, fbm, mud } from './textures.js';
import { rng, clamp } from './lib.js';

const std = (o) => new THREE.MeshStandardMaterial(o);

// ---------------------------------------------------------------- 3D Multi-Layered Displaced Mountain Range
export function MountainRange3D({
  radius = 160, height = 34, baseColor = 0x3b5944, peakColor = 0x7d7463,
  mistColor = 0x6f8d8e, seed = 29, y = -1.5, layers = 2
}) {
  const grp = useMemo(() => {
    const g = new THREE.Group();
    const r = rng(seed);
    for (let L = 0; L < layers; L++) {
      const rad = radius * (1 + L * 0.36);
      const hgt = height * (1 + L * 0.45);
      const segs = 180, rings = 22;
      const geo = new THREE.CylinderGeometry(rad * 0.85, rad * 1.08, hgt, segs, rings, true);
      const pos = geo.attributes.position;
      const col = new Float32Array(pos.count * 3);
      const cBase = new THREE.Color(baseColor).lerp(new THREE.Color(mistColor), L * 0.42);
      const cPeak = new THREE.Color(peakColor).lerp(new THREE.Color(mistColor), L * 0.42);
      const cMist = new THREE.Color(mistColor);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        const u = clamp((vy + hgt / 2) / hgt, 0, 1);
        const ang = Math.atan2(vz, vx);
        // Multi-octave 3D craggy ridge profile
        const n1 = Math.sin(ang * 3 + seed + L * 1.7) * 0.30;
        const n2 = Math.cos(ang * 7 - seed * 0.5 + L * 2.3) * 0.19;
        const n3 = Math.sin(ang * 15 + L * 4.1) * 0.11;
        const n4 = Math.cos(ang * 31 + seed * 1.3) * 0.055;
        const n5 = Math.sin(ang * 53 + u * 6.0) * 0.025 * u;
        const ridge = clamp(0.46 + n1 + n2 + n3 + n4 + n5, 0.14, 1.18);
        const radialJagged = 1.0 - u * 0.15 + Math.sin(ang * 13 + u * 7 + L) * 0.04 * (1 - u) + Math.cos(ang * 27 + u * 11) * 0.018;
        pos.setXYZ(i, vx * radialJagged, u * hgt * ridge, vz * radialJagged);

        tmp.copy(cMist).lerp(cBase, clamp(u * 2.3, 0, 1)).lerp(cPeak, clamp((u - 0.50) * 2.1, 0, 1));
        const shade = 0.85 + 0.15 * Math.sin(ang * 23 + u * 10);
        col[i * 3] = tmp.r * shade;
        col[i * 3 + 1] = tmp.g * shade;
        col[i * 3 + 2] = tmp.b * shade;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true, roughness: 0.95, metalness: 0.0, side: THREE.BackSide
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.y = r() * Math.PI * 2;
      mesh.position.y = y;
      g.add(mesh);
    }
    return g;
  }, []);
  return <primitive object={grp} />;
}

// Keep HillRidge alias for backwards compatibility
export function HillRidge(props) {
  return <MountainRange3D {...props} />;
}

// ---------------------------------------------------------------- 3D Volumetric Cloud Clusters
export function Clouds3D({ count = 14, radius = 150, y = 42, spreadY = 12, color = 0xfaf6ee, seed = 77 }) {
  const grp = useMemo(() => {
    const g = new THREE.Group();
    const r = rng(seed);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.98, metalness: 0, transparent: true, opacity: 0.88 });
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + r() * 0.35;
      const dist = radius * (0.75 + r() * 0.45);
      const cg = new THREE.Group();
      const puffs = 4 + Math.floor(r() * 4);
      for (let p = 0; p < puffs; p++) {
        const rad = 3.2 + r() * 3.8;
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 2), mat);
        m.position.set((p - puffs / 2) * 3.6 + (r() - 0.5) * 2, (r() - 0.5) * 1.8, (r() - 0.5) * 2.5);
        m.scale.set(1.3, 0.58 + r() * 0.25, 0.9);
        cg.add(m);
      }
      cg.position.set(Math.cos(ang) * dist, y + (r() - 0.5) * spreadY, Math.sin(ang) * dist);
      cg.lookAt(0, cg.position.y, 0);
      cg.userData = { ang, dist, speed: 0.004 + r() * 0.004 };
      g.add(cg);
    }
    return g;
  }, []);
  useLocal((t) => {
    grp.children.forEach(c => {
      const a = c.userData.ang + t * c.userData.speed;
      c.position.x = Math.cos(a) * c.userData.dist;
      c.position.z = Math.sin(a) * c.userData.dist;
    });
  });
  return <primitive object={grp} />;
}

// ---------------------------------------------------------------- 3D Lush Tropical Neem / Banyan Trees
export function LushTrees({ spots, seed = 10, autumn = false }) {
  const grp = useMemo(() => {
    const g = new THREE.Group();
    const r = rng(seed);
    const trunkMat = std({ ...repeat(wood(0x5c422c, 0x362416, seed, 3), 1, 2), roughness: 0.92 });
    const leafCols = autumn ? [0x7e6d36, 0x6a5c2d, 0x8e773a] : [0x316622, 0x3d7828, 0x26521b, 0x4c8832];

    spots.forEach((s, idx) => {
      const h = s[3] || 5.2;
      const tg = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.042, h * 0.075, h * 0.56, 9), trunkMat);
      trunk.position.y = h * 0.28; trunk.castShadow = trunk.receiveShadow = true; tg.add(trunk);

      // 3 main diverging limbs
      for (let b = 0; b < 3; b++) {
        const ba = (b / 3) * Math.PI * 2 + r() * 0.5;
        const limb = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.02, h * 0.036, h * 0.34, 7), trunkMat);
        limb.position.set(Math.cos(ba) * h * 0.11, h * 0.58, Math.sin(ba) * h * 0.11);
        limb.rotation.set(Math.sin(ba) * 0.55, 0, -Math.cos(ba) * 0.55);
        limb.castShadow = true; tg.add(limb);
      }

      // Layered organic 3D foliage clusters with natural leaf-cluster displacement
      const lMat = std({ color: leafCols[idx % leafCols.length], roughness: 0.88 });
      for (let c = 0; c < 8; c++) {
        const ca = (c / 8) * Math.PI * 2 + r() * 0.4;
        const rad = h * (0.20 + r() * 0.10);
        const geo = new THREE.SphereGeometry(rad, 12, 9);
        const gp = geo.attributes.position;
        for (let vi = 0; vi < gp.count; vi++) {
          const d = 0.86 + 0.22 * Math.sin(gp.getX(vi) * 7 + c) * Math.cos(gp.getZ(vi) * 6 + idx);
          gp.setXYZ(vi, gp.getX(vi) * d, gp.getY(vi) * d, gp.getZ(vi) * d);
        }
        geo.computeVertexNormals();
        const puff = new THREE.Mesh(geo, lMat);
        const dist = c < 2 ? h * 0.06 : h * (0.17 + r() * 0.11);
        puff.position.set(Math.cos(ca) * dist, h * (c < 2 ? 0.86 : 0.72 + r() * 0.14), Math.sin(ca) * dist);
        puff.scale.set(1.12, 0.76 + r() * 0.18, 1.08);
        puff.castShadow = puff.receiveShadow = true;
        tg.add(puff);
      }
      tg.position.set(s[0], s[1], s[2]);
      tg.rotation.y = r() * Math.PI * 2;
      g.add(tg);
    });
    return g;
  }, []);
  return <primitive object={grp} />;
}

// ---------------------------------------------------------------- 3D Riverbank Boulders & Rocks
export function Rocks3D({ spots, color = 0x7e7568, seed = 51 }) {
  const m = useMemo(() => {
    const r = rng(seed);
    const geo = new THREE.DodecahedronGeometry(1, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 0.82 + 0.32 * Math.sin(p.getX(i) * 3.1 + p.getZ(i) * 2.7);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.72, p.getZ(i) * k);
    }
    geo.computeVertexNormals();
    const im = new THREE.InstancedMesh(geo, std({ color, roughness: 0.92 }), spots.length);
    im.castShadow = im.receiveShadow = true;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
    spots.forEach((s, i) => {
      const sc = s[3] || 0.6;
      E.set(r() * 0.5, r() * 6.28, r() * 0.5);
      Q.setFromEuler(E); P.set(s[0], s[1], s[2]); S.set(sc * (0.9 + r() * 0.5), sc * (0.6 + r() * 0.4), sc * (0.8 + r() * 0.5));
      M.compose(P, Q, S); im.setMatrixAt(i, M);
    });
    return im;
  }, []);
  return <primitive object={m} />;
}

// ---------------------------------------------------------------- 3D Godavari Country Boat (Nava)
export function WoodenBoat({ pos = [0, 0.08, 0], rotY = 0, scale = 1 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const wm = std({ ...repeat(wood(0x6b4324, 0x3b2210, 44, 4), 2, 1), roughness: 0.72 });
    const dark = std({ color: 0x352010, roughness: 0.85 });
    // Sculpted curved wooden hull
    const hullGeo = new THREE.CylinderGeometry(0.65, 0.42, 4.6, 16, 1, false, 0, Math.PI);
    hullGeo.rotateZ(Math.PI / 2);
    hullGeo.rotateX(Math.PI);
    const hp = hullGeo.attributes.position;
    for (let i = 0; i < hp.count; i++) {
      const x = hp.getX(i);
      const u = Math.abs(x) / 2.3;
      hp.setZ(i, hp.getZ(i) * (1 - 0.82 * u * u));
      hp.setY(i, hp.getY(i) * 0.65 + u * u * 0.38);
    }
    hullGeo.computeVertexNormals();
    const hull = new THREE.Mesh(hullGeo, wm); hull.castShadow = hull.receiveShadow = true; grp.add(hull);
    for (const sx of [-1.0, 0, 1.0]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.92), dark);
      seat.position.set(sx, 0.02, 0); seat.castShadow = true; grp.add(seat);
    }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 3.6, 8), std({ color: 0xb6975c, roughness: 0.8 }));
    pole.rotation.z = Math.PI / 2 + 0.08; pole.position.set(0.3, 0.12, 0.25); grp.add(pole);
    grp.position.fromArray(pos); grp.rotation.y = rotY; grp.scale.setScalar(scale);
    return grp;
  }, []);
  useLocal((t) => {
    g.position.y = pos[1] + 0.035 * Math.sin(t * 1.8 + pos[0]);
    g.rotation.z = 0.025 * Math.sin(t * 1.4 + pos[2]);
  });
  return <primitive object={g} />;
}

// ---------------------------------------------------------------- 3D Andhra Terracotta-Tiled Village House
export function TiledHouse({ pos = [0, 0, 0], rotY = 0, w = 4.2, d = 3.6, h = 2.5, wallColor = 0xe4d2af, seed = 21 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const wm = std({ ...repeat(plaster(wallColor, 0xb09870, seed), 2, 1), roughness: 0.92 });
    const rm = std({ ...repeat(brickWall(0xa8462c, 0x6e2a18, 0x481a0e, seed), 4, 2), roughness: 0.82 });
    const wd = std({ color: 0x4c2c16, roughness: 0.72 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wm);
    body.position.y = h / 2; body.castShadow = body.receiveShadow = true; grp.add(body);
    // Pitched terracotta roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.82, 1.45, 4), rm);
    roof.rotation.y = Math.PI / 4; roof.position.y = h + 0.70; roof.castShadow = roof.receiveShadow = true; grp.add(roof);
    // Front veranda platform + wooden pillars
    const porch = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.26, 1.2), std({ color: 0x9b7a54, roughness: 0.9 }));
    porch.position.set(0, 0.13, d / 2 + 0.55); porch.receiveShadow = true; grp.add(porch);
    for (const px of [-w * 0.42, 0, w * 0.42]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, h, 10), wd);
      col.position.set(px, h / 2, d / 2 + 0.95); col.castShadow = true; grp.add(col);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.75, 0.08), wd);
    door.position.set(0, 0.95, d / 2 + 0.02); grp.add(door);
    grp.position.fromArray(pos); grp.rotation.y = rotY;
    return grp;
  }, []);
  return <primitive object={g} />;
}

// ---------------------------------------------------------------- 3D Carved Stone Mandapam / Temple Pavilion
export function Mandapam({ pos = [0, 0, 0], rotY = 0, w = 3.2, h = 2.8, seed = 41 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const sm = std({ ...repeat(stoneBlocks(0xa89b86, 0x726756, 0xc4b8a2, seed, 4, 3), 2, 2), roughness: 0.88 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.45, w + 0.6), sm);
    base.position.y = 0.225; base.castShadow = base.receiveShadow = true; grp.add(base);
    for (const x of [-w * 0.42, w * 0.42]) for (const z of [-w * 0.42, w * 0.42]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, 0.28), sm);
      p.position.set(x, 0.45 + h / 2, z); p.castShadow = true; grp.add(p);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.35, w + 0.8), sm);
    roof.position.y = 0.45 + h + 0.17; roof.castShadow = true; grp.add(roof);
    // Stepped Dravidian shikara tower
    for (let s = 0; s < 3; s++) {
      const sw = (w + 0.2) * (0.76 - s * 0.22);
      const tier = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.55, sw), sm);
      tier.position.y = 0.45 + h + 0.35 + s * 0.52 + 0.27; tier.castShadow = true; grp.add(tier);
    }
    const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.88, roughness: 0.28 }));
    kalash.position.y = 0.45 + h + 2.05; grp.add(kalash);
    grp.position.fromArray(pos); grp.rotation.y = rotY;
    return grp;
  }, []);
  return <primitive object={g} />;
}

// ---------------------------------------------------------------- 3D Teak Bookshelf with Ledgers (Colonial Office / Museum)
export function Bookshelf3D({ pos = [0, 0, 0], rotY = 0, w = 1.35, h = 2.35, d = 0.38, seed = 7 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const wm = std({ ...repeat(wood(0x52301b, 0x28150b, seed, 4), 1, 2), roughness: 0.5 });
    const r = rng(seed);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), wm); back.position.set(0, h / 2, -d / 2); grp.add(back);
    for (const sx of [-w / 2, w / 2]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, d), wm);
      side.position.set(sx, h / 2, 0); side.castShadow = side.receiveShadow = true; grp.add(side);
    }
    const bookCols = [0x6e1f1c, 0x1e3f5a, 0x2c5234, 0x5c3c22, 0x7c5c24, 0x3a2844];
    for (let s = 0; s <= 4; s++) {
      const y = 0.1 + s * (h - 0.2) / 4;
      const sh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), wm);
      sh.position.set(0, y, 0); sh.castShadow = sh.receiveShadow = true; grp.add(sh);
      if (s < 4) {
        let bx = -w / 2 + 0.08;
        while (bx < w / 2 - 0.1) {
          const bw = 0.035 + r() * 0.035, bh = 0.26 + r() * 0.11;
          const bm = std({ color: bookCols[Math.floor(r() * bookCols.length)], roughness: 0.65 });
          const bk = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, d * 0.72), bm);
          bk.position.set(bx + bw / 2, y + 0.02 + bh / 2, 0.02);
          bk.castShadow = true; grp.add(bk);
          bx += bw + 0.008;
        }
      }
    }
    grp.position.fromArray(pos); grp.rotation.y = rotY;
    return grp;
  }, []);
  return <primitive object={g} />;
}

// ---------------------------------------------------------------- 3D Bullock Cart & Stone Well
export function BullockCart({ pos = [0, 0, 0], rotY = 0 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const wm = std({ ...repeat(wood(0x6e4a2a, 0x3e2614, 65, 3), 1, 1), roughness: 0.85 });
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 2.0), wm); bed.position.y = 0.65; bed.castShadow = true; grp.add(bed);
    for (const sx of [-0.52, 0.52]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 2.0), wm);
      rail.position.set(sx, 0.90, 0); rail.castShadow = true; grp.add(rail);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 8, 20), wm);
      wheel.rotation.y = Math.PI / 2; wheel.position.set(sx * 1.18, 0.56, 0); wheel.castShadow = true; grp.add(wheel);
      for (let sp = 0; sp < 4; sp++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 6), wm);
        spoke.rotation.x = sp * Math.PI / 4; spoke.position.set(sx * 1.18, 0.56, 0); grp.add(spoke);
      }
    }
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.8, 8), wm);
    shaft.rotation.x = Math.PI / 2; shaft.position.set(0, 0.65, 1.85); grp.add(shaft);
    grp.position.fromArray(pos); grp.rotation.y = rotY;
    return grp;
  }, []);
  return <primitive object={g} />;
}

export function Well3D({ pos = [0, 0, 0] }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const sm = std({ ...repeat(stoneBlocks(0x9a8d7a, 0x64594a, 0xbdb19c, 8, 3, 4), 2, 1), roughness: 0.92 });
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.92, 0.82, 20, 1, true), sm);
    wall.position.y = 0.41; wall.castShadow = wall.receiveShadow = true; grp.add(wall);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 8, 24), sm);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.82; grp.add(rim);
    const wm = std({ color: 0x5c3a1e, roughness: 0.8 });
    for (const sx of [-0.75, 0.75]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.35, 8), wm);
      post.position.set(sx, 1.35, 0); post.castShadow = true; grp.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.65, 8), wm);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.98, 0); grp.add(bar);
    grp.position.fromArray(pos); return grp;
  }, []);
  return <primitive object={g} />;
}

// ---------------------------------------------------------------- 3D Heritage Interior Room (with window shutters, niches, mouldings & ceiling beams)
export function Room({
  w = 4, d = 4, h = 3,
  wall = plaster(0xeadcc2, 0xc2ab84, 2),
  floor = tiles(0x8a3b2a, 0x5e261a, 19, 4),
  wallRepeat = [2.2, 1.6], floorRepeat = [3, 3],
  skirting = 0x742d20, trim = 0x5c3820,
  beams = true, pilasters = true, niches = [],
  window: win = null, door = null,
  back = true, left = true, right = true, front = false, ceiling = true
}) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const wr = repeat(wall, ...wallRepeat), fr = repeat(floor, ...floorRepeat);
    const wm = std({ ...wr, roughness: 0.90 });
    const fm = std({ ...fr, roughness: 0.44, metalness: 0.0 });
    const tm = std({ ...repeat(wood(trim, 0x2b170b, 15, 3), 1, 2), roughness: 0.62 });
    const sk = std({ color: skirting, roughness: 0.68 });
    const T = 0.24;

    const add = (geo, mat, x, y, z, ry = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.y = ry;
      m.castShadow = true; m.receiveShadow = true;
      grp.add(m); return m;
    };

    add(new THREE.BoxGeometry(w + 2 * T, 0.12, d + 2 * T), fm, 0, -0.06, 0);

    const wallWithHole = (len, hole) => {
      if (!hole) return [new THREE.BoxGeometry(len, h, T)];
      const [hx, hy, hw, hh] = hole; const parts = [];
      const L = (len / 2 + hx - hw / 2), R = (len / 2 - hx - hw / 2);
      if (L > 0.01) { const b = new THREE.BoxGeometry(L, h, T); b.translate(-len / 2 + L / 2, 0, 0); parts.push(b); }
      if (R > 0.01) { const b = new THREE.BoxGeometry(R, h, T); b.translate(len / 2 - R / 2, 0, 0); parts.push(b); }
      const bot = hy - hh / 2, top = h - (hy + hh / 2);
      if (bot > 0.01) { const b = new THREE.BoxGeometry(hw, bot, T); b.translate(hx, -h / 2 + bot / 2, 0); parts.push(b); }
      if (top > 0.01) { const b = new THREE.BoxGeometry(hw, top, T); b.translate(hx, h / 2 - top / 2, 0); parts.push(b); }
      return parts;
    };

    if (back) for (const p of wallWithHole(w + 2 * T, win && win.wall === 'back' ? win.rect : null)) add(p, wm, 0, h / 2, -d / 2 - T / 2);
    if (left) for (const p of wallWithHole(d, win && win.wall === 'left' ? win.rect : null)) add(p, wm, -w / 2 - T / 2, h / 2, 0, Math.PI / 2);
    if (right) for (const p of wallWithHole(d, door || null)) add(p, wm, w / 2 + T / 2, h / 2, 0, -Math.PI / 2);
    if (front) add(new THREE.BoxGeometry(w + 2 * T, h, T), wm, 0, h / 2, d / 2 + T / 2);
    if (ceiling) add(new THREE.BoxGeometry(w + 2 * T, 0.14, d + 2 * T), std({ color: 0xd8cbb2, roughness: 0.94 }), 0, h + 0.07, 0);

    if (back) {
      add(new THREE.BoxGeometry(w, 0.22, 0.028), sk, 0, 0.11, -d / 2 + 0.014);
      add(new THREE.BoxGeometry(w, 0.09, 0.06), tm, 0, h - 0.045, -d / 2 + 0.03);
    }
    if (left) {
      add(new THREE.BoxGeometry(0.028, 0.22, d), sk, -w / 2 + 0.014, 0.11, 0);
      add(new THREE.BoxGeometry(0.06, 0.09, d), tm, -w / 2 + 0.03, h - 0.045, 0);
    }
    if (right) {
      add(new THREE.BoxGeometry(0.028, 0.22, d), sk, w / 2 - 0.014, 0.11, 0);
      add(new THREE.BoxGeometry(0.06, 0.09, d), tm, w / 2 - 0.03, h - 0.045, 0);
    }

    if (pilasters && back) {
      for (const px of [-w / 2 + 0.08, w / 2 - 0.08]) {
        add(new THREE.BoxGeometry(0.16, h, 0.09), tm, px, h / 2, -d / 2 + 0.045);
      }
    }

    for (const nc of niches) {
      const nw = nc.w || 0.42, nh = nc.h || 0.62, nx = nc.x || 0, ny = nc.y || 1.45;
      const frameMat = std({ color: nc.color || 0xc9b188, roughness: 0.85 });
      const backMat = std({ color: nc.backColor || 0x8f6239, roughness: 0.9 });
      const z0 = -d / 2 + 0.035;
      add(new THREE.BoxGeometry(nw, nh, 0.02), backMat, nx, ny, z0 - 0.02);
      add(new THREE.BoxGeometry(nw + 0.12, 0.06, 0.07), tm, nx, ny - nh / 2 - 0.02, z0 + 0.01);
      add(new THREE.BoxGeometry(0.055, nh, 0.06), frameMat, nx - nw / 2 - 0.025, ny, z0);
      add(new THREE.BoxGeometry(0.055, nh, 0.06), frameMat, nx + nw / 2 + 0.025, ny, z0);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(nw / 2 + 0.025, 0.03, 10, 24, Math.PI), frameMat);
      arch.position.set(nx, ny + nh / 2, z0);
      arch.castShadow = true; grp.add(arch);
    }

    if (beams && ceiling) {
      for (let i = -2; i <= 2; i++) add(new THREE.BoxGeometry(0.14, 0.16, d + 0.2), tm, i * w / 5, h - 0.08, 0);
    }

    if (win) {
      const [hx, hy, hw, hh] = win.rect;
      const z = -d / 2 - T / 2;
      const fr2 = (bw, bh, x, y) => {
        const m = add(new THREE.BoxGeometry(bw, bh, T + 0.06), tm, 0, 0, 0);
        if (win.wall === 'back') m.position.set(x, y, z);
        else { m.position.set(-w / 2 - T / 2, y, x); m.rotation.y = Math.PI / 2; }
      };
      fr2(hw + 0.16, 0.09, hx, hy + hh / 2);
      fr2(hw + 0.18, 0.10, hx, hy - hh / 2);
      fr2(0.09, hh, hx - hw / 2, hy);
      fr2(0.09, hh, hx + hw / 2, hy);
      for (let i = 1; i < 5; i++) {
        const m = add(new THREE.CylinderGeometry(0.012, 0.012, hh, 8), std({ color: 0x26221e, metalness: 0.7, roughness: 0.4 }), 0, 0, 0);
        const x = hx - hw / 2 + hw * i / 5;
        if (win.wall === 'back') m.position.set(x, hy, z);
        else m.position.set(-w / 2 - T / 2, hy, x);
      }
      // Open wooden louvered window shutters framing the reveal
      if (win.wall === 'back') {
        for (const sx of [-1, 1]) {
          const sh = add(new THREE.BoxGeometry(hw * 0.46, hh, 0.035), tm, hx + sx * (hw / 2 + 0.14), hy, z + 0.18, -sx * 0.85);
          sh.castShadow = true;
        }
      }
    }
    return grp;
  }, []);
  return <primitive object={g} />;
}

export function VillageWall({ length = 22, h = 1.65, pos = [0, 0, -8], rotY = 0, gate = true, color = 0xdcc7a0, seed = 11 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const wm = std({ ...repeat(plaster(color, 0xa3875e, seed), length / 3, 1), roughness: 0.93 });
    const bm = std({ ...repeat(brickWall(0x9a462e, 0x642a1a, 0xd2c3a8, seed), length / 2, 0.4), roughness: 0.88 });
    const piers = Math.max(2, Math.round(length / 3.6));
    const segW = length / piers;
    for (let i = 0; i < piers; i++) {
      const x0 = -length / 2 + (i + 0.5) * segW;
      if (gate && Math.abs(x0) < segW * 0.45) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(segW * 0.44, 0.14, 10, 24, Math.PI), bm);
        arch.position.set(x0, h + 0.15, 0); arch.castShadow = true; grp.add(arch);
        continue;
      }
      const wall = new THREE.Mesh(new THREE.BoxGeometry(segW - 0.22, h, 0.26), wm);
      wall.position.set(x0, h / 2, 0); wall.castShadow = wall.receiveShadow = true; grp.add(wall);
      const cope = new THREE.Mesh(new THREE.BoxGeometry(segW - 0.14, 0.12, 0.34), bm);
      cope.position.set(x0, h + 0.06, 0); cope.castShadow = true; grp.add(cope);
    }
    for (let i = 0; i <= piers; i++) {
      const px = -length / 2 + i * segW;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.36, h + 0.28, 0.38), wm);
      p.position.set(px, (h + 0.28) / 2, 0); p.castShadow = p.receiveShadow = true; grp.add(p);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 0.46), bm);
      cap.position.set(px, h + 0.33, 0); cap.castShadow = true; grp.add(cap);
    }
    grp.position.fromArray(pos); grp.rotation.y = rotY;
    return grp;
  }, []);
  return <primitive object={g} />;
}

export function GhatWall({ length = 50, steps = 4, pos = [0, 0, 8], rotY = 0, seed = 17 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const sm = std({ ...repeat(stoneBlocks(0xa89d8a, 0x6e6556, 0xc4b9a4, seed, 4, 4), length / 4, 1), roughness: 0.9 });
    for (let s = 0; s < steps; s++) {
      const sh = 0.28, sd = 0.55;
      const m = new THREE.Mesh(new THREE.BoxGeometry(length, sh * (s + 1), sd), sm);
      m.position.set(0, sh * (s + 1) * 0.5 - 0.1, s * sd);
      m.castShadow = m.receiveShadow = true; grp.add(m);
    }
    const topZ = steps * 0.55, topY = steps * 0.28 - 0.1;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(length, 0.65, 0.35), sm);
    wall.position.set(0, topY + 0.32, topZ + 0.1); wall.castShadow = wall.receiveShadow = true; grp.add(wall);
    for (let x = -length / 2 + 2; x <= length / 2 - 2; x += 4.5) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.95, 0.48), sm);
      p.position.set(x, topY + 0.47, topZ + 0.1); p.castShadow = true; grp.add(p);
    }
    grp.position.fromArray(pos); grp.rotation.y = rotY;
    return grp;
  }, []);
  return <primitive object={g} />;
}

export function Ground({ tex, size = 200, rep = 40, color = 0xffffff, y = 0, rough = 0.95, displace = 0 }) {
  const m = useMemo(() => {
    const t = repeat(tex, rep, rep);
    const geo = new THREE.PlaneGeometry(size, size, displace ? 128 : 1, displace ? 128 : 1);
    if (displace) {
      const n = fbm(128, 4, 4, 77); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = (p.getX(i) / size + 0.5), v = (p.getY(i) / size + 0.5);
        const ix = Math.min(127, Math.max(0, Math.floor(u * 127))), iy = Math.min(127, Math.max(0, Math.floor(v * 127)));
        p.setZ(i, (n[iy * 128 + ix] - 0.5) * displace);
      }
      geo.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(geo, std({ ...t, color, roughness: rough }));
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.receiveShadow = true;
    return mesh;
  }, []);
  return <primitive object={m} />;
}

export function Water({ w = 60, l = 400, pos = [0, 0, 0], rotY = 0, color = 0x2f696e, flow = [0, 1], speed = 0.6, scale = 20, opacity = 1 }) {
  const mat = useWaterMaterial({ color, flow, speed, scale, opacity });
  return (<mesh position={pos} rotation={[-Math.PI / 2, 0, rotY]} receiveShadow material={mat}><planeGeometry args={[w, l]} /></mesh>);
}

export function Weir({ length = 36, height = 1.6, width = 2.8, pos = [0, 0, 0], rotY = 0, flow = 1, ancient = false, built = 1, arches = false }) {
  const parts = useMemo(() => {
    const grp = new THREE.Group();
    const st = repeat(stoneBlocks(ancient ? 0x8b7e6d : 0xa79c8a, ancient ? 0x584d40 : 0x6b6255, 0xc2b7a3, ancient ? 23 : 5, 5, 4), length / 5, 1.3);
    const sm = std({ ...st, roughness: 0.90 });

    const shape = new THREE.Shape();
    shape.moveTo(-width / 2 - 1.1, 0);
    shape.lineTo(-width / 2, height);
    shape.lineTo(width / 2, height);
    shape.lineTo(width / 2 + 2.1, 0);
    shape.lineTo(-width / 2 - 1.1, 0);
    const body = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
    body.rotateY(Math.PI / 2); body.translate(-length / 2, 0, 0);
    const p = body.attributes.position, uv = body.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5, (p.getY(i) + p.getZ(i) * 0.5) / 1.4);
    body.computeVertexNormals();
    const bm = new THREE.Mesh(body, sm); bm.castShadow = true; bm.receiveShadow = true; grp.add(bm);

    const r = rng(ancient ? 9 : 4);
    const blocks = [];
    for (let x = -length / 2 + 0.45; x < length / 2; x += 0.88 + r() * 0.16) {
      const b = new THREE.BoxGeometry(0.82, 0.22 + r() * 0.06, width * (0.92 + r() * 0.08));
      b.translate(x, height + 0.10, (r() - 0.5) * 0.08);
      blocks.push(b);
    }
    const cop = new THREE.Mesh(mergeGeometries(blocks), std({ ...repeat(stoneBlocks(0x9a907f, 0x635b4f, 0xb5ab98, 31, 2, 2), 1, 1), roughness: 0.88 }));
    cop.castShadow = true; cop.receiveShadow = true; grp.add(cop);
    grp.userData.blocks = cop;

    if (arches) {
      const pierStep = 3.6;
      const brass = new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.88, roughness: 0.28 });
      const iron = std({ color: 0x26282a, metalness: 0.7, roughness: 0.4 });
      for (let x = -length / 2 + 1.8; x <= length / 2 - 1.8; x += pierStep) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.55, width + 0.6), sm);
        pier.position.set(x, height + 0.78, 0); pier.castShadow = pier.receiveShadow = true; grp.add(pier);
        const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 1.55, 6), sm);
        nose.position.set(x, height + 0.78, -width / 2 - 0.25); nose.castShadow = true; grp.add(nose);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(length, 0.26, width + 0.5), sm);
      deck.position.set(0, height + 1.62, 0); deck.castShadow = deck.receiveShadow = true; grp.add(deck);
      for (const pz of [-width / 2 - 0.12, width / 2 + 0.12]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.42, 0.16), sm);
        rail.position.set(0, height + 1.94, pz); rail.castShadow = true; grp.add(rail);
      }
      for (let x = -length / 2 + 3.6; x <= length / 2 - 3.6; x += pierStep) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 8), iron);
        stem.position.set(x, height + 1.7, 0); grp.add(stem);
        const wh = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 20), brass);
        wh.rotation.x = Math.PI / 2; wh.position.set(x, height + 2.45, 0); wh.castShadow = true; grp.add(wh);
      }
    }
    return grp;
  }, []);

  const sheetMat = useWaterMaterial({ color: 0x7cb8bc, flow: [0, -1], speed: 3.4, scale: 4, opacity: 0.88 });
  const foam = useMemo(() => {
    const n = fbm(256, 8, 4, 41);
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const c = cv.getContext('2d'); const img = c.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) {
      const v = clamp((n[i] - 0.34) * 2.5);
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255;
      img.data[i * 4 + 3] = v * 255;
    }
    c.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(length / 3, 1);
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, depthWrite: false, color: 0xffffff });
  }, []);

  const sheet = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      pts.push(new THREE.Vector2(width / 2 + u * 2.2, height + 0.24 - Math.pow(u, 1.4) * (height + 0.18)));
    }
    const geo = new THREE.PlaneGeometry(length, 1, 1, 10);
    const pp = geo.attributes.position;
    for (let j = 0; j <= 10; j++) for (let i = 0; i <= 1; i++) {
      const k = j * 2 + i; const q = pts[j];
      pp.setXYZ(k, (i - 0.5) * length, q.y, q.x);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const refs = useMemo(() => ({ s: null, f: null }), []);
  useLocal((t) => {
    const k = typeof flow === 'function' ? flow(t) : flow;
    if (refs.s) { refs.s.visible = k > 0.02; sheetMat.opacity = 0.86 * clamp(k * 1.5); }
    if (refs.f) { refs.f.visible = k > 0.02; foam.map.offset.set(t * 0.05, -t * 0.7); foam.opacity = clamp(k); }
    const b = typeof built === 'function' ? built(t) : built;
    parts.userData.blocks.visible = b > 0.5;
  });

  return (<group position={pos} rotation={[0, rotY, 0]}>
    <primitive object={parts} />
    <mesh ref={o => (refs.s = o)} geometry={sheet} material={sheetMat} />
    <mesh ref={o => (refs.f = o)} position={[0, 0.06, width / 2 + 2.8]} rotation={[-Math.PI / 2, 0, 0]} material={foam}><planeGeometry args={[length, 2.4]} /></mesh>
  </group>);
}

export function Paddy({ x0 = -10, x1 = 10, z0 = -10, z1 = 10, step = 0.28, growth = 1, origin = [0, 0], waveSpeed = 8, height = 0.7, seed = 3, color = 0x56962a, golden = 0, y = 0 }) {
  const mesh = useMemo(() => {
    const blades = [];
    for (let b = 0; b < 5; b++) {
      const g = new THREE.PlaneGeometry(0.026, 1, 1, 4); g.translate(0, 0.5, 0);
      const p = g.attributes.position;
      const a = b / 5 * Math.PI * 2, lean = 0.25 + (0.1 * b) % 0.3;
      for (let i = 0; i < p.count; i++) {
        const v = p.getY(i);
        p.setX(i, p.getX(i) * (1 - v * 0.7) + Math.cos(a) * lean * v * v);
        p.setZ(i, Math.sin(a) * lean * v * v);
      }
      g.computeVertexNormals(); blades.push(g);
    }
    const geo = mergeGeometries(blades);
    const pos = []; const r = rng(seed);
    for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
      pos.push([x + (r() - 0.5) * step * 0.4, z + (r() - 0.5) * step * 0.4, r()]);
    }
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.74, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(geo, mat, pos.length);
    im.userData.pos = pos; im.receiveShadow = true; im.frustumCulled = false;
    const c = new THREE.Color();
    pos.forEach((p, i) => {
      c.setHSL(0.25 + p[2] * 0.05 - golden * 0.12, 0.58 + p[2] * 0.14, 0.28 + p[2] * 0.1 + golden * 0.12);
      im.setColorAt(i, c);
    });
    return im;
  }, []);
  const M = useMemo(() => new THREE.Matrix4(), []), Q = useMemo(() => new THREE.Quaternion(), []), S = useMemo(() => new THREE.Vector3(), []), P = useMemo(() => new THREE.Vector3(), []), E = useMemo(() => new THREE.Euler(), []);
  useLocal((t) => {
    const gfun = typeof growth === 'function' ? growth : null;
    mesh.userData.pos.forEach((p, i) => {
      const k = gfun ? gfun(t, Math.hypot(p[0] - origin[0], p[1] - origin[1]) / waveSpeed, p[2]) : growth;
      const h = Math.max(0.001, k) * height * (0.75 + p[2] * 0.5);
      E.set(0.06 * Math.sin(t * 1.6 + p[0] * 0.4 + p[1] * 0.2), p[2] * 6, 0.06 * Math.cos(t * 1.3 + p[0] * 0.3));
      Q.setFromEuler(E); S.set(h * 0.9, h, h * 0.9); P.set(p[0], y, p[1]);
      M.compose(P, Q, S); mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}

export function Hut({ pos = [0, 0, 0], r = 1.6, h = 1.9, rotY = 0, seed = 1 }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const mm = repeat(mud(0xa8784c, 0x6e4a2a, 13 + seed), 3, 1);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h, 28, 1, true), std({ ...mm, roughness: 0.95, side: THREE.DoubleSide }));
    wall.position.y = h / 2; wall.castShadow = wall.receiveShadow = true; grp.add(wall);
    const roofGeo = new THREE.ConeGeometry(r * 1.45, h * 1.0, 28, 6);
    const p = roofGeo.attributes.position; const rr = rng(seed);
    for (let i = 0; i < p.count; i++) {
      const k = 1 + (rr() - 0.5) * 0.06;
      p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
    }
    roofGeo.computeVertexNormals();
    const roof = new THREE.Mesh(roofGeo, std({ ...repeat(strawTex(0xb79a5a, 0x6e5a30, seed), 6, 3), roughness: 1 }));
    roof.position.y = h + h * 0.45; roof.castShadow = roof.receiveShadow = true; grp.add(roof);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.3), std({ color: 0x24170e, roughness: 1 }));
    door.position.set(0, 0.65, r * 1.01); grp.add(door);
    grp.position.fromArray(pos); grp.rotation.y = rotY;
    return grp;
  }, []);
  return <primitive object={g} />;
}
function strawTex(a, b, seed) {
  const S = 256, n = fbm(S, 16, 3, seed + 50);
  const ca = new THREE.Color(a), cb = new THREE.Color(b);
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d'); const img = c.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const x = i % S; const s = 0.5 + 0.5 * Math.sin(x * 0.9 + n[i] * 12);
    const col = ca.clone().lerp(cb, s * 0.6 + n[i] * 0.3);
    img.data[i * 4] = col.r * 255; img.data[i * 4 + 1] = col.g * 255; img.data[i * 4 + 2] = col.b * 255; img.data[i * 4 + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map: t };
}

export function Palms({ spots, seed = 1 }) {
  const items = useMemo(() => {
    const mat = foliageMat();
    return spots.map((s, i) => {
      const m = new THREE.Mesh(palmGeometry(seed + i, s[3] || 7), mat);
      m.position.set(s[0], s[1], s[2]); m.rotation.y = i * 1.7; m.castShadow = true; return m;
    });
  }, []);
  useLocal((t) => { items.forEach((m, i) => { m.rotation.z = 0.015 * Math.sin(t * 0.9 + i); }); });
  return <>{items.map((m, i) => <primitive key={i} object={m} />)}</>;
}

export function DeadTrees({ spots, seed = 1 }) {
  const items = useMemo(() => {
    const mat = std({ color: 0x4a3626, roughness: 0.95 });
    return spots.map((s, i) => {
      const m = new THREE.Mesh(deadTreeGeometry(seed + i * 3, s[3] || 3), mat);
      m.position.set(s[0], s[1], s[2]); m.rotation.y = i * 2.1; m.castShadow = true; return m;
    });
  }, []);
  return <>{items.map((m, i) => <primitive key={i} object={m} />)}</>;
}

const puffTex = (() => {
  let t;
  return () => {
    if (t) return t;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    t = new THREE.CanvasTexture(cv); return t;
  };
})();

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

export function Fall({ from = [0, 1, 0], count = 60, t0 = 0, t1 = 3, spread = 0.03, color = 0xd8bf8e, size = 0.004, floor = 0, geo = 'ico', seed = 3, jitter = 0.02, fromFn = null }) {
  const mesh = useMemo(() => {
    const g = geo === 'petal' ? new THREE.CircleGeometry(size, 6) : geo === 'grain' ? new THREE.CapsuleGeometry(size * 0.45, size * 1.4, 2, 6) : new THREE.IcosahedronGeometry(size, 0);
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.7, side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(g, m, count); im.frustumCulled = false; im.castShadow = geo !== 'ico';
    const r = rng(seed); im.userData.p = Array.from({ length: count }, () => [r(), r(), r(), r()]);
    if (geo === 'petal') {
      const c = new THREE.Color();
      im.userData.p.forEach((p, i) => { c.set(p[3] < 0.3 ? 0xf8f3e6 : p[3] < 0.65 ? 0xf29a12 : 0xf5b820); im.setColorAt(i, c); });
    }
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
      const x = src[0] + (p[1] - 0.5) * spread + (p[3] - 0.5) * jitter * age * 10 + flutter;
      const z = src[2] + (p[2] - 0.5) * spread + flutter * 0.5;
      if (y < floor) y = floor + 0.001;
      E.set(age * 3 + p[1] * 6, p[2] * 6, age * 2); Qq.setFromEuler(E);
      V.set(x, y, z); M.compose(V, Qq, S1); mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}
