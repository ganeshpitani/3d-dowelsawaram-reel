// Shots 8-15: 1847 Dowleswaram construction, officers' opposition, 1852 anicut opening,
// green transformation & 10 lakh acres, Rice Bowl, Cotton Museum, Cotton Dora, and final meal.
import * as K from './kit.js';
import { C } from './cues.js';
import { stage, slam, rise } from './shots_a.js';
const { THREE, V, P, M, clamp, lerp, sstep, ease, easeOut, easeIn, pop, rng } = K;

function ground(scene, w, d, mat, y = 0) {
  const g = K.mesh(new THREE.PlaneGeometry(w, d), mat, false, true);
  g.rotation.x = -Math.PI / 2; g.position.y = y; scene.add(g); return g;
}

// ===== S08: 1847 Dowleswaram construction — thousands of workers, stones, lime mortar =====
function s08(ctx) {
  const { scene, cam, env } = stage(ctx, {
    sky: [0x6ca2d0, 0xf2d9b2, 0xa88a62, V(0.5, 0.45, -0.7)],
    light: { sunPos: V(10, 14, 8), sun: 3.1, hemi: 0.95, shadowR: 18 },
    fog: [0xe6d4b4, 18, 85],
  });
  const sandM = new THREE.MeshStandardMaterial({ map: K.speckTex(0xd4b584, 0.24, 11, [20, 20]), roughness: 0.95 });
  ground(scene, 140, 140, sandM, 0);
  const wm = K.waterMat(env, { color: 0x2f7d8e, rep: [14, 14], ns: 0.6 });
  const river = K.mesh(new THREE.PlaneGeometry(140, 40), wm, false, true);
  river.rotation.x = -Math.PI / 2; river.position.set(0, 0.05, -24); scene.add(river);

  // Masonry anicut under construction: stepped foundation wells + rising stone blocks
  const wallG = new THREE.Group(); scene.add(wallG);
  const blockGeo = new THREE.BoxGeometry(0.95, 0.48, 0.85);
  const blockMat = new THREE.MeshStandardMaterial({ map: K.speckTex(0x9a8f7e, 0.25, 19, [1, 1]), roughness: 0.9 });
  const mortarMat = M(0xebe4d4, 0.92);
  const blocks = [];
  const r = rng(1847);
  for (let row = 0; row < 5; row++) {
    for (let col = -9; col <= 9; col++) {
      const m = K.mesh(blockGeo, blockMat);
      const tx = col * 1.0 + (row % 2) * 0.45;
      const ty = 0.24 + row * 0.5;
      const tz = -3.2 + (r() - 0.5) * 0.06;
      const appearAt = C.start + (row * 0.42 + ((col + 9) / 18) * 0.65);
      m.position.set(tx, ty, tz);
      wallG.add(m);
      blocks.push({ m, tx, ty, tz, appearAt, col, row });
    }
  }
  // Lime mortar (sunnam) pile and wooden mixing trough in foreground
  const trough = K.box(2.4, 0.42, 1.3, M(P.woodDark, 0.85), 0.04); trough.position.set(2.4, 0.21, 2.2); scene.add(trough);
  const lime = K.sph(0.85, mortarMat, 18); lime.scale.set(1.2, 0.45, 0.72); lime.position.set(2.4, 0.36, 2.2); scene.add(lime);
  // Stone quarry pile on left
  for (let i = 0; i < 16; i++) {
    const sb = K.stoneBlock(0.55 + r() * 0.35, 0.32 + r() * 0.16, 0.45 + r() * 0.25, i % 3 ? P.stone : P.stoneDark);
    sb.position.set(-4.2 + (r() - 0.5) * 2.2, 0.2 + (i % 3) * 0.28, 1.5 + (r() - 0.5) * 1.8);
    sb.rotation.y = r() * 3; scene.add(sb);
  }
  // Wooden scaffolding + striped work awning over Cotton's field table
  const aw = K.awning(env, { w: 3.0, d: 2.0, c1: P.canvasTeal, c2: P.canvasCream, n: 10, sag: 0.18, pitch: 0.22 });
  aw.position.set(-4.8, 2.5, -1.0); aw.rotation.y = 0.25; scene.add(aw); aw.userData.update(0, -9);
  for (const [px, pz] of [[-6.1, -1.8], [-3.5, -1.8], [-6.1, -0.1], [-3.5, -0.1]]) {
    const post = K.cyl(0.05, 0.05, 2.5, M(P.woodDark)); post.position.set(px, 1.25, pz); scene.add(post);
  }

  // Workers carrying stones and lime baskets in a brisk line (trichrome fringes on fast motion!)
  const workers = [];
  for (let i = 0; i < 14; i++) {
    const w = K.person({
      skin: i % 2 ? 0x7e5034 : 0x8f5d3e,
      shirt: [0xe6dcc8, 0xd99b4a, 0xc85838, 0xd6d0c0][i % 4],
      pants: 0xeae4d4, dhoti: true, sleeves: false, hat: i % 3 ? 'turban' : undefined,
      hatCol: [P.white, P.saffron, 0xd85a3a][i % 3], scale: 0.92 + (i % 3) * 0.04,
    });
    const load = i % 2 === 0
      ? K.stoneBlock(0.36, 0.22, 0.3, P.stone)
      : K.bowl(0xebe4d4, 0.45);
    load.position.set(0, 0.36, 0.02);
    w.j.head.add(load);
    scene.add(w.root);
    workers.push({ p: w, lane: i % 2, offset: i / 14, speed: 0.13 + (i % 3) * 0.02 });
  }

  // Cotton directing from foreground right
  const cot = K.person({ skin: P.skinLight, shirt: 0x2b2f3a, pants: 0xe6dcc4, coat: true, longSleeve: true, hat: 'pith', sideburns: true, hair: 0x9a9286, scale: 0.96 });
  cot.root.position.set(-3.2, 0, 1.0); cot.root.rotation.y = 1.1; scene.add(cot.root);

  const y1847 = K.text3d('1847', 0.88, 0xf3efe6, { depth: 0.32 }); scene.add(y1847);
  const dow = K.text3d('DOWLESWARAM', 0.26, 0xf0a83a, { emissive: 0x703000, ei: 0.25 }); scene.add(dow);
  const limeDust = K.spray(90, M(0xf0ece0, 0.95, 0, { unique: true }), 47); scene.add(limeDust);

  return {
    scene, camera: cam,
    update(t) {
      wm.userData.flow(t, 0.35, 0);
      slam(y1847, t, C.y1847, V(0, 3.6, -2.5), { fall: 0.18, h: 6 });
      rise(dow, t, C.dowleswaram, V(0, 2.45, -2.2), { s: 1 });
      // Animate blocks dropping into place with masonry weight
      for (const b of blocks) {
        const k = clamp((t - b.appearAt) / 0.28);
        b.m.visible = t > b.appearAt - 0.05;
        b.m.position.set(b.tx, b.ty + (1 - easeOut(k)) * 1.4, b.tz);
      }
      // Workers marching in loop across the construction causeway
      for (const w of workers) {
        const u = (w.offset + (t - C.ade) * w.speed) % 1;
        const x = lerp(-9, 9, u);
        const z = w.lane === 0 ? -0.9 : 0.45;
        w.p.root.position.set(x, 0, z);
        w.p.root.rotation.y = Math.PI / 2;
        K.walk(w.p, (t - C.ade) * 1.9 + w.offset * 7, 1);
        // Hands raised to steady the head-load
        w.p.j.shL.rotation.x = -2.4; w.p.j.shR.rotation.x = -2.4;
        w.p.j.elL.rotation.x = -0.8; w.p.j.elR.rotation.x = -0.8;
      }
      // Cotton points toward the rising masonry
      K.resetPose(cot);
      const pt = sstep(C.start - 0.3, C.start + 0.4, t);
      cot.j.shR.rotation.x = -1.3 * pt - 0.2; cot.j.elR.rotation.x = -0.25;
      cot.j.head.rotation.y = Math.sin(t * 1.2) * 0.25;

      const limeBurst = sstep(C.sunnam - 0.2, C.sunnam + 0.15, t);
      limeDust.userData.update(t, V(2.4, 0.55, 2.2), 1.4, 1.4, limeBurst * 1.8, 0.85);

      K.camPath(cam, [
        { t: C.ade, p: [-2.0, 4.8, 10.5], l: [0, 1.8, -2.5], fov: 38 },
        { t: C.y1847 + 0.3, p: [0.2, 3.6, 8.8], l: [0, 2.2, -2.5], fov: 38 },
        { t: C.velalla, p: [4.2, 2.4, 6.2], l: [-0.5, 1.2, -1.2], fov: 36 },
        { t: C.raallu, p: [-1.8, 1.7, 5.2], l: [-2.2, 1.0, 0.4], fov: 34 },
        { t: C.sunnam + 0.4, p: [4.4, 1.6, 5.0], l: [1.8, 0.8, 1.2], fov: 34 },
        { t: C.officers, p: [4.8, 1.8, 4.6], l: [1.6, 0.9, 0.8], fov: 34 },
      ], t, Math.abs(t - C.y1847) < 0.2 ? 0.04 : 0);
    },
  };
}

// ===== S09: British officers dismiss it ("idi dabbu waste"), Cotton does not stop =====
function s09(ctx) {
  const { scene, cam } = stage(ctx, {
    interior: true, bg: 0x1a1714, envI: 0.45,
    light: { sunPos: V(3, 6, 4), sun: 1.8, sunCol: 0xffe2bc, hemi: 0.45, sky: 0xd8e0e8, ground: 0x423022, shadowR: 6 },
  });
  const wall = K.mesh(new THREE.PlaneGeometry(14, 7), M(0x3a2d24, 0.9), false, true); wall.position.set(0, 2.5, -2.4); scene.add(wall);
  ground(scene, 14, 12, M(0x4a3525, 0.7));
  // Long colonial council table with blueprints & stacks of gold coins
  const table = K.box(4.6, 0.14, 1.8, M(P.woodDark, 0.45), 0.03); table.position.set(0, 0.92, 0); scene.add(table);
  for (const [lx, lz] of [[-2.0, -0.7], [2.0, -0.7], [-2.0, 0.7], [2.0, 0.7]]) {
    const leg = K.cyl(0.06, 0.05, 0.92, M(P.woodDark)); leg.position.set(lx, 0.46, lz); scene.add(leg);
  }
  const map = K.box(1.5, 0.015, 1.0, M(0xe8dfc8, 0.85)); map.position.set(0, 1.0, 0.05); scene.add(map);
  const blueLine = K.box(1.3, 0.02, 0.12, M(0x2f7d8e, 0.5)); blueLine.position.set(0, 1.005, 0.05); scene.add(blueLine);

  // Coin stacks that scatter when officer slams table at "dabbu waste"
  const coins = [];
  const coinGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14);
  const coinMat = M(P.gold, 0.25, 0.85);
  const r = rng(99);
  for (let i = 0; i < 28; i++) {
    const cm = K.mesh(coinGeo, coinMat);
    const col = i % 4, h = Math.floor(i / 4);
    const bx = 0.85 + col * 0.16, by = 1.01 + h * 0.022, bz = 0.25 + (col % 2) * 0.14;
    cm.position.set(bx, by, bz);
    scene.add(cm);
    coins.push({ m: cm, bx, by, bz, vx: (r() - 0.3) * 2.2, vy: 1.0 + r() * 1.4, vz: (r() - 0.5) * 1.8, rx: (r() - 0.5) * 14 });
  }

  // Three skeptical officers on the right/back in red coats & top hats
  const officers = [];
  for (let i = 0; i < 3; i++) {
    const of = K.person({ skin: P.skinLight, shirt: P.coatRed, pants: 0x26262c, coat: true, longSleeve: true, hat: 'top', mustache: true, hair: 0x4a3a2c, scale: 0.96 });
    of.root.position.set(0.4 + i * 0.72, 0, -1.05 + (i % 2) * 0.12);
    of.root.rotation.y = -0.35 - i * 0.12;
    scene.add(of.root);
    officers.push(of);
  }
  // Cotton on the left — calm, unwavering, steps forward at "Kani Cotton aagaledu"
  const cot = K.person({ skin: P.skinLight, shirt: 0x2b2f3a, pants: 0xe6dcc4, coat: true, longSleeve: true, sideburns: true, hair: 0x9a9286, scale: 1.0 });
  cot.root.position.set(-1.35, 0, -0.35); cot.root.rotation.y = 1.2; scene.add(cot.root);

  const stamp = K.text3d('WASTE!', 0.14, 0xd83b2d, { emissive: 0x801010, ei: 0.35 }); scene.add(stamp);

  return {
    scene, camera: cam, exposure: 1.15,
    update(t) {
      const slamT = C.waste;
      const slamK = clamp((t - (slamT - 0.2)) / 0.2);
      const after = Math.max(0, t - slamT);
      // Lead officer slams fist on table at "waste", others shake heads
      officers.forEach((of, i) => {
        K.resetPose(of);
        if (i === 0) {
          of.j.shR.rotation.x = t < slamT ? lerp(-2.2, -0.9, easeIn(slamK)) : -0.9 + Math.exp(-after * 8) * 0.2;
          of.j.elR.rotation.x = -0.4;
          of.j.torso.rotation.x = 0.25 * slamK;
        } else {
          of.j.head.rotation.y = Math.sin(t * 7 + i) * 0.35 * sstep(C.officers, C.officers + 0.5, t);
          of.j.shL.rotation.x = -0.5; of.j.elL.rotation.x = -0.9;
        }
      });
      // Coins fly at "waste"
      for (const c of coins) {
        if (after <= 0) { c.m.position.set(c.bx, c.by, c.bz); c.m.rotation.set(0, 0, 0); }
        else {
          const dt = Math.min(after, 0.9);
          const y = Math.max(1.005, c.by + c.vy * dt - 4.9 * dt * dt);
          const slide = y <= 1.01 ? Math.min(dt, 0.35) : dt;
          c.m.position.set(c.bx + c.vx * slide, y, c.bz + c.vz * slide);
          c.m.rotation.set(c.rx * slide, 0, c.rx * 0.5 * slide);
        }
      }
      // Stamp drops on "waste", fades when Cotton steps forward
      slam(stamp, t, C.waste, V(0.65, 1.48, -0.05), { fall: 0.14, h: 3.0 });
      stamp.visible = stamp.visible && t < C.kaniCotton + 0.05;

      // Cotton places hand firmly on the blueprint and looks straight ahead
      K.resetPose(cot);
      const firm = sstep(C.kaniCotton - 0.1, C.aagaledu + 0.25, t);
      cot.root.position.x = lerp(-1.35, -0.95, firm);
      cot.j.shL.rotation.x = -0.85 * firm - 0.2; cot.j.elL.rotation.x = -0.35;
      cot.j.torso.rotation.x = 0.12 * firm;
      cot.j.head.rotation.y = lerp(0.15, -0.25, firm);

      K.camPath(cam, [
        { t: C.officers - 0.1, p: [1.6, 1.9, 3.6], l: [0.8, 1.35, -0.6], fov: 34 },
        { t: C.waste, p: [1.3, 1.65, 2.8], l: [0.65, 1.15, 0.0], fov: 33 },
        { t: C.kaniCotton - 0.05, p: [0.4, 1.65, 2.9], l: [0.0, 1.25, -0.2], fov: 34 },
        { t: C.aagaledu + 0.35, p: [-1.1, 1.68, 1.65], l: [-0.95, 1.58, -0.35], fov: 28 },
        { t: C.y1852, p: [-1.0, 1.68, 1.45], l: [-0.95, 1.6, -0.35], fov: 27 },
      ], t, after > 0 && after < 0.25 ? 0.04 : 0);
    },
  };
}

// ===== S10: 1852 Anicut Ready! Sluice gates open, water rushes into canals & fields =====
function s10(ctx) {
  const { scene, cam, env } = stage(ctx, {
    sky: [0x589cd4, 0xf3dfba, 0x8ea6a2, V(0.5, 0.5, -0.7)],
    light: { sunPos: V(12, 16, 8), sun: 3.4, hemi: 1.05, shadowR: 22 },
    fog: [0xdce6e0, 28, 140],
  });
  // Completed Dowleswaram Anicut: grand masonry weir with sluice piers & iron gates
  const weirMat = new THREE.MeshStandardMaterial({ map: K.tileTex('#9d9382', '#5b5349', 16, 4, 7), roughness: 0.88 });
  const weir = K.box(26, 2.4, 3.2, weirMat); weir.position.set(0, 1.2, 0); scene.add(weir);
  const deck = K.box(26.4, 0.25, 3.6, M(0x7c7468, 0.85)); deck.position.set(0, 2.48, 0); scene.add(deck);
  // Sluice bays + rising iron gates
  const gates = [];
  for (let i = -3; i <= 3; i++) {
    const pier = K.box(0.7, 3.4, 3.9, M(0x8a8172, 0.9), 0.06);
    pier.position.set(i * 3.2 - 1.6, 1.7, 0); scene.add(pier);
    if (i < 3) {
      const gate = K.box(2.4, 1.6, 0.18, M(0x2f343a, 0.45, 0.75));
      gate.position.set(i * 3.2, 1.3, 1.55); scene.add(gate);
      gates.push(gate);
    }
  }
  // Upstream reservoir (high water behind the anicut)
  const upW = K.waterMat(env, { color: 0x27798e, rep: [18, 12], ns: 0.5, envI: 1.7 });
  const up = K.mesh(new THREE.PlaneGeometry(140, 80), upW, false, true);
  up.rotation.x = -Math.PI / 2; up.position.set(0, 2.15, -41.5); scene.add(up);

  // Downstream canals radiating toward the fields
  const bankM = new THREE.MeshStandardMaterial({ map: K.speckTex(0x9b8054, 0.22, 14, [20, 20]), roughness: 0.95 });
  ground(scene, 140, 120, bankM, 0);
  // Three branching canal beds + advancing water ribbons
  const canals = [];
  for (const [cx, ang] of [[-5.5, -0.22], [0, 0], [5.5, 0.22]]) {
    const g = new THREE.Group(); g.position.set(cx, 0.06, 1.6); g.rotation.y = ang; scene.add(g);
    const wallL = K.box(0.55, 0.6, 46, M(0x8a7d6a, 0.9)); wallL.position.set(-1.8, 0.3, 23); g.add(wallL);
    const wallR = K.box(0.55, 0.6, 46, M(0x8a7d6a, 0.9)); wallR.position.set(1.8, 0.3, 23); g.add(wallR);
    const cw = K.waterMat(env, { color: 0x3695aa, rep: [2, 18], ns: 0.85, envI: 1.8 });
    const surf = K.mesh(new THREE.PlaneGeometry(3.2, 46), cw, false, true);
    surf.rotation.x = -Math.PI / 2; surf.position.set(0, 0.32, 23); g.add(surf);
    canals.push({ g, surf, cw });
  }
  // Falling spill sheets from every sluice bay — recipe 159 connected waterfall profile!
  const sheets = [];
  for (let i = -3; i < 3; i++) {
    const sh = K.fallSheet(env, {
      lip: V(i * 3.2, 1.95, 1.62), dir: V(0, 0, 1), across: V(1, 0, 0),
      width: 2.35, v: 2.4, len: 0.68,
    });
    scene.add(sh); sheets.push(sh);
  }
  const mist = K.spray(160, M(0xd8f0f6, 0.1, 0, { unique: true }), 52); scene.add(mist);
  const y1852 = K.text3d('1852', 0.85, 0xf3efe6, { depth: 0.3 }); scene.add(y1852);
  const readyTxt = K.text3d('ANICUT READY', 0.22, 0xf0a83a, { emissive: 0x703000, ei: 0.25 }); scene.add(readyTxt);

  return {
    scene, camera: cam,
    update(t) {
      upW.userData.flow(t, 0, 0.15);
      slam(y1852, t, C.y1852, V(0, 4.9, 0.5), { fall: 0.18, h: 6 });
      rise(readyTxt, t, C.ready, V(0, 3.65, 0.7), { s: 1 });
      y1852.visible = y1852.visible && t < C.canals;
      readyTxt.visible = readyTxt.visible && t < C.canals;

      // Gates lift right at "Godavari neeru" (C.neeru)
      const open = sstep(C.neeru - 0.1, C.neeru + 0.65, t);
      gates.forEach(g => { g.position.y = lerp(1.3, 2.75, open); });
      sheets.forEach(s => s.userData.update(t, open, 2.35));
      mist.userData.update(t, V(0, 0.45, 3.4), 7.5, 2.4, open * 2.2, 0.75);

      // Canal water surges forward on "canals lo, polalloki parugettindi"
      const surge = easeOut(clamp((t - (C.neeru + 0.2)) / 2.2));
      canals.forEach(c => {
        c.cw.userData.flow(t, 0, -2.2);
        c.surf.scale.y = Math.max(0.001, surge);
        c.surf.position.z = 23 * surge;
        c.surf.visible = surge > 0.01;
      });

      K.camPath(cam, [
        { t: C.y1852 - 0.1, p: [7.5, 4.2, 13.5], l: [0, 2.4, 0], fov: 38 },
        { t: C.neeru - 0.1, p: [5.5, 3.6, 11.5], l: [0, 2.0, 0.5], fov: 38 },
        { t: C.canals, p: [1.5, 4.8, 12.5], l: [0, 1.0, 6.0], fov: 40 },
        { t: C.polalloki + 0.6, p: [0.0, 9.0, 22.0], l: [0, 0.2, 12.0], fov: 44 },
        { t: C.endipoyina, p: [0.0, 10.5, 26.0], l: [0, 0.2, 18.0], fov: 44 },
      ], t, open > 0.1 && open < 0.9 ? 0.035 : 0);
    },
  };
}

// ===== S11: Dry earth turns into lush green paddy — 10 LAKH ACRES =====
function s11(ctx) {
  const { scene, cam, env } = stage(ctx, {
    sky: [0x58a2d8, 0xf2e4c4, 0x8ea87a, V(-0.4, 0.5, -0.7)],
    light: { sunPos: V(-10, 14, 6), sun: 3.1, hemi: 1.05, shadowR: 20 },
    fog: [0xdce8d0, 22, 110],
  });
  const dryM = new THREE.MeshStandardMaterial({ map: K.crackTex('#b28654', '#4a301e', 17, 44), roughness: 0.95 });
  dryM.map.repeat.set(8, 8);
  ground(scene, 140, 140, dryM, 0);

  // Central irrigation channel feeding the fields
  const cw = K.waterMat(env, { color: 0x3596aa, rep: [2, 24], ns: 0.65, envI: 1.7 });
  const channel = K.mesh(new THREE.PlaneGeometry(2.6, 80), cw, false, true);
  channel.rotation.x = -Math.PI / 2; channel.position.set(0, 0.04, -10); scene.add(channel);

  // Expanding lush green turf planes on both sides
  const greenM = new THREE.MeshStandardMaterial({ map: K.speckTex(0x559632, 0.2, 33, [12, 12]), roughness: 0.9 });
  const turfL = K.mesh(new THREE.PlaneGeometry(36, 70), greenM, false, true);
  turfL.rotation.x = -Math.PI / 2; turfL.position.set(-19.5, 0.02, -10); scene.add(turfL);
  const turfR = K.mesh(new THREE.PlaneGeometry(36, 70), greenM, false, true);
  turfR.rotation.x = -Math.PI / 2; turfR.position.set(19.5, 0.02, -10); scene.add(turfR);

  // Instanced paddy tufts growing outward in a living green wave
  const paddyL = K.paddyField(18, 34, 1600, 12, V(-10.5, 0.02, -6)); scene.add(paddyL);
  const paddyR = K.paddyField(18, 34, 1600, 23, V(10.5, 0.02, -6)); scene.add(paddyR);

  // Palm trees along the distant bund
  const r = rng(66);
  for (let i = 0; i < 16; i++) {
    const p = K.palm(5.5 + r() * 2.5, 90 + i);
    p.position.set(-28 + i * 3.8 + r(), 0, -24 - r() * 8); scene.add(p);
  }

  const num10 = K.text3d('10 LAKH', 1.05, 0xf3efe6, { depth: 0.34 }); scene.add(num10);
  const acres = K.text3d('ACRES', 0.52, 0xf0c240, { emissive: 0x704800, ei: 0.25 }); scene.add(acres);

  return {
    scene, camera: cam,
    update(t) {
      cw.userData.flow(t, 0, -1.6);
      // Green wave spreads rapidly from channel outward at "pachani vari polaluga maarindi"
      const wave = lerp(-2, 26, ease(clamp((t - (C.endipoyina + 0.15)) / 2.6)));
      const growFn = (x, z) => clamp((wave - Math.abs(x) + (10 - z) * 0.15) / 3.5);
      paddyL.userData.grow(growFn, t);
      paddyR.userData.grow(growFn, t);
      const turfK = clamp((wave - 1) / 14);
      turfL.scale.x = Math.max(0.01, turfK); turfL.position.x = -1.4 - 18 * turfK;
      turfR.scale.x = Math.max(0.01, turfK); turfR.position.x = 1.4 + 18 * turfK;

      slam(num10, t, C.lakh10, V(0, 4.4, -4), { fall: 0.18, h: 6 });
      rise(acres, t, C.lakh10 + 0.28, V(0, 3.0, -3.8), { s: 1 });

      K.camPath(cam, [
        { t: C.endipoyina - 0.1, p: [0, 2.2, 9.5], l: [0, 0.5, -6], fov: 38 },
        { t: C.pachani, p: [3.5, 4.5, 10.5], l: [0, 0.6, -8], fov: 40 },
        { t: C.ippudu, p: [0.0, 8.5, 14.0], l: [0, 2.2, -6], fov: 42 },
        { t: C.anduke, p: [-2.5, 11.0, 16.0], l: [0, 2.6, -6], fov: 44 },
      ], t);
    },
  };
}

// ===== S12: "Rice Bowl of Andhra Pradesh" — giant ceramic bowl brimming with golden rice & paddy =====
function s12(ctx) {
  const { scene, cam, env } = stage(ctx, {
    sky: [0x68a8d8, 0xf6e6c2, 0x7ea25e, V(0.5, 0.5, -0.6)],
    light: { sunPos: V(8, 13, 8), sun: 3.3, hemi: 1.0, shadowR: 12 },
    fog: [0xe6ebd8, 18, 90],
  });
  const gm = new THREE.MeshStandardMaterial({ map: K.speckTex(0x559632, 0.2, 41, [16, 16]), roughness: 0.9 });
  ground(scene, 120, 120, gm, 0);

  // Hero ceramic Rice Bowl on a sunlit delta terrace
  const heroBowl = K.bowl(0xefe6d4, 3.2); heroBowl.position.set(0, 0.02, 0); scene.add(heroBowl);
  // Decorative teal & gold rim band (echoes recipe 159 awning stripes)
  const rim = K.mesh(new THREE.TorusGeometry(1.56, 0.055, 14, 48), M(P.canvasTeal, 0.35));
  rim.rotation.x = Math.PI / 2; rim.position.y = 1.0; scene.add(rim);
  // Steaming white rice mound inside the bowl
  const riceMound = K.sph(1.42, new THREE.MeshStandardMaterial({ map: K.speckTex(0xf8f5ec, 0.08, 72, [6, 6]), roughness: 0.78 }), 32);
  riceMound.scale.set(1, 0.45, 1); riceMound.position.set(0, 0.88, 0); scene.add(riceMound);
  // Individual rice grains cascading into the bowl (fast motion -> trichrome!)
  const grainGeo = new THREE.CapsuleGeometry(0.028, 0.075, 4, 8);
  const grains = new THREE.InstancedMesh(grainGeo, M(0xfcfaf2, 0.55), 320); scene.add(grains);
  const r = rng(71);
  const gp = []; for (let i = 0; i < 320; i++) gp.push([r() * 6.28, r() * 1.15, r(), r() * 6.28]);
  const o = new THREE.Object3D();

  // Golden paddy sheaves framing the bowl
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2;
    const stalk = K.cyl(0.025, 0.04, 1.5, M(0xd8a836, 0.8));
    stalk.position.set(Math.cos(a) * 2.1, 0.65, Math.sin(a) * 2.1);
    stalk.rotation.z = -Math.cos(a) * 0.25; stalk.rotation.x = Math.sin(a) * 0.25;
    scene.add(stalk);
  }
  const title1 = K.text3d('RICE BOWL', 0.32, 0xf3efe6, { depth: 0.14 }); scene.add(title1);
  const title2 = K.text3d('OF ANDHRA PRADESH', 0.135, 0xf0a83a, { emissive: 0x703000, ei: 0.25 }); scene.add(title2);

  return {
    scene, camera: cam,
    update(t) {
      const pour = sstep(C.anduke, C.delta + 0.5, t);
      riceMound.position.y = lerp(0.55, 0.92, pour);
      gp.forEach(([ang, rad, ph, rot], i) => {
        const age = (ph + (t - C.anduke) * 0.95) % 1;
        const y = lerp(4.2, 1.15, age * age);
        const rr = rad * (0.2 + 0.8 * age);
        o.position.set(Math.cos(ang) * rr, y, Math.sin(ang) * rr);
        o.rotation.set(rot + t * 4, ang, rot);
        o.scale.setScalar(1); o.updateMatrix(); grains.setMatrixAt(i, o.matrix);
      });
      grains.instanceMatrix.needsUpdate = true;

      slam(title1, t, C.riceBowl, V(0, 2.85, 0.3), { fall: 0.16, h: 4.0 });
      rise(title2, t, C.riceBowl + 0.32, V(0, 2.28, 0.35), { s: 1 });

      K.camPath(cam, [
        { t: C.anduke - 0.1, p: [4.2, 3.6, 7.6], l: [0, 1.35, 0], fov: 38 },
        { t: C.riceBowl, p: [1.6, 3.0, 7.6], l: [0, 1.65, 0], fov: 38 },
        { t: C.museum, p: [-1.8, 2.8, 7.2], l: [0, 1.65, 0], fov: 37 },
      ], t);
    },
  };
}

// ===== S13: Dowleswaram Cotton Museum — his surveying tools & scale anicut model =====
function s13(ctx) {
  const { scene, cam, env } = stage(ctx, {
    interior: true, bg: 0x181410, envI: 0.6,
    light: { sunPos: V(2, 7, 5), sun: 2.2, sunCol: 0xffe6c0, hemi: 0.45, sky: 0xffeed6, ground: 0x36281c, shadowR: 8 },
  });
  const wall = K.mesh(new THREE.PlaneGeometry(16, 8), M(0x30261e, 0.88), false, true); wall.position.set(0, 3, -3.5); scene.add(wall);
  ground(scene, 16, 14, M(0x4a3a2c, 0.55));
  // Gallery spotlights
  const sp1 = new THREE.PointLight(0xffe0a8, 4.5, 9, 1.4); sp1.position.set(-1.6, 3.6, 0.4); scene.add(sp1);
  const sp2 = new THREE.PointLight(0xffe0a8, 4.5, 9, 1.4); sp2.position.set(1.6, 3.6, 0.4); scene.add(sp2);

  // Pedestal 1 (left): Cotton's brass surveying tools (theodolite, brass dividers, rolled blueprint)
  const ped1 = K.box(1.5, 1.05, 1.1, M(0x5a4230, 0.55), 0.03); ped1.position.set(-1.55, 0.525, 0); scene.add(ped1);
  const toolsG = new THREE.Group(); toolsG.position.set(-1.55, 1.08, 0); scene.add(toolsG);
  const brassM = M(P.brass, 0.25, 0.88);
  // Tripod + brass theodolite (connected mount & yoke)
  for (let i = 0; i < 3; i++) {
    const a = i * 2.09;
    const leg = K.cyl(0.014, 0.012, 0.46, M(P.woodDark));
    leg.position.set(Math.cos(a) * 0.08, 0.21, Math.sin(a) * 0.08);
    leg.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
    toolsG.add(leg);
  }
  const scopeBase = K.cyl(0.085, 0.105, 0.07, brassM); scopeBase.position.y = 0.43; toolsG.add(scopeBase);
  const scopeYoke = K.cyl(0.025, 0.032, 0.16, brassM); scopeYoke.position.y = 0.53; toolsG.add(scopeYoke);
  const scopeTube = K.cyl(0.042, 0.052, 0.40, brassM); scopeTube.rotation.z = Math.PI / 2; scopeTube.position.set(0, 0.61, 0); toolsG.add(scopeTube);
  // Brass compass / dividers beside it
  for (const sx of [-1, 1]) {
    const arm = K.cyl(0.008, 0.004, 0.32, brassM);
    arm.position.set(0.38 + sx * 0.05, 0.04, 0.18); arm.rotation.set(Math.PI / 2, 0, sx * 0.22);
    toolsG.add(arm);
  }
  const scroll = K.cyl(0.045, 0.045, 0.52, M(0xe8dfc8, 0.8)); scroll.rotation.z = Math.PI / 2; scroll.position.set(-0.22, 0.05, 0.24); toolsG.add(scroll);

  // Pedestal 2 (right): Miniature scale model of the Dowleswaram Anicut under glass
  const ped2 = K.box(2.1, 1.05, 1.3, M(0x5a4230, 0.55), 0.03); ped2.position.set(1.45, 0.525, 0); scene.add(ped2);
  const modelG = new THREE.Group(); modelG.position.set(1.45, 1.07, 0); scene.add(modelG);
  const mBase = K.box(1.85, 0.08, 1.05, M(0x8a7d68, 0.85)); modelG.add(mBase);
  const mWater = K.mesh(new THREE.PlaneGeometry(1.75, 0.92), K.waterMat(env, { color: 0x3596aa, rep: [3, 2], ns: 0.4 }), false, true);
  mWater.rotation.x = -Math.PI / 2; mWater.position.y = 0.05; modelG.add(mWater);
  const mWeir = K.box(1.72, 0.18, 0.2, M(0xc8beaa, 0.85)); mWeir.position.set(0, 0.12, 0); modelG.add(mWeir);
  for (let i = -3; i <= 3; i++) {
    const mp = K.box(0.06, 0.24, 0.25, M(0x9a907e, 0.9)); mp.position.set(i * 0.24, 0.16, 0); modelG.add(mp);
  }
  const glassM = new THREE.MeshStandardMaterial({ color: 0xdff2f6, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.22, envMap: env });
  const caseGlass = K.mesh(new THREE.BoxGeometry(1.92, 0.72, 1.12), glassM, false, false);
  caseGlass.position.y = 0.36; modelG.add(caseGlass);

  // Portrait on museum wall behind
  const wallPic = K.framedPicture(K.drawCottonPortrait, 0.9, 1.18, P.gold);
  wallPic.position.set(0, 2.35, -3.4); scene.add(wallPic);
  const plaque = K.text3d('COTTON MUSEUM', 0.34, 0xf0c240, { emissive: 0x603800, ei: 0.2 }); scene.add(plaque);

  return {
    scene, camera: cam, exposure: 1.15,
    update(t) {
      rise(plaque, t, C.museum + 0.15, V(0, 3.25, -3.2), { s: 1 });
      toolsG.rotation.y = Math.sin(t * 0.6) * 0.15;
      modelG.rotation.y = Math.sin(t * 0.5 + 1) * 0.12;
      K.camPath(cam, [
        { t: C.museum - 0.1, p: [0, 2.2, 4.4], l: [0, 1.65, -0.8], fov: 36 },
        { t: C.tools, p: [-1.55, 1.85, 2.15], l: [-1.55, 1.45, 0], fov: 32 },
        { t: C.model, p: [1.45, 1.9, 2.35], l: [1.45, 1.38, 0], fov: 32 },
        { t: C.raithulu, p: [0.4, 2.1, 3.2], l: [0, 1.8, -1.2], fov: 34 },
      ], t);
    },
  };
}

// ===== S14: Farmers call him "Cotton Dora" — golden hour statue & grateful farmers =====
function s14(ctx) {
  const { scene, cam, env } = stage(ctx, {
    sky: [0x5a8cc4, 0xf6c98a, 0xa87648, V(-0.6, 0.22, -0.7)],
    light: { sunPos: V(-10, 8, 6), sun: 3.5, sunCol: 0xffc680, hemi: 0.85, sky: 0xffe0b2, ground: 0x5c462e, shadowR: 12 },
    fog: [0xecd0a4, 20, 95],
  });
  const tileM = new THREE.MeshStandardMaterial({ map: K.tileTex('#9a8c78', '#5c5246', 10, 10, 5), roughness: 0.72 });
  tileM.map.repeat.set(6, 6);
  ground(scene, 100, 100, tileM, 0);

  // Bronze statue of Sir Arthur Cotton on a grand stone pedestal
  const ped = new THREE.Group(); scene.add(ped);
  const step1 = K.box(3.0, 0.25, 3.0, M(0x9a9080, 0.85), 0.04); step1.position.y = 0.125; ped.add(step1);
  const step2 = K.box(2.2, 0.3, 2.2, M(0xa89e8c, 0.85), 0.04); step2.position.y = 0.4; ped.add(step2);
  const plinth = K.box(1.4, 1.7, 1.4, M(0xb4aa96, 0.82), 0.05); plinth.position.y = 1.4; ped.add(plinth);
  const statue = K.person({ skin: 0x6e5438, shirt: 0x6e5438, pants: 0x6e5438, coat: true, longSleeve: true, sideburns: true, hair: 0x5c442c, scale: 1.18 });
  const bronzeM = M(0x7c5c34, 0.32, 0.82);
  statue.root.traverse(o => { if (o.isMesh) o.material = bronzeM; });
  statue.root.position.set(0, 2.25, 0); scene.add(statue.root);
  K.resetPose(statue);
  statue.j.shR.rotation.x = -0.9; statue.j.elR.rotation.x = -0.3;
  // Marigold garland on the statue
  const gar = new THREE.Group();
  for (let i = 0; i < 24; i++) {
    const a = i / 23 * Math.PI;
    const fl = K.sph(0.055, M(i % 2 ? P.saffron : 0xf2c230, 0.75), 8);
    fl.position.set(Math.cos(a) * 0.28, 3.85 - Math.sin(a) * 0.45, 0.26);
    gar.add(fl);
  }
  scene.add(gar);

  // Farmers gathered around with folded hands (namaskaram)
  const farmers = [];
  for (let i = 0; i < 5; i++) {
    const a = -0.95 + i * 0.48;
    const f = K.person({
      skin: 0x825436, shirt: [P.white, 0xeae2ce, 0xf2c87a, P.white, 0xd96b44][i],
      pants: P.white, dhoti: i !== 4, saree: i === 4, hat: i % 2 === 0 ? 'turban' : undefined,
      bun: i === 4, mustache: i !== 4, scale: 0.94,
    });
    f.root.position.set(Math.sin(a) * 3.1, 0, Math.cos(a) * 2.8 + 0.4);
    f.root.lookAt(0, 0, 0);
    scene.add(f.root);
    farmers.push(f);
  }
  // Background green palms & striped festival awning
  const r = rng(88);
  for (let i = 0; i < 10; i++) { const p = K.palm(6 + r() * 2, 120 + i); p.position.set(-14 + i * 3.2, 0, -9 - r() * 5); scene.add(p); }
  const aw = K.awning(env, { w: 4, d: 2, c1: P.canvasTeal, c2: P.canvasCream, n: 12, sag: 0.16, pitch: 0.25 });
  aw.position.set(-5.2, 2.6, -4.5); scene.add(aw); aw.userData.update(0, -9);

  const dora = K.text3d('COTTON DORA', 0.25, 0xf5d47a, { emissive: 0x804800, ei: 0.3 }); scene.add(dora);

  return {
    scene, camera: cam,
    update(t) {
      const bow = sstep(C.raithulu, C.cottonDora + 0.3, t);
      farmers.forEach((f, i) => {
        K.resetPose(f);
        f.j.shL.rotation.set(-0.95 * bow, 0, -0.35 * bow);
        f.j.shR.rotation.set(-0.95 * bow, 0, 0.35 * bow);
        f.j.elL.rotation.x = -1.2 * bow; f.j.elR.rotation.x = -1.2 * bow;
        f.j.head.rotation.x = -0.25 + 0.1 * Math.sin(t + i);
      });
      slam(dora, t, C.cottonDora, V(0, 4.95, 0.1), { fall: 0.18, h: 3.5 });
      K.camPath(cam, [
        { t: C.raithulu - 0.1, p: [3.2, 1.6, 7.6], l: [0, 2.3, 0], fov: 38 },
        { t: C.cottonDora, p: [0.5, 2.2, 7.9], l: [0, 3.0, 0], fov: 38 },
        { t: C.nextTime, p: [-1.4, 2.6, 7.5], l: [0, 3.1, 0], fov: 37 },
      ], t);
    },
  };
}

// ===== S15: Final meal — steaming rice on a banana leaf, warm sunlight & gratitude =====
function s15(ctx) {
  const { scene, cam, env } = stage(ctx, {
    interior: true, bg: 0x22170e, envI: 0.55,
    light: { sunPos: V(4, 7, 5), sun: 2.5, sunCol: 0xffe0b0, hemi: 0.55, sky: 0xffe8c6, ground: 0x4a321e, shadowR: 5 },
  });
  const table = K.box(5.0, 0.14, 3.2, M(P.wood, 0.55), 0.03); table.position.set(0, -0.07, 0); scene.add(table);
  // Fresh green banana leaf
  const leafG = new THREE.PlaneGeometry(2.1, 1.35, 12, 8); leafG.rotateX(-Math.PI / 2);
  const lp = leafG.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), z = lp.getZ(i);
    lp.setY(i, 0.015 + Math.pow(Math.abs(z) / 0.7, 2) * 0.04 + Math.sin(x * 3) * 0.008);
  }
  leafG.computeVertexNormals();
  const leaf = K.mesh(leafG, new THREE.MeshStandardMaterial({ color: 0x3b7d2c, roughness: 0.32, metalness: 0.04, envMap: env }));
  scene.add(leaf);
  // Central rib of banana leaf
  const rib = K.cyl(0.014, 0.022, 2.05, M(0x5ea03e, 0.4)); rib.rotation.z = Math.PI / 2; rib.position.set(0, 0.02, 0); scene.add(rib);

  // Warm mound of freshly cooked white rice (annam) + small brass katori of dal & water tumbler
  const rice = K.sph(0.46, new THREE.MeshStandardMaterial({ map: K.speckTex(0xfbf8f0, 0.07, 15, [5, 5]), roughness: 0.72 }), 28);
  rice.scale.set(1.15, 0.52, 1.0); rice.position.set(0, 0.14, 0.06); scene.add(rice);
  const katori = K.bowl(P.brass, 0.34); katori.position.set(0.62, 0.03, -0.28); scene.add(katori);
  const dal = K.mesh(new THREE.CircleGeometry(0.14, 24), M(0xdca024, 0.35), false, true); dal.rotation.x = -Math.PI / 2; dal.position.set(0.62, 0.12, -0.28); scene.add(dal);
  const tumbler = K.cyl(0.085, 0.065, 0.24, M(P.brass, 0.22, 0.85)); tumbler.position.set(-0.78, 0.12, -0.35); scene.add(tumbler);

  // Rising steam wisps (soft upward drift -> delicate trichrome shimmer)
  const steam = K.spray(70, M(0xf8f4ec, 0.9, 0, { unique: true }), 151); scene.add(steam);

  // Framed Cotton portrait softly visible in warm background bokeh
  const wall = K.mesh(new THREE.PlaneGeometry(10, 6), M(0x3a281c, 0.9), false, true); wall.position.set(0, 2.0, -2.5); scene.add(wall);
  const bgPortrait = K.framedPicture(K.drawCottonPortrait, 0.65, 0.86, P.gold);
  bgPortrait.position.set(0, 1.35, -2.35); scene.add(bgPortrait);

  const tribute = K.text3d('SIR ARTHUR COTTON', 0.068, 0xf5d47a, { emissive: 0x704000, ei: 0.3 }); scene.add(tribute);

  return {
    scene, camera: cam, exposure: 1.15,
    update(t) {
      steam.userData.update(t * 0.45, V(0, 0.34, 0.06), 0.35, 1.35, 0.75, 1.5);
      rise(tribute, t, C.kastam, V(0, 0.74, -0.82), { s: 1, dy: -0.18 });
      K.camPath(cam, [
        { t: C.nextTime - 0.1, p: [0.3, 1.25, 1.75], l: [0, 0.18, 0.05], fov: 34 },
        { t: C.annam + 0.5, p: [0.0, 0.95, 1.55], l: [0, 0.22, 0.0], fov: 33 },
        { t: C.aaAnnam, p: [-0.22, 0.78, 1.8], l: [0, 0.52, -0.7], fov: 34 },
        { t: C.END, p: [0.0, 0.9, 2.15], l: [0, 0.72, -1.2], fov: 35 },
      ], t);
    },
  };
}

export const SHOTS_B = [
  { name: 's08_1847', start: C.ade - 0.1, end: C.officers - 0.1, build: s08, spread: 1.4, register: [[C.y1847, C.y1847 + 0.45], [C.sunnam, C.sunnam + 0.35]] },
  { name: 's09_officers', start: C.officers - 0.1, end: C.y1852 - 0.1, build: s09, spread: 1.24, register: [[C.waste, C.waste + 0.35], [C.aagaledu, C.aagaledu + 0.45]] },
  { name: 's10_anicut', start: C.y1852 - 0.1, end: C.endipoyina - 0.1, build: s10, spread: 1.6, register: [[C.y1852, C.y1852 + 0.4], [C.neeru + 0.2, C.neeru + 0.6]] },
  { name: 's11_paddy', start: C.endipoyina - 0.1, end: C.anduke - 0.1, build: s11, spread: 1.3, register: [[C.lakh10, C.lakh10 + 0.5]] },
  { name: 's12_ricebowl', start: C.anduke - 0.1, end: C.museum - 0.1, build: s12, spread: 1.5, register: [[C.riceBowl, C.riceBowl + 0.5]] },
  { name: 's13_museum', start: C.museum - 0.1, end: C.raithulu - 0.1, build: s13, spread: 0.85, register: [[C.tools, C.tools + 0.35], [C.model, C.model + 0.35]] },
  { name: 's14_dora', start: C.raithulu - 0.1, end: C.nextTime - 0.1, build: s14, spread: 1.1, register: [[C.cottonDora, C.cottonDora + 0.5]] },
  { name: 's15_meal', start: C.nextTime - 0.1, end: C.END + 0.2, build: s15, spread: 0.75, flare: false, register: [[C.kastam, C.END]] },
];
