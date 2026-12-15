// Shots 1-7: the photo, the famine, the wasted river, Cotton's survey, the sand problem, Kallanai.
import * as K from './kit.js';
import { C } from './cues.js';
const { THREE, V, P, M, clamp, lerp, sstep, ease, easeOut, easeIn, pop, rng } = K;

export function stage(ctx, o = {}) {
  const scene = new THREE.Scene();
  const s = o.sky ?? [0x6aa6d8, 0xf3d9b0, 0xc9a77a, V(0.4, 0.35, -0.8)];
  let env;
  if (o.interior) { env = ctx.env; scene.background = new THREE.Color(o.bg ?? 0x2a1a12); }
  else { K.sky(scene, ...s); env = K.envFromScene(ctx.renderer, sc => K.sky(sc, ...s)); }
  scene.environment = env; scene.environmentIntensity = o.envI ?? 0.6;
  if (o.fog) scene.fog = new THREE.Fog(o.fog[0], o.fog[1], o.fog[2]);
  const L = K.lights(scene, o.light ?? {});
  const cam = K.camera(o.fov ?? 35);
  return { scene, cam, env, L };
}
// a number or word slams down from the sky, squashes on contact and settles
export function slam(m, t, t0, to, o = {}) {
  const fall = o.fall ?? 0.16, hgt = o.h ?? 6;
  const k = (t - t0 + fall) / fall;             // contact lands exactly on t0
  m.visible = t > t0 - fall;
  if (k < 1) { m.position.set(to.x, to.y + hgt * (1 - easeIn(k)), to.z); m.scale.set(1, 1.15, 1); }
  else { const a = t - t0; const sq = Math.exp(-a * 9) * Math.cos(a * 30) * 0.25; m.position.copy(to); m.scale.set(1 + sq, 1 - sq, 1 + sq); }
}
// a word rises and pops into place at t0
export function rise(m, t, t0, to, o = {}) {
  const d = o.d ?? 0.35; const k = (t - t0) / d; m.visible = k > 0;
  const s = Math.max(1e-3, pop(k)); m.scale.setScalar(s * (o.s ?? 1)); m.position.set(to.x, to.y + (1 - easeOut(k)) * (o.dy ?? -0.6), to.z);
}
function ground(scene, w, d, mat, y = 0) { const g = K.mesh(new THREE.PlaneGeometry(w, d), mat, false, true); g.rotation.x = -Math.PI / 2; g.position.y = y; scene.add(g); return g; }
function garland(r = 0.35, n = 40, col = P.saffron) {
  const g = new THREE.Group(); const m1 = M(col, 0.8), m2 = M(0xf2c230, 0.8);
  for (let i = 0; i < n; i++) { const a = i / (n - 1) * Math.PI; const s = K.sph(0.035, i % 3 ? m1 : m2, 8); s.position.set(Math.cos(a) * r, -Math.sin(a) * r * 1.2, 0); g.add(s); }
  return g;
}
function diya(scene, pos, ctxT) {
  const g = new THREE.Group(); g.position.copy(pos);
  const base = K.lathe([[0, 0], [0.07, 0], [0.09, 0.03], [0.06, 0.05], [0.0, 0.05]], M(P.brass, 0.3, 0.8)); g.add(base);
  const flame = K.mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }), false, false);
  flame.scale.set(1, 2.2, 1); flame.position.y = 0.09; g.add(flame);
  const light = new THREE.PointLight(0xffa850, 1.6, 3.5, 1.6); light.position.y = 0.16; g.add(light);
  scene.add(g);
  return t => { const f = 0.85 + 0.15 * Math.sin(t * 23 + pos.x * 9) * Math.sin(t * 7.3); flame.scale.set(1, 2.2 * f, 1); light.intensity = 1.6 * f; };
}
// thatched village house row and palms behind a scene
function village(scene, z0 = -8, seed = 3, n = 5) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const h = K.hut({ w: 2 + r(), d: 1.8, h: 1.4 + r() * 0.5, wall: [0xe8d7b5, 0xf0c99a, 0xd9e2d0][i % 3], roof: [0xa7744a, 0x8f5a36, 0xb98a50][i % 3] });
    h.position.set(-8 + i * 3.6 + r(), 0, z0 - r() * 2); h.rotation.y = (r() - .5) * 0.3; scene.add(h);
  }
  for (let i = 0; i < n + 2; i++) { const p = K.palm(5 + r() * 2.5, seed * 10 + i); p.position.set(-10 + i * 3.4 + r() * 1.5, 0, z0 - 2.5 - r() * 3); scene.add(p); }
}

// ===== S01a: wet village street after rain; the awning tips its rain into a brass pot =====
function s01a(ctx) {
  const { scene, cam, env } = stage(ctx, { sky: [0x7fa9c9, 0xe9dcc4, 0x9a8a74, V(-0.5, 0.45, -0.6)], light: { sunPos: V(-6, 10, 5), sun: 2.4, hemi: 1.1, shadowR: 9 }, fog: [0xd9d2c0, 14, 40] });
  const wetCobble = new THREE.MeshStandardMaterial({ map: K.tileTex('#8a7f70', '#4a433c', 10, 10, 2), roughness: 0.28, metalness: 0.0, envMapIntensity: 1.3 });
  wetCobble.map.repeat.set(4, 4);
  ground(scene, 40, 40, wetCobble);
  // puddles
  const pm = K.waterMat(env, { color: 0x6d8ea0, opacity: 0.75, rep: [2, 2], ns: 0.25, envI: 2 });
  for (const [x, z, s] of [[0.9, 1.2, 0.9], [-1.4, 0.4, 0.6], [2.2, -0.6, 0.5]]) { const pd = K.mesh(new THREE.CircleGeometry(s, 32), pm, false, true); pd.rotation.x = -Math.PI / 2; pd.position.set(x, 0.01, z); pd.scale.y = 0.6; scene.add(pd); }
  village(scene, -7, 5, 5);
  // stall + awning (hero) — front lip faces +x so the spill reads in profile
  const stall = new THREE.Group(); scene.add(stall);
  for (const [x, z] of [[-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]]) { const pst = K.cyl(0.05, 0.05, 2.4, M(P.woodDark)); pst.position.set(x, 1.2, z); stall.add(pst); }
  const table = K.box(3.0, 0.12, 1.6, M(P.wood), 0.03); table.position.set(0, 0.85, -0.3); stall.add(table);
  const fr = rng(11); const fm = [M(0xd8462a, 0.5), M(0xe8a32a, 0.5), M(0x6fa83a, 0.5)];
  for (let i = 0; i < 40; i++) { const f = K.sph(0.08, fm[i % 3], 12); f.position.set(-1.3 + fr() * 2.6, 0.97 + fr() * 0.08, -0.9 + fr() * 1.2); stall.add(f); }
  const aw = K.awning(env, { w: 3.4, d: 2.4, c1: P.canvasTeal, c2: P.canvasCream, n: 12, sag: 0.34, pitch: 0.18 });
  aw.position.set(0, 2.45, 0); aw.rotation.y = -Math.PI / 2; scene.add(aw);   // front (+z local) faces +x world
  const st = aw.userData.st;
  // second awning behind (red)
  const aw2 = K.awning(env, { w: 3, d: 2, c1: P.canvasRed, c2: P.canvasCream, n: 10, sag: 0.2, pitch: 0.3 });
  aw2.position.set(-4.2, 2.3, -2.6); scene.add(aw2); aw2.userData.update(0, -9);
  // woman with broom lifts the canvas from below
  const w = K.person({ skin: P.skin, shirt: 0xc2452d, pants: 0xc2452d, saree: true, bun: true, scale: 0.98 });
  w.root.position.set(0.25, 0, 0.4); w.root.rotation.y = Math.PI / 2 + 0.5; scene.add(w.root);
  const broom = K.cyl(0.025, 0.025, 1.7, M(0xb08a52)); scene.add(broom);
  // brass pot that catches the water
  const kalash = K.lathe([[0, 0], [0.16, 0], [0.24, 0.12], [0.25, 0.24], [0.16, 0.36], [0.12, 0.42], [0.15, 0.46]], M(P.brass, 0.22, 0.85)); kalash.position.set(2.15, 0, 0.1); scene.add(kalash);
  // spill sheet from the front lip and spray at the pot mouth
  const sheet = K.fallSheet(env, { lip: V(1.25, 2.3, 0.1), dir: V(1, 0, 0), across: V(0, 0, 1), width: 0.7, v: 1.1, len: 0.62 });
  scene.add(sheet);
  const sp = K.spray(80, M(0xbfe6f0, 0.05, 0, { unique: true }), 3); scene.add(sp);
  const drips = K.spray(30, M(0xbfe6f0, 0.05, 0, { unique: true }), 8); scene.add(drips);
  const T0 = C.godavari;
  const liftT = T0 + 0.25, spillT = T0 + 0.75, spillEnd = T0 + 2.0;
  return {
    scene, camera: cam,
    update(t) {
      const lt = t - T0;
      // broom raises a ridge under the canvas; water volume drains through the lip
      const lift = 0.55 * sstep(liftT, liftT + 0.6, t);
      st.lift = lift; st.liftX = -0.12; st.tilt = -0.09 * sstep(liftT, spillT + 0.3, t);
      const q = sstep(spillT - 0.05, spillT + 0.25, t) * (1 - sstep(spillEnd - 0.5, spillEnd + 0.2, t));
      const vol = 1 - sstep(spillT, spillEnd, t);
      aw.userData.update(t, lerp(-0.62, -0.26, vol) + 2.45 - 2.45);
      // broom: from the woman's hands to the lift point on the cloth underside
      const top = V(0.25 - 0.12 * 3.4 * 0 + 0.3, 2.45 - 0.3 + lift * 0.6, -0.4 + 0.4);
      const bottomP = V(0.55, 0.85, 0.65);
      broom.position.copy(top).add(bottomP).multiplyScalar(0.5);
      broom.lookAt(top); broom.rotateX(Math.PI / 2);
      const up = sstep(liftT - 0.3, liftT + 0.3, t);
      K.resetPose(w);
      w.j.shL.rotation.x = -2.3 * up - 0.4; w.j.shR.rotation.x = -2.1 * up - 0.4; w.j.elL.rotation.x = -0.5; w.j.elR.rotation.x = -0.4;
      w.j.torso.rotation.x = -0.12 * up; w.j.head.rotation.x = -0.35 * up;
      sheet.userData.update(t, q, 0.75);
      sp.userData.update(t, V(2.15, 0.48, 0.1), 0.9, 1.6, q * 1.2, 0.5);
      drips.userData.update(t, V(1.2, 2.2, 0.1), 0.15, -0.5, 0.6, 0.9);
      // track sideways and lower the eye (recipe 159), then push toward the doorway
      K.camPath(cam, [
        { t: T0, p: [4.6, 3.3, 5.8], l: [0.6, 1.6, 0], fov: 34 },
        { t: T0 + 1.5, p: [5.4, 2.4, 3.9], l: [1.3, 1.4, 0], fov: 34 },
        { t: C.british, p: [3.2, 1.9, 1.6], l: [-2.5, 1.3, -6], fov: 40 },
      ], t);
    },
  };
}

// ===== S01b + S02: pooja room — portrait beside the deity, then the question =====
function pooja(ctx, mode) {
  const { scene, cam, L } = stage(ctx, { interior: true, bg: 0x1c120c, envI: 0.35, light: { sunPos: V(2, 5, 4), sun: 0.9, sunCol: 0xffd9a8, hemi: 0.35, sky: 0xffe2c0, ground: 0x3a2618, shadowR: 3 } });
  const wallM = new THREE.MeshStandardMaterial({ map: K.speckTex(0xc86a3a, 0.12, 4, [2, 2]), roughness: 0.9 });
  const wall = K.mesh(new THREE.PlaneGeometry(8, 5), wallM, false, true); wall.position.set(0, 2, -0.3); scene.add(wall);
  const floor = K.mesh(new THREE.PlaneGeometry(8, 6), M(0x5a3a26, 0.6), false, true); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const shelf = K.box(2.4, 0.08, 0.6, M(P.woodDark, 0.5), 0.02); shelf.position.set(0, 1.1, 0); scene.add(shelf);
  const plinth = K.box(2.4, 1.1, 0.55, M(0x6e4a30, 0.6), 0.03); plinth.position.set(0, 0.55, 0); scene.add(plinth);
  // deity frame (lotus shrine) at left, Cotton portrait at right — "devudi pakkane"
  const deity = K.framedPicture(K.drawLotusShrine, 0.55, 0.75, P.gold); deity.position.set(-0.42, 1.62, -0.2); deity.rotation.x = -0.05; scene.add(deity);
  const portrait = K.framedPicture(K.drawCottonPortrait, 0.5, 0.66, 0x8a6a3a); portrait.position.set(0.42, 1.58, -0.2); portrait.rotation.x = -0.05; scene.add(portrait);
  const g1 = garland(0.33); g1.position.set(-0.42, 2.0, -0.12); scene.add(g1);
  const g2 = garland(0.24, 32, 0xf2f0e6); scene.add(g2);   // jasmine garland for the portrait (falls in S02)
  const flick = [diya(scene, V(-0.8, 1.14, 0.12), 0), diya(scene, V(-0.05, 1.14, 0.18), 0), diya(scene, V(0.85, 1.14, 0.12), 0)];
  // flowers, kumkum bowl
  const fl = rng(2); for (let i = 0; i < 26; i++) { const f = K.sph(0.025, M([P.saffron, 0xf2c230, 0xd9342b][i % 3], 0.8), 8); f.position.set(-1 + fl() * 2, 1.155, 0.05 + fl() * 0.2); scene.add(f); }
  const bowlK = K.bowl(0xc9973a, 0.18); bowlK.position.set(0.35, 1.14, 0.18); scene.add(bowlK);
  const kum = K.sph(0.07, M(0xc0222a, 0.9)); kum.scale.y = 0.35; kum.position.set(0.35, 1.19, 0.18); scene.add(kum);
  const q = K.text3d('?', 0.32, 0xf0a83a, { emissive: 0xc06010, ei: 0.4 }); scene.add(q);
  L.sun.target.position.set(0, 1.4, 0);
  return {
    scene, camera: cam, exposure: 1.15,
    update(t) {
      flick.forEach(f => f(t));
      if (mode === 'a') {
        q.visible = false; g2.position.set(0.42, 1.93, -0.1);
        g2.visible = false;
        // close on the photograph, ease out, then truck left to reveal the deity at "devudi pakkane"
        K.camPath(cam, [
          { t: C.british, p: [0.45, 1.6, 1.35], l: [0.42, 1.58, -0.2], fov: 32 },
          { t: C.pooja + 0.4, p: [0.48, 1.55, 2.25], l: [0.28, 1.52, -0.2], fov: 36 },
          { t: C.devudi - 0.05, p: [0.35, 1.52, 2.55], l: [0.18, 1.52, -0.2], fov: 38 },
          { t: C.devudi + 0.45, p: [0.0, 1.54, 2.85], l: [0.0, 1.56, -0.2], fov: 38 },
          { t: C.enduku, p: [0.0, 1.52, 2.95], l: [0.0, 1.56, -0.2], fov: 38 },
        ], t);
      } else {
        // the question: push in on the portrait; garland drops at "gauravam"
        rise(q, t, C.enduku, V(0.72, 2.02, 0.02), { s: 0.85 });
        q.rotation.y = Math.sin(t * 2) * 0.25;
        const gk = (t - C.gauravam + 0.25) / 0.25;
        g2.visible = gk > 0;
        g2.position.set(0.42, 2.02 + (gk < 1 ? (1 - easeIn(gk)) * 1.1 : Math.exp(-(t - C.gauravam) * 8) * Math.sin((t - C.gauravam) * 25) * 0.025), -0.1);
        K.camPath(cam, [
          { t: C.enduku - 0.2, p: [0.35, 1.6, 2.05], l: [0.48, 1.65, -0.2], fov: 36 },
          { t: C.britisher, p: [0.42, 1.62, 1.75], l: [0.46, 1.65, -0.2], fov: 34 },
          { t: C.y1833, p: [0.42, 1.62, 1.55], l: [0.45, 1.66, -0.2], fov: 33 },
        ], t);
      }
    },
  };
}

// ===== S03a: 1833 — the number crashes into cracked earth =====
function s03a(ctx) {
  const { scene, cam, env } = stage(ctx, { sky: [0xd99a5a, 0xf5d3a0, 0xa66a3a, V(0.2, 0.25, -1)], light: { sunPos: V(3, 7, -9), sun: 3.6, sunCol: 0xffc888, hemi: 0.7, sky: 0xffd8a8, ground: 0x6a4024, shadowR: 12 }, fog: [0xe8b47c, 10, 60] });
  const cm = new THREE.MeshStandardMaterial({ map: K.crackTex('#b98a5a', '#3a2414', 3, 40), roughness: 0.95 }); cm.map.repeat.set(5, 5);
  ground(scene, 80, 80, cm);
  const sea = K.mesh(new THREE.PlaneGeometry(400, 60), K.waterMat(env, { color: 0x4a8aa0, rep: [40, 6], ns: 0.3 }), false, false); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.05, -70); scene.add(sea);
  // dead trees
  const r = rng(7);
  for (let i = 0; i < 6; i++) {
    const tr = new THREE.Group(); const trunk = K.cyl(0.08, 0.16, 2.2, M(0x5a4030, 0.95)); trunk.position.y = 1.1; tr.add(trunk);
    for (let b = 0; b < 4; b++) { const br = K.cyl(0.03, 0.06, 1.0, M(0x5a4030, 0.95)); br.position.set(0, 1.6 + b * 0.15, 0); br.rotation.set(r() * 1.2 - 0.6, r() * 6, 0.8 * (b % 2 ? 1 : -1)); br.translateY(0.45); tr.add(br); }
    tr.position.set(-9 + i * 3.6 + r() * 2, 0, -8 - r() * 10); tr.rotation.y = r() * 6; scene.add(tr);
  }
  const pots = []; for (let i = 0; i < 4; i++) { const p = K.pot(P.terracotta, 1); p.position.set(-2.5 + i * 1.4 + r() * 0.4, 0, 1.2 + r()); p.rotation.z = i === 2 ? 1.4 : 0; if (i === 2) p.position.y = 0.25; scene.add(p); pots.push(p); }
  const num = K.text3d('1833', 0.82, 0xf3efe6, { depth: 0.32 }); num.castShadow = true; scene.add(num);
  const dust = K.spray(140, M(0xc8a070, 0.9, 0, { unique: true }), 5); scene.add(dust);
  return {
    scene, camera: cam,
    update(t) {
      slam(num, t, C.y1833, V(0, 0.62, -1.5), { fall: 0.18, h: 7 });
      const dq = Math.exp(-Math.max(0, t - C.y1833) * 2.5) * (t > C.y1833 ? 1 : 0);
      dust.userData.update(t, V(0, 0.05, -1.5), 2.2, 1.5, dq * 3.0, 0.9);
      K.camPath(cam, [
        { t: C.y1833 - 0.25, p: [0.4, 1.0, 6.5], l: [0, 1.0, -1.5], fov: 38 },
        { t: C.andhra, p: [1.2, 1.5, 5.6], l: [0, 0.8, -1.5], fov: 38 },
        { t: C.dokkala, p: [3.0, 3.6, 6.0], l: [0, 0.4, -6], fov: 40 },
      ], t, t < C.y1833 + 0.3 && t > C.y1833 ? 0.05 : 0);
    },
  };
}

// ===== S03b: Dokkala Karuvu — the empty market, then bowls to the horizon =====
function s03b(ctx) {
  const { scene, cam, env } = stage(ctx, { sky: [0xc77a46, 0xf0c08a, 0x8a5a36, V(-0.6, 0.18, -0.8)], light: { sunPos: V(-8, 5, -6), sun: 3.0, sunCol: 0xffb070, hemi: 0.6, sky: 0xffc890, ground: 0x5a3820, shadowR: 14 }, fog: [0xe0a878, 8, 55] });
  const cm = new THREE.MeshStandardMaterial({ map: K.crackTex('#b0814f', '#3a2414', 9, 52), roughness: 0.95 }); cm.map.repeat.set(6, 6);
  ground(scene, 90, 90, cm);
  // dry, slack awning over an empty stall (no water, faded)
  const aw = K.awning(env, { w: 3, d: 2.2, c1: 0xa8644a, c2: 0xd8ccb0, n: 10, sag: 0.12, pitch: 0.3 });
  aw.position.set(-1.5, 2.3, -1); aw.rotation.z = 0.06; scene.add(aw); aw.userData.update(0, -9);
  for (const [x, z] of [[-2.9, -2], [-0.1, -2], [-2.9, 0], [-0.1, 0]]) { const p = K.cyl(0.05, 0.05, 2.3, M(P.woodDark)); p.position.set(x, 1.15, z); scene.add(p); }
  const tb = K.box(2.6, 0.1, 1.2, M(P.wood), 0.02); tb.position.set(-1.5, 0.8, -1.1); scene.add(tb);
  // a man sits with an empty bowl
  const man = K.person({ skin: 0x7a4e32, shirt: 0xd8cfbe, pants: 0xd8cfbe, dhoti: true, sleeves: false, mustache: true, scale: 0.95 });
  man.root.position.set(0.4, 0, 0.6); man.root.rotation.y = -0.4; scene.add(man.root);
  const myBowl = K.bowl(0x9a6a3a, 0.24); scene.add(myBowl);
  // rows of empty bowls receding — lakhs
  const bg = new THREE.LatheGeometry([0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 6 * Math.PI / 2; return new THREE.Vector2(Math.sin(a) * 0.16, (1 - Math.cos(a)) * 0.1); }), 14);
  const N = 900; const im = new THREE.InstancedMesh(bg, M(0x8a5a32, 0.8, 0, { side: THREE.DoubleSide }), N); im.castShadow = true; im.receiveShadow = true;
  const o = new THREE.Object3D(); let k = 0; const r = rng(4);
  for (let row = 0; row < 30 && k < N; row++) for (let c = 0; c < 30 && k < N; c++, k++) { o.position.set(-12 + c * 0.85 + r() * 0.2, 0, -3 - row * 0.9); o.rotation.y = r() * 6; o.updateMatrix(); im.setMatrixAt(k, o.matrix); }
  scene.add(im);
  const dust = K.spray(90, M(0xc8a070, 0.9, 0, { unique: true }), 12); scene.add(dust);
  return {
    scene, camera: cam,
    exposure: 1,
    update(t) {
      K.resetPose(man);
      man.j.hips.position.y = 0.35; man.j.thL.rotation.x = -1.5; man.j.thR.rotation.x = -1.4; man.j.knL.rotation.x = 1.6; man.j.knR.rotation.x = 1.5;
      man.j.torso.rotation.x = 0.35; man.j.head.rotation.x = 0.4 + 0.05 * Math.sin(t);
      man.j.shL.rotation.x = -0.9; man.j.shR.rotation.x = -0.9; man.j.elL.rotation.x = -0.6; man.j.elR.rotation.x = -0.6; man.j.shL.rotation.z = -0.25; man.j.shR.rotation.z = 0.25;
      man.root.updateMatrixWorld(true);
      const hp = new THREE.Vector3(); man.j.handL.getWorldPosition(hp); const hp2 = new THREE.Vector3(); man.j.handR.getWorldPosition(hp2);
      myBowl.position.copy(hp.add(hp2).multiplyScalar(0.5)); myBowl.position.y -= 0.06;
      aw.rotation.x = Math.sin(t * 3.1) * 0.02 * (t > C.dokkala ? 1 : 0.3);
      dust.userData.update(t, V(-1, 0.2, 0.4), 2.5, 0.4, sstep(C.dokkala, C.dokkala + 0.3, t) * 1.5, 1.5);
      K.camPath(cam, [
        { t: C.dokkala, p: [1.8, 1.25, 3.6], l: [0.0, 0.9, 0], fov: 36 },
        { t: C.lakshala - 0.1, p: [2.2, 1.4, 3.4], l: [0.2, 0.8, 0], fov: 36 },
        { t: C.chanipoyaru + 0.3, p: [3.5, 7.5, 6.0], l: [-1.5, 0, -10], fov: 42 },
        { t: C.river, p: [3.6, 8.2, 5.6], l: [-1.5, 0, -12], fov: 42 },
      ], t);
      this.exposure = lerp(1.0, 0.62, sstep(C.chanipoyaru - 0.4, C.chanipoyaru + 1.0, t));
    },
  };
}

// ===== S04a: the full river runs to the sea =====
function s04a(ctx) {
  const { scene, cam, env } = stage(ctx, { sky: [0x5f9ed0, 0xe4e6d8, 0x8aa0a0, V(0.5, 0.4, -0.7)], light: { sunPos: V(10, 14, -4), sun: 3.0, hemi: 1.0, shadowR: 30 }, fog: [0xd8dcd0, 30, 160] });
  const bankM = new THREE.MeshStandardMaterial({ map: K.speckTex(0xa88a5a, 0.25, 3, [30, 30]), roughness: 0.95 });
  // banks with a river channel carved (two slabs + slope) — river runs along -z to the sea
  const bankL = K.box(60, 1, 200, bankM); bankL.position.set(-36, 0.0, -60); scene.add(bankL);
  const bankR = K.box(60, 1, 200, bankM); bankR.position.set(36, 0.0, -60); scene.add(bankR);
  const bed = K.mesh(new THREE.PlaneGeometry(14, 260), M(0x7a6a4a, 0.9), false, true); bed.rotation.x = -Math.PI / 2; bed.position.set(0, -0.8, -80); scene.add(bed);
  const wm = K.waterMat(env, { color: 0x2f7d8e, rep: [3, 40], ns: 0.7, envI: 1.6 });
  const river = K.mesh(new THREE.PlaneGeometry(13, 400), wm, false, true); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.2, -120); scene.add(river);
  const sea = K.mesh(new THREE.PlaneGeometry(600, 300), K.waterMat(env, { color: 0x2e6f8a, rep: [60, 30], ns: 0.5 }), false, true); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.15, -310); scene.add(sea);
  // dry fields on both banks: brown squares with bunds
  const r = rng(9);
  for (let i = 0; i < 40; i++) { const f = K.box(5 + r() * 3, 0.1, 5 + r() * 3, M([0xb08a5a, 0xa47c4c, 0xbc9666][i % 3], 0.95)); f.position.set((i % 2 ? 1 : -1) * (12 + (i % 4) * 7 + r() * 2), 0.52, -i * 4.5 + 10); scene.add(f); }
  for (let i = 0; i < 26; i++) { const p = K.palm(5 + r() * 3, 40 + i); p.position.set((i % 2 ? 1 : -1) * (8.5 + r() * 3), 0.5, 10 - i * 7); scene.add(p); }
  // foam flecks riding the current (fast movers -> trichrome fringes)
  const foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), M(0xf2f6f2, 0.6), 220); scene.add(foam);
  const fp = []; for (let i = 0; i < 220; i++) fp.push([(r() - 0.5) * 11, r() * 300, 0.06 + r() * 0.12]);
  const o = new THREE.Object3D();
  const sheetEdge = K.fallSheet(env, { lip: V(0, 0.2, -170), dir: V(0, 0, -1), across: V(1, 0, 0), width: 13, v: 3, len: 0.3 }); scene.add(sheetEdge);
  return {
    scene, camera: cam,
    update(t) {
      wm.userData.flow(t, 0, 0.9);
      fp.forEach(([x, z0, s], i) => { const z = 20 - ((z0 + t * 9) % 300); o.position.set(x + Math.sin(t + i) * 0.2, 0.22, z); o.scale.set(s * 2, s * 0.3, s * 4); o.updateMatrix(); foam.setMatrixAt(i, o.matrix); });
      foam.instanceMatrix.needsUpdate = true;
      sheetEdge.userData.update(t, 0, 0);
      K.camPath(cam, [
        { t: C.river - 0.2, p: [6, 14, 18], l: [0, 0, -20], fov: 40 },
        { t: C.kani4, p: [-4, 10, -10], l: [0, 0, -60], fov: 40 },
        { t: C.samudram + 0.4, p: [0, 14, -120], l: [0, 0, -240], fov: 44 },
        { t: C.polalaki, p: [0, 18, -150], l: [0, 0, -280], fov: 46 },
      ], t);
    },
  };
}

// ===== S04b: not one drop reaches the field =====
function s04b(ctx) {
  const { scene, cam, env } = stage(ctx, { sky: [0xd9a46a, 0xf2d4a6, 0xa0703c, V(0.3, 0.3, -1)], light: { sunPos: V(4, 8, -6), sun: 3.4, sunCol: 0xffd09a, hemi: 0.7, shadowR: 3 } });
  const cm = new THREE.MeshStandardMaterial({ map: K.crackTex('#b98a5a', '#3a2414', 21, 30), roughness: 0.95 }); cm.map.repeat.set(1.5, 1.5);
  ground(scene, 20, 20, cm);
  // withered seedling
  const stem = K.cyl(0.006, 0.01, 0.3, M(0x8a7040)); stem.position.set(-0.25, 0.15, -0.1); stem.rotation.z = 0.5; scene.add(stem);
  for (let i = 0; i < 3; i++) { const lf = K.mesh(new THREE.PlaneGeometry(0.04, 0.16), M(0x9a8448, 0.9, 0, { side: THREE.DoubleSide })); lf.position.set(-0.3 - i * 0.02, 0.22 - i * 0.04, -0.1); lf.rotation.set(0.3, i, 1.6); scene.add(lf); }
  const drop = K.sph(0.035, K.waterMat(env, { color: 0x8fd0e0, opacity: 0.9, rep: [1, 1], envI: 2.2 }), 18); scene.add(drop);
  const wet = K.mesh(new THREE.CircleGeometry(0.12, 24), new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.3, transparent: true, opacity: 0.8 }), false, true);
  wet.rotation.x = -Math.PI / 2; wet.position.y = 0.003; scene.add(wet);
  const sp = K.spray(26, M(0xbfe6f0, 0.05, 0, { unique: true }), 31); scene.add(sp);
  return {
    scene, camera: cam,
    update(t) {
      const hitT = C.chukka;
      const fk = (t - (hitT - 0.42)) / 0.42;
      drop.visible = fk < 1 && fk > -1;
      drop.position.set(0, 0.035 + 0.87 * (1 - clamp(fk) * clamp(fk)), 0); drop.scale.set(0.9, 1.25, 0.9);
      const a = t - hitT;
      wet.visible = a > 0; const wk = a > 0 ? (1 - sstep(0.2, 1.0, a)) : 0;
      wet.scale.setScalar(Math.max(0.01, easeOut(a / 0.15) * (0.5 + 0.5 * wk))); wet.material.opacity = 0.8 * wk;
      sp.userData.update(a > 0 ? a : 0, V(0, 0.01, 0), 0.6, 1.0, a > 0 && a < 0.35 ? 1 : 0, 0.35);
      K.camPath(cam, [
        { t: C.polalaki, p: [0.0, 0.35, 1.1], l: [0, 0.15, 0], fov: 32 },
        { t: C.appudu, p: [0.15, 0.25, 0.85], l: [0, 0.06, 0], fov: 30 },
      ], t);
    },
  };
}

// ===== S05: Sir Arthur Cotton rides the river bank and surveys =====
function s05(ctx) {
  const { scene, cam, env } = stage(ctx, { sky: [0x6aa2d0, 0xf0dcb4, 0x9a8a6a, V(-0.5, 0.35, -0.7)], light: { sunPos: V(-8, 10, 4), sun: 3.0, hemi: 1.0, shadowR: 12 }, fog: [0xe6d8b8, 18, 90] });
  const gm = new THREE.MeshStandardMaterial({ map: K.speckTex(0xb09a66, 0.22, 6, [24, 24]), roughness: 0.95 });
  ground(scene, 200, 200, gm);
  const wm = K.waterMat(env, { color: 0x2f7d8e, rep: [10, 60], ns: 0.6 });
  const river = K.mesh(new THREE.PlaneGeometry(30, 300), wm, false, true); river.rotation.x = -Math.PI / 2; river.rotation.z = Math.PI / 2; river.position.set(0, 0.03, -20); scene.add(river);
  const r = rng(13);
  for (let i = 0; i < 18; i++) { const p = K.palm(5 + r() * 2.5, 60 + i); p.position.set(-40 + i * 5 + r() * 2, 0, 0.5 - 6 - r() * 1.5 + 9); if (Math.abs(p.position.x) < 4 && p.position.z > 0) p.position.z += 6; scene.add(p); }
  const cot = K.person({ skin: P.skinLight, shirt: 0x2b2f3a, pants: 0xe6dcc4, coat: true, longSleeve: true, hat: 'pith', sideburns: true, hair: 0x9a9286, scale: 0.92 });
  const hz = K.horse(0x6b4126);
  const rider = new THREE.Group(); rider.add(hz.root); hz.root.rotation.y = Math.PI / 2; // face +x
  cot.root.position.set(0, 0.88, 0); cot.root.rotation.y = Math.PI / 2; rider.add(cot.root); scene.add(rider);
  const scope = K.cyl(0.03, 0.04, 0.4, M(P.brass, 0.3, 0.8)); scene.add(scope);
  const haze = K.spray(60, M(0xd8c8a0, 0.9, 0, { unique: true }), 77); scene.add(haze);
  return {
    scene, camera: cam,
    update(t) {
      // path along +x on the bank (z = 4), arriving then trotting, halting at "survey"
      const tA = C.appudu, tStop = C.survey;
      const speed = t < C.cotton ? 4.2 : lerp(4.2, 2.6, sstep(C.cotton, C.gurram, t));
      const xStop = 6.0;
      // integrate position backwards from the stop so the halt lands exactly on the cue
      const dist = (tt) => { // distance travelled from tt to tStop (approx closed form)
        const d1 = Math.max(0, tStop - Math.max(tt, tStop - 0.6)) * 1.3; // deceleration tail
        const d2 = Math.max(0, (tStop - 0.6) - Math.max(tt, C.gurram)) * 2.6;
        const d3 = Math.max(0, Math.min(C.gurram, tStop - 0.6) - Math.max(tt, C.cotton)) * 3.4;
        const d4 = Math.max(0, C.cotton - tt) * 4.2;
        return d1 + d2 + d3 + d4;
      };
      const x = t < tStop ? xStop - dist(t) : xStop;
      const moving = t < tStop ? (t > tStop - 0.6 ? (tStop - t) / 0.6 : 1) : 0;
      rider.position.set(x, 0, 4);
      const phase = (t - tA) * 2.2;
      K.trot(hz, phase, moving);
      K.resetPose(cot);
      cot.j.thL.rotation.set(-1.4, 0, 0.5); cot.j.thR.rotation.set(-1.4, 0, -0.5); cot.j.knL.rotation.x = 1.3; cot.j.knR.rotation.x = 1.3;
      cot.root.position.y = 0.95 + Math.abs(Math.sin(phase * Math.PI * 2)) * 0.05 * moving;
      const look = sstep(tStop - 0.1, tStop + 0.5, t);
      cot.j.shL.rotation.x = -0.7 - 1.0 * look; cot.j.elL.rotation.x = -0.9 - 0.9 * look; cot.j.shR.rotation.x = -0.7; cot.j.elR.rotation.x = -0.6;
      cot.j.head.rotation.y = -0.6 * look; cot.j.head.rotation.x = -0.1 * look;
      rider.updateMatrixWorld(true);
      const hp = new THREE.Vector3(); cot.j.handL.getWorldPosition(hp);
      scope.visible = look > 0.05; scope.position.copy(hp); scope.rotation.set(0, 0, Math.PI / 2 - 0.2); scope.position.z -= 0.05;
      haze.userData.update(t, V(x - 0.6, 0.05, 4), 0.6, 0.6, moving * 1.2, 0.8);
      wm.userData.flow(t, 0.4, 0);
      K.camPath(cam, [
        { t: tA, p: [x + 2.8, 1.5, 10.5], l: [x + 0.2, 1.45, 4], fov: 36 },
        { t: C.cotton, p: [x + 2.2, 1.65, 10.2], l: [x + 0.2, 1.55, 4], fov: 36 },
        { t: C.gurram, p: [x + 2.6, 1.85, 10.4], l: [x + 0.1, 1.55, 4], fov: 37 },
        { t: tStop, p: [x + 3.2, 2.05, 9.6], l: [x, 1.65, 3.8], fov: 36 },
        { t: C.problem, p: [x + 3.6, 2.2, 8.2], l: [x - 0.3, 1.85, 1.6], fov: 35 },
      ], t);
    },
  };
}

// ===== S06: the riverbed is all sand; a block sinks =====
function s06(ctx) {
  const { scene, cam, env } = stage(ctx, { sky: [0x6aa2d0, 0xe6e2d0, 0x6a8a90, V(0.3, 0.6, -0.6)], light: { sunPos: V(4, 12, 6), sun: 2.8, hemi: 1.0, shadowR: 8 }, fog: [0xbcd0d0, 12, 60] });
  // cross-section diorama: sand bed slab with layered face, water volume above it
  const sandFace = new THREE.MeshStandardMaterial({ map: K.layerTex(['#d8b98a', '#c9a674', '#e2c99c', '#b8925e', '#d1b07e'], 4), roughness: 0.95 }); sandFace.map.repeat.set(10, 1.6);
  const sandTop = new THREE.MeshStandardMaterial({ map: K.speckTex(0xd8b98a, 0.2, 5, [8, 8]), roughness: 0.95 });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 6), [sandFace, sandFace, sandTop, sandTop, sandFace, sandFace]); bed.position.set(0, -1.5, 0); bed.receiveShadow = true; scene.add(bed);
  const wmat = K.waterMat(env, { color: 0x3f98a8, opacity: 0.45, rep: [3, 3], ns: 0.5, envI: 1.2 }); wmat.depthWrite = false;
  const vol = K.box(14, 1.8, 6, wmat); vol.position.set(0, 0.9, 0); vol.castShadow = false; scene.add(vol);
  const surf = K.mesh(new THREE.PlaneGeometry(14, 6), K.waterMat(env, { color: 0x2f7d8e, opacity: 0.7, rep: [3, 2], ns: 0.8 }), false, false); surf.rotation.x = -Math.PI / 2; surf.position.y = 1.81; scene.add(surf);
  // grains drifting along the bed
  const gr = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), M(0xe8cf9e, 0.9), 400); scene.add(gr);
  const r = rng(3); const gp = []; for (let i = 0; i < 400; i++) gp.push([r() * 14 - 7, r() * 5 - 2.5, r() * 0.25, 0.015 + r() * 0.025, r()]);
  const block = K.stoneBlock(1.4, 0.8, 1.2, P.stone); scene.add(block);
  const rope = K.cyl(0.015, 0.015, 3, M(0x8a7050)); scene.add(rope);
  const q = K.text3d('?', 0.9, 0xf0a83a, { emissive: 0xa05010, ei: 0.3 }); scene.add(q);
  const word = K.text3d('ISUKA', 0.5, 0xf3efe6); scene.add(word);
  const o = new THREE.Object3D();
  return {
    scene, camera: cam,
    update(t) {
      const flow = 1.2;
      gp.forEach(([x0, z, h, s, ph], i) => { const x = ((x0 + t * flow * (0.5 + ph) + 7) % 14) - 7; o.position.set(x, 0.02 + h * Math.abs(Math.sin(t * 3 + i)), z); o.scale.setScalar(s); o.updateMatrix(); gr.setMatrixAt(i, o.matrix); });
      gr.instanceMatrix.needsUpdate = true;
      rise(word, t, C.isuka, V(-2.6, -0.9, 3.05), { s: 1 });
      // block lowers onto sand at "anicut", then settles and tilts into the sand
      const land = C.anicutQ;
      const dk = (t - (land - 0.7)) / 0.7;
      const sink = sstep(land, land + 0.9, t);
      block.position.set(1.8, lerp(4.2, 0.4, easeOut(clamp(dk))) - sink * 0.55, 0);
      block.rotation.z = sink * 0.32; block.rotation.x = sink * 0.08;
      rope.position.set(1.8, block.position.y + 1.9, 0); rope.visible = t < land + 0.2;
      rise(q, t, C.kadataru, V(1.9, 2.6, 0.5), { s: 1 });
      q.rotation.y = Math.sin(t * 2) * 0.3;
      K.camPath(cam, [
        { t: C.problem, p: [0, 4.5, 10], l: [0, 1.6, 0], fov: 40 },
        { t: C.isuka, p: [-1, 0.6, 9.2], l: [-0.5, -0.6, 0], fov: 40 },
        { t: C.isuka2, p: [1.0, 0.8, 8.5], l: [1.2, -0.2, 0], fov: 40 },
        { t: C.answer, p: [2.2, 1.6, 7.0], l: [1.6, 0.6, 0], fov: 38 },
      ], t);
    },
  };
}

// ===== S07: Kallanai — the 2,000-year-old weir still standing on sand =====
function s07(ctx) {
  const { scene, cam, env } = stage(ctx, { sky: [0x7aa8d0, 0xf6d6a0, 0xb08a5a, V(0.7, 0.18, -0.6)], light: { sunPos: V(12, 6, -6), sun: 3.4, sunCol: 0xffc888, hemi: 0.8, sky: 0xffe0b0, shadowR: 16 }, fog: [0xf0d0a0, 25, 120] });
  const sandTop = new THREE.MeshStandardMaterial({ map: K.speckTex(0xd2b282, 0.22, 8, [20, 20]), roughness: 0.95 });
  ground(scene, 200, 200, sandTop, -0.6);
  // curved weir of old stone blocks
  const blk = new THREE.BoxGeometry(0.9, 0.6, 1.4); const N = 120;
  const im = new THREE.InstancedMesh(blk, new THREE.MeshStandardMaterial({ map: K.speckTex(0x9a8a72, 0.3, 2, [1, 1]), roughness: 0.95 }), N * 2);
  im.castShadow = im.receiveShadow = true;
  const o = new THREE.Object3D(); const r = rng(5); const c = new THREE.Color(); const arcR = 30;
  for (let i = 0; i < N * 2; i++) {
    const row = i % 2, k = (i >> 1) / N; const a = -0.55 + k * 1.1;
    o.position.set(Math.sin(a) * arcR, -0.3 + row * 0.6, -Math.cos(a) * arcR + arcR); o.rotation.y = -a + (r() - .5) * 0.04; o.scale.set(1 + r() * 0.1, 1, 1 - row * 0.15);
    o.updateMatrix(); im.setMatrixAt(i, o.matrix); c.setHSL(0.09, 0.15 + r() * 0.1, 0.42 + r() * 0.12); im.setColorAt(i, c);
  }
  scene.add(im);
  const upW = K.waterMat(env, { color: 0x3a8ea0, rep: [20, 8], ns: 0.5 });
  const up = K.mesh(new THREE.PlaneGeometry(200, 80), upW, false, true); up.rotation.x = -Math.PI / 2; up.position.set(0, 0.62, -40 + 0); scene.add(up);
  // clip upstream water to the arc: approximate with a big disc centred behind the weir
  up.geometry = new THREE.CircleGeometry(arcR - 0.6, 64, Math.PI / 2 - 0.6, 1.2); up.position.set(0, 0.62, arcR); up.rotation.x = -Math.PI / 2;
  up.geometry = new THREE.RingGeometry(arcR - 0.2, arcR + 60, 64, 1, -Math.PI / 2 - 0.6, 1.2); 
  const downW = K.waterMat(env, { color: 0x4aa0b0, rep: [30, 10], ns: 0.8 });
  const down = K.mesh(new THREE.PlaneGeometry(200, 60), downW, false, true); down.rotation.x = -Math.PI / 2; down.position.set(0, -0.5, 30); scene.add(down);
  // falling sheets along the arc
  const sheets = [];
  for (let i = 0; i < 9; i++) { const a = -0.5 + i / 8 * 1.0; const lip = V(Math.sin(a) * (arcR - 0.5), 0.62, -Math.cos(a) * (arcR - 0.5) + arcR); const s = K.fallSheet(env, { lip, dir: V(-Math.sin(a), 0, Math.cos(a)), across: V(Math.cos(a), 0, Math.sin(a)), width: 3.6, v: 1.0, len: 0.5 }); scene.add(s); sheets.push(s); }
  // gopuram silhouette far off
  const gp = new THREE.Group(); for (let i = 0; i < 7; i++) { const b = K.box(6 - i * 0.7, 1.2, 3 - i * 0.3, M(0xc9a070, 0.9)); b.position.y = 0.6 + i * 1.2; gp.add(b); }
  gp.position.set(-30, -0.6, -40); scene.add(gp);
  const y2k = K.text3d('2000', 1.0, 0xf3efe6); scene.add(y2k);
  const yrs = K.text3d('YEARS OLD', 0.34, 0xf0d39a); scene.add(yrs);
  const kal = K.text3d('KALLANAI', 0.48, 0xf0a83a, { emissive: 0x803000, ei: 0.25 }); scene.add(kal);
  // cutaway sand section shown in the last beat (the weir sitting on sand)
  const sec = new THREE.MeshStandardMaterial({ map: K.layerTex(['#d8b98a', '#c9a674', '#e2c99c', '#b8925e'], 8), roughness: 0.95 }); sec.map.repeat.set(8, 1.2);
  const cut = K.box(30, 3, 0.3, sec); cut.position.set(0, -2.1, 6); scene.add(cut);
  return {
    scene, camera: cam,
    update(t) {
      upW.userData.flow(t, 0, 0.1); downW.userData.flow(t, 0, -0.6);
      sheets.forEach(s => s.userData.update(t, 0.9, 3.6));
      rise(y2k, t, C.y2000, V(0, 4.2, 4), { s: 1 }); y2k.visible = y2k.visible && t < C.nilabadi;
      rise(yrs, t, C.y2000 + 0.25, V(0, 3.1, 4), { s: 1 }); yrs.visible = yrs.visible && t < C.nilabadi;
      rise(kal, t, C.kallanai, V(0, 2.2, 4.2), { s: 1 }); kal.visible = kal.visible && t < C.nilabadi;
      K.camPath(cam, [
        { t: C.answer, p: [6, 12, 34], l: [0, 0, 6], fov: 40 },
        { t: C.karikala, p: [3, 4.5, 20], l: [0, 1.5, 4], fov: 38 },
        { t: C.nilabadi - 0.05, p: [1.5, 3.5, 16], l: [0, 2.5, 4], fov: 38 },
        { t: C.nilabadi + 0.4, p: [12, -0.2, 14], l: [0, -0.8, 2.5], fov: 36 },
        { t: C.ade, p: [13, 0.0, 12], l: [0, -0.6, 2.0], fov: 34 },
      ], t);
    },
  };
}

export const SHOTS_A = [
  { name: 's01a_street', start: 0, end: C.british, build: s01a, spread: 1.0, register: [[C.godavari + 0.75, C.godavari + 1.1]] },
  { name: 's01b_pooja', start: C.british, end: C.enduku - 0.12, build: ctx => pooja(ctx, 'a'), spread: 0.7, register: [[C.devudi + 0.25, C.devudi + 0.75]] },
  { name: 's02_question', start: C.enduku - 0.12, end: C.y1833 - 0.25, build: ctx => pooja(ctx, 'b'), spread: 0.9, register: [[C.gauravam, C.gauravam + 0.45]] },
  { name: 's03a_1833', start: C.y1833 - 0.25, end: C.dokkala - 0.1, build: s03a, spread: 1.24, register: [[C.y1833 + 0.02, C.y1833 + 0.5]] },
  { name: 's03b_karuvu', start: C.dokkala - 0.1, end: C.river - 0.1, build: s03b, spread: 1.0, register: [[C.lakshala + 0.4, C.chanipoyaru + 0.3]] },
  { name: 's04a_river', start: C.river - 0.1, end: C.polalaki - 0.1, build: s04a, spread: 1.8 },
  { name: 's04b_drop', start: C.polalaki - 0.1, end: C.appudu - 0.05, build: s04b, spread: 1.24, register: [[C.chukka, C.chukka + 0.35]] },
  { name: 's05_cotton', start: C.appudu - 0.05, end: C.problem - 0.1, build: s05, spread: 1.6, register: [[C.cotton - 0.1, C.cotton + 0.45], [C.survey + 0.2, C.survey + 0.8]] },
  { name: 's06_sand', start: C.problem - 0.1, end: C.answer - 0.1, build: s06, spread: 1.24, register: [[C.anicutQ, C.anicutQ + 0.4]] },
  { name: 's07_kallanai', start: C.answer - 0.1, end: C.ade - 0.1, build: s07, spread: 1.24, register: [[C.kallanai, C.kallanai + 0.4], [C.nilabadiHit - 0.2, C.nilabadiHit + 0.6]] },
];
