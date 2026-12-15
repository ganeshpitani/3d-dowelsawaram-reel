// COTTON DORA — Dowleswaram Anicut. 32 shots; every cut / pop / camera key sits on a spoken word: Wd('word', line).
// Sets: HOME (pooja room + meal) · VALLEY (the Godavari: famine → flood → survey → Kallanai → construction → canals → green delta) · MUSEUM.
import * as THREE from 'three';
import { clamp, lerp, eio, rnd, spring, softBack, easeOutBack, popIn, popInOut } from './core/lib.js';
import { T, Wd } from './core/timing.js';
import * as WD from './world.js';
import { V3 } from './world.js';
import { Person, HOLD } from './people.js';
import * as N from './nature.js';
import * as IN from './interiors.js';

const mix = (a, b, k) => a.clone().lerp(b, k);
const talk = (t, on = 1) => (on ? 0.3 + 0.7 * Math.abs(Math.sin(t * 13)) * (0.6 + 0.4 * Math.sin(t * 5.3)) : 0);
const blink = (t, off = 0) => (((t + off) % 3.1) < 0.12 ? 1 : 0);
const std = (o) => new THREE.MeshStandardMaterial(o);
const H = N.height;
const R = Math.PI / 180;

const LOOKS = {
  cotton: { ...IN.COTTON_LOOK, hair: 'topee', capCol: '#EFE8D6' },
  officer1: { skin: '#EBC8AA', hair: 'topee', hairCol: '#8A6A44', capCol: '#D8CCA8', bandCol: '#1F2A44', uniform: '#1F2F5A', collar: '#A8262A', belt: '#A8262A', lower: 'pants', lowerCol: '#EDE8DC', mustache: true, sideburns: '#8A6A44' },
  officer2: { skin: '#F0CDB0', hair: 'short', hairCol: '#C89A5A', uniform: '#A8262A', lower: 'pants', lowerCol: '#2A2E3A', mustache: true, sideburns: '#C89A5A' },
  karikala: { skin: '#8A5A3C', hair: 'crown', hairCol: '#1C1410', bare: true, jewel: true, lower: 'dhoti', lowerCol: '#F2E6C8', border: '#C9A13B', mustache: true },
  granny: { skin: '#8A5A3C', hair: 'bun', hairCol: '#B9B4AC', lower: 'saree', sareeCol: '#F0E4C8', sareeBorder: '#B8322E', blouse: '#B8322E' },
  farmer: { skin: '#8A5A3C', hair: 'short', shirt: '#F1EEE6', lower: 'lungi', lowerCol: '#2F4E8C', lowerCol2: '#DCE3F0', check: true, towel: '#B8322E', mustache: true },
  amma: { skin: '#9A6444', hair: 'bun', lower: 'saree', sareeCol: '#2E7A4A', sareeBorder: '#E2B33C', blouse: '#C8452E' },
  youth: { skin: '#94603F', hair: 'short', shirt: '#5E8F4E', shirtCheck: '#2E5A2A', lower: 'lungi', lowerCol: '#E8E2D4', lowerCol2: '#8A2E2E', check: true },
  elder: { skin: '#7A4E34', hair: 'grey', banian: true, shirt: '#F4F1EA', lower: 'dhoti', lowerCol: '#F2EEE4', border: '#C9A13B', mustache: true },
  kid: { skin: '#94603F', hair: 'short', shirt: '#E2B33C', lower: 'pants', lowerCol: '#2F4E8C' },
  famE: { skin: '#6E4630', hair: 'grey', bare: true, thin: true, lower: 'dhoti', lowerCol: '#C8BCA4', mustache: true },
  famM: { skin: '#7E5238', hair: 'bun', lower: 'saree', sareeCol: '#8A7A64', sareeBorder: '#5A4A3A', blouse: '#6A5A48' },
  famK: { skin: '#7E5238', hair: 'short', bare: true, thin: true, lower: 'lungi', lowerCol: '#9A8A70', lowerCol2: '#7A6A50' },
  assistant: { skin: '#7A4E34', hair: 'turban', capCol: '#F1ECE2', shirt: '#F1ECE2', lower: 'dhoti', lowerCol: '#F2EEE4', mustache: true },
  coolie1: { skin: '#6E4630', hair: 'turban', capCol: '#D8CDB8', bare: true, lower: 'dhoti', lowerCol: '#E2D8C2' },
  coolie2: { skin: '#7E5238', hair: 'bun', lower: 'saree', sareeCol: '#B8452E', sareeBorder: '#2E5A8A', blouse: '#2E5A8A' },
  coolie3: { skin: '#5E3C28', hair: 'short', bare: true, lower: 'lungi', lowerCol: '#3E5A8A', lowerCol2: '#C8CCD4', check: true, thread: true },
};
const TINT = { dawn: '#FFE6D0', noon: '#FFFFFF', famine: '#F6E0C4', storm: '#8D97A8', night: '#7D8CB0', sunset: '#FFD2B4', home: '#FFE6C8', museum: '#FFF0DE' };
Object.assign(WD.TOD, {
  famine: { top: '#7F98B6', hor: '#EBD5AA', bot: '#D9C29A', sun: '#FFF0D2', sunI: 3.7, sunDir: [-0.3, 0.9, 0.3], hemiS: '#EADCC2', hemiG: '#8A6A40', hemiI: 0.8, fog: '#E4CFA6', fogD: 0.0046, exposure: 1.0, glow: '#FFF4D8' },
  golden: { top: '#3A66A8', hor: '#FFC98A', bot: '#E8A870', sun: '#FFC48A', sunI: 3.0, sunDir: [-0.8, 0.2, 0.45], hemiS: '#C8D2E8', hemiG: '#6A5038', hemiI: 0.75, fog: '#F2C8A0', fogD: 0.0028, exposure: 1.0, glow: '#FFA860' },
});
HOLD.staff = (g, x, y) => { g.translate(x, y); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#F4F0E6' : '#C8302A'; g.fillRect(-7, -300 + i * 52, 14, 52); } g.strokeStyle = '#24160E'; g.lineWidth = 3; g.strokeRect(-7, -300, 14, 416); };
HOLD.book = (g, x, y) => { g.translate(x, y - 20); g.rotate(-0.3); g.fillStyle = '#5A3A22'; g.fillRect(-10, -40, 74, 92); g.fillStyle = '#F4EEDC'; g.fillRect(-4, -34, 64, 80); g.strokeStyle = '#8A7A64'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(2, -24 + i * 12); g.lineTo(54, -24 + i * 12); g.stroke(); } };
HOLD.plan = (g, x, y) => { g.translate(x, y); g.rotate(0.2); g.fillStyle = '#EDE2C4'; g.fillRect(-14, -120, 28, 150); g.fillStyle = '#C8B48A'; g.beginPath(); g.ellipse(0, -120, 14, 6, 0, 0, 7); g.fill(); };
HOLD.sand = (g, x, y) => { g.translate(x, y); g.fillStyle = '#D8C49A'; g.beginPath(); g.ellipse(0, -6, 30, 14, 0, 0, 7); g.fill(); };

export function buildShots(E) {
  const S = [], CUES = [], BEATS = new Set();
  const cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 4000);
  const add = (id, at, note, draw, trans) => S.push({ id, at, note, draw, trans });
  const beat = (...ts) => ts.forEach((x) => BEATS.add(+x.toFixed(2)));
  const W = (w, l) => Wd(w, l);
  const Wn = (w, l, n) => { const nm = (x) => String(x).toLowerCase().replace(/[^a-z0-9']+/g, ''); const hits = T.words.filter((x) => x.line === l && nm(x.w).startsWith(nm(w))); if (!hits[n]) throw new Error('no ' + w + '#' + n); return hits[n].s; };
  E.renderer.localClippingEnabled = true;
  const faceList = [];
  const shoot = (scene, people, from, to, at, at2, k, look = {}) => {
    if (cam.fov !== (look.fov || 40)) { cam.fov = look.fov || 40; cam.updateProjectionMatrix(); }
    cam.position.copy(mix(from, to, k)); const tg = at2 ? mix(at, at2, k) : at; cam.lookAt(tg);
    if (look.roll) cam.rotateZ(look.roll);
    if (look.shake) { cam.position.x += Math.sin(look.t * 53) * look.shake; cam.position.y += Math.sin(look.t * 71) * look.shake; }
    cam.updateMatrixWorld();
    people.forEach((p) => p.group.visible && p.face(cam));
    faceList.forEach((b) => { if (b.visible && b.parent === scene) b.rotation.y = Math.atan2(cam.position.x - b.position.x, cam.position.z - b.position.z); });
    window.__last = { scene, cam };
    E.render(scene, cam, { bloom: 0.3, aperture: 0.0012, maxblur: 0.006, ...look, focus: look.focus ?? cam.position.distanceTo(look.focusAt || tg) });
  };
  const pop = (obj, k, base = 1) => { obj.visible = k > 0.001; obj.scale.setScalar(Math.max(0.001, k * base)); return obj; };
  const keys = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], eio((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };

  // ═════════════════════════ SET 1 · HOME ═════════════════════════
  const HM = IN.homeSet(E), hm = HM.scene;
  const granny = new Person(LOOKS.granny, { height: 1.52 }), hKid = new Person(LOOKS.kid, { height: 1.12 }), hFarmer = new Person(LOOKS.farmer, { height: 1.7 });
  const hmPeople = [granny, hKid, hFarmer]; hmPeople.forEach((p) => { hm.add(p.group); p.mat.color.set(TINT.home); p.mat.fog = false; });
  const hmQ = WD.board('?', { w: 0.34, h: 0.34, bg: '#FFD43B', fg: '#2A1A10', lit: true, radius: 140 }); hm.add(hmQ);
  const hmTitle = WD.board(['COTTON DORA', 'SIR ARTHUR COTTON · 1803 – 1899'], { w: 1.5, h: 0.62, bg: 'rgba(24,14,8,0.72)', fg: '#FFE2A0', lit: true, sizes: [150, 56], radius: 30 }); hm.add(hmTitle);
  const showHM = (o = {}) => { hmPeople.forEach((p) => p.show(false)); hmQ.visible = hmTitle.visible = false; HM.update(o.t || 0, o); };
  const lookH = (o = {}) => ({ exposure: 0.82, bloom: 0.22, bloomThreshold: 0.92, warm: 0.0, sat: 1.02, vignette: 0.3, ...o });
  const CAB = (x, y, z) => V3(x, y, z - 2.72);   // cabinet-local → world

  // ═════════════════════════ SET 2 · THE GODAVARI VALLEY ═════════════════════════
  const VL = WD.outdoor(E, { shadowBox: 40 }), vl = VL.scene; WD.textures();
  const setShadow = (b) => { const c = VL.sun.shadow.camera; if (c.right !== b) { Object.assign(c, { left: -b, right: b, top: b, bottom: -b }); c.updateProjectionMatrix(); } };
  vl.add(N.terrain());
  const upR = N.riverRibbon(-1900, N.WEIR_X), dnR = N.riverRibbon(N.WEIR_X, 900), seaM = N.sea(); vl.add(upR, dnR, seaM);
  const canal = N.canalWater(); vl.add(canal);
  // flood sheets in the paddy plots either side of the canal
  const floods = [-1, 1].map((s) => { const zs = []; for (let z = -66; z >= -600; z -= 6) zs.push(z); const pos = [], idx = []; zs.forEach((z, i) => { pos.push(0, 0, z, 0, 0, z); if (i) { const o = (i - 1) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); const uv = new Float32Array(pos.length / 3 * 2); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, WD.waterMat('#6E8A84', { normal: 0.25 })); m.material.side = THREE.DoubleSide; m.receiveShadow = true; m.position.y = 0.47;
    m.userData.spread = (w) => { const p = g.attributes.position; zs.forEach((z, i) => { const cx = N.canalX(z), a = cx + s * 10, b = cx + s * (10 + w); p.setXYZ(i * 2, a, 0, z); p.setXYZ(i * 2 + 1, b, 0, z); uv.set([a / 20, z / 20, b / 20, z / 20], i * 4); }); p.needsUpdate = true; g.attributes.uv.needsUpdate = true; g.computeBoundingSphere(); m.visible = w > 0.5; };
    vl.add(m); return m; });
  vl.add(N.grass()); vl.add(N.reeds()); const paddy = N.paddyPlots(); vl.add(paddy);
  const FP = N.forestPoints(); Object.entries(FP).forEach(([k, pts], i) => vl.add(N.trees(k, pts, i + 1)));
  vl.add(N.rocks());
  const kal = N.kallanai(); vl.add(kal);
  const gop = N.gopuram(); { const x = N.KAL_X - 60, z = N.zc(N.KAL_X) + 128; gop.position.set(x, H(x, z) - 1, z); gop.rotation.y = 0.35; gop.scale.setScalar(1.1); vl.add(gop); }
  const weir = N.anicut(); vl.add(weir);
  const sluice = N.headSluice(); sluice.position.set(N.canalX(-50), 0, -50); vl.add(sluice);
  const clouds = N.clouds(); vl.add(clouds);
  const birds = N.birds(16); vl.add(birds);
  const boat = N.boat(); vl.add(boat);
  // village: thatched huts + palms
  const thatchT = WD.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9A7A48'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${rnd(i) < 0.5 ? '70,50,26' : '200,170,110'},${0.2 + rnd(i * 3) * 0.4})`; g.lineWidth = 1 + rnd(i * 5) * 2; const x = rnd(i * 7) * w, y = rnd(i * 11) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd(i) - 0.5) * 4, y + 18 + rnd(i * 2) * 16); g.stroke(); } }, { repeat: [3, 2] });
  const huts = []; [[-104, -84, 0.3], [-84, -96, -0.4], [-118, -100, 0.9], [-92, -74, 2.6], [-72, -82, -1.2], [-110, -70, 1.8], [-128, -88, 0.1]].forEach(([x, z, r], i) => { const hh = WD.hut(); hh.children[1].material = std({ map: thatchT, roughness: 1, color: '#E0D0B0' }); hh.children[0].material = std({ color: i % 2 ? '#D8C8A8' : '#C9A882', roughness: 0.95, map: N.NT.detail }); hh.position.set(x, H(x, z), z); hh.rotation.y = r; hh.scale.setScalar(0.85 + rnd(i) * 0.2); hh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); vl.add(hh); huts.push(hh); });
  const palms = []; [[-80, -66], [-122, -76], [-100, -108], [-64, -98], [-136, -96], [-58, -74], [-112, -60], [-30, -84], [-8, -76], [30, -66], [44, -74], [-150, -70], [-46, -150], [-6, -150], [-70, -140], [20, -120], [-140, -130]].forEach(([x, z], i) => { const p = WD.palm(i + 3, 8 + rnd(i) * 5); p.position.set(x, H(x, z) - 0.1, z); vl.add(p); palms.push(p); });
  // camp + construction
  const tents = [[14, -63, 0.3], [24, -66, -0.2], [33, -62, 0.5]].map(([x, z, r]) => { const t = N.tent(); t.position.set(x, H(x, z), z); t.rotation.y = r; vl.add(t); return t; });
  const kilns = [[-6, -62], [40, -60]].map(([x, z]) => { const k = N.limeKiln(); k.position.set(x, H(x, z), z); vl.add(k); return k; });
  const poles = N.bamboo(60); vl.add(poles);
  const stones = N.stonePile(260, 4); vl.add(stones);
  const sacks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 12, 8).scale(1, 0.62, 0.8), std({ color: '#EAE2CE', roughness: 1, map: N.NT.detail }), 24); sacks.castShadow = true; vl.add(sacks);
  { const m = new THREE.Matrix4(); for (let i = 0; i < 24; i++) { const x = -2 + (i % 6) * 0.9 + (Math.floor(i / 12)) * 0.4, z = -60 - Math.floor(i / 6) % 2 * 0.8, y = H(x, z) + 0.25 + Math.floor(i / 12) * 0.5; m.makeRotationY(rnd(i) * 3); m.setPosition(x, y, z); sacks.setMatrixAt(i, m); } }
  const theo = IN.theodolite(); vl.add(theo);
  const block = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 1.3), std({ map: (() => { const t = N.NT.masonry.clone(); t.needsUpdate = true; return t; })(), roughness: 0.85 })); block.castShadow = true; vl.add(block);
  const ringN = 300, rPos = new Float32Array(ringN * 3), rGeo = new THREE.BufferGeometry(); rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  const sandFx = new THREE.Points(rGeo, new THREE.PointsMaterial({ color: '#D8C49A', size: 0.05, transparent: true, opacity: 0.9 })); sandFx.frustumCulled = false; vl.add(sandFx);
  const pot = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.12, 0.01], [0.24, 0.12], [0.27, 0.26], [0.2, 0.42], [0.11, 0.48], [0.13, 0.54], [0.1, 0.55]].map(([x, y]) => new THREE.Vector2(x, y)), 24), std({ color: '#A8562E', roughness: 0.8, side: THREE.DoubleSide, map: N.NT.detail })); pot.castShadow = true; vl.add(pot);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14).scale(1, 1.35, 1), new THREE.MeshPhysicalMaterial({ color: '#CFE6F0', roughness: 0.02, transmission: 0.6, thickness: 0.2, clearcoat: 1, ior: 1.33 })); vl.add(drop);
  const puff = N.smoke(40, '#F4EEE4'); vl.add(puff);
  // people of the valley
  const cotton = new Person(LOOKS.cotton, { height: 1.78 }), rider = new Person(LOOKS.cotton, { horse: true, height: 1.7 }), asst = new Person(LOOKS.assistant, { height: 1.66 });
  const karikala = new Person(LOOKS.karikala, { height: 1.8 }), farmer = new Person(LOOKS.farmer), amma = new Person(LOOKS.amma, { height: 1.55 }), youth = new Person(LOOKS.youth, { height: 1.72 }), elder = new Person(LOOKS.elder, { height: 1.62 }), kid = new Person(LOOKS.kid, { height: 1.1 });
  const famE = new Person(LOOKS.famE, { height: 1.6 }), famM = new Person(LOOKS.famM, { height: 1.52 }), famK = new Person(LOOKS.famK, { height: 1.02 });
  const off1 = new Person(LOOKS.officer1, { height: 1.8 }), off2 = new Person(LOOKS.officer2, { height: 1.76 });
  const coolies = []; for (let i = 0; i < 9; i++) coolies.push(new Person(LOOKS['coolie' + ((i % 3) + 1)], { height: 1.55 + rnd(i) * 0.15, res: 0.9 }));
  const vlPeople = [cotton, rider, asst, karikala, farmer, amma, youth, elder, kid, famE, famM, famK, off1, off2, ...coolies]; vlPeople.forEach((p) => vl.add(p.group));
  const P = (p, x, z, dy = 0) => p.show(true).at(x, H(x, z) + dy, z);
  // labels (lit, they face the camera)
  const lbl = (lines, o) => { const b = WD.board(lines, { lit: true, ...o }); vl.add(b); faceList.push(b); return b; };
  const L1833 = lbl(['1833'], { w: 7, h: 3, bg: 'rgba(40,20,10,0.72)', fg: '#FFB43A', radius: 60 });
  const Ldokkala = lbl(['DOKKALA KARUVU', 'the great famine · 1832-33'], { w: 2.6, h: 0.9, bg: 'rgba(40,20,10,0.78)', fg: '#FFFFFF', sizes: [110, 52], radius: 40 });
  const Lsea = lbl(['BAY OF BENGAL', '→ wasted to the sea'], { w: 40, h: 12, bg: 'rgba(14,30,44,0.66)', fg: '#FFFFFF', sizes: [110, 60], radius: 60 });
  const Lcotton = lbl(['SIR ARTHUR COTTON', 'Madras Engineers · 1803 – 1899'], { w: 2.5, h: 0.78, bg: 'rgba(120,24,24,0.86)', fg: '#FFFFFF', sizes: [110, 52], radius: 40 });
  const Lisuka = lbl(['ISUKA', 'sand riverbed'], { w: 1.7, h: 0.72, bg: 'rgba(60,44,20,0.8)', fg: '#FFE2A0', sizes: [120, 52], radius: 36 });
  const Lq = lbl('?', { w: 0.7, h: 0.7, bg: '#FFD43B', fg: '#2A1A10', radius: 140 });
  const LTN = lbl(['TAMIL NADU', 'Kaveri river'], { w: 14, h: 5, bg: 'rgba(60,24,10,0.72)', fg: '#FFE2A0', sizes: [120, 60], radius: 60 });
  const Lkal = lbl(['KALLANAI', '~2,000 YEARS OLD'], { w: 3.4, h: 1.3, bg: 'rgba(40,24,10,0.8)', fg: '#FFE2A0', sizes: [120, 70], radius: 46 });
  const Lstand = lbl(['STILL STANDING', 'on sand'], { w: 2.4, h: 0.9, bg: 'rgba(20,40,30,0.8)', fg: '#FFFFFF', sizes: [110, 70], radius: 40 });
  const L1847 = lbl(['1847'], { w: 10, h: 4.2, bg: 'rgba(40,20,10,0.72)', fg: '#FFB43A', radius: 70 });
  const Ldow = lbl(['DOWLESWARAM', 'Godavari'], { w: 12, h: 4, bg: 'rgba(20,30,40,0.7)', fg: '#FFFFFF', sizes: [120, 60], radius: 60 });
  const Lbubble = lbl(['"IDI DABBU', 'WASTE!"'], { w: 2.3, h: 1.0, bg: '#FFFFFF', fg: '#8A1A14', sizes: [100, 100], radius: 60 });
  const L1852 = lbl(['1852', 'ANICUT READY'], { w: 14, h: 6.4, bg: 'rgba(40,20,10,0.72)', fg: '#FFB43A', sizes: [150, 70], radius: 80 });
  const L10 = lbl(['10 LAKH', 'ACRES'], { w: 2.6, h: 1.3, bg: 'rgba(20,50,20,0.82)', fg: '#FFE27A', sizes: [130, 80], radius: 50 });
  const Lbowl = lbl(['RICE BOWL', 'OF ANDHRA PRADESH'], { w: 46, h: 17, bg: 'rgba(40,24,8,0.7)', fg: '#FFD27A', sizes: [130, 70], radius: 80 });
  const Ldora = lbl(['COTTON DORA'], { w: 2.6, h: 0.72, bg: '#F2A01E', fg: '#3A1A08', radius: 40 });
  const Lplan = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.95), new THREE.MeshBasicMaterial({ toneMapped: false, map: WD.canvasTex(1040, 760, (g, w, h) => {
    g.fillStyle = '#EDE2C4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5A3A22'; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#3A2A1A'; g.font = '900 54px Inter'; g.textAlign = 'center'; g.fillText('BUILD ON SAND: THE KALLANAI WAY', w / 2, 86);
    g.fillStyle = '#D8C08A'; g.fillRect(40, 430, w - 80, 270); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(120,90,50,0.5)'; g.fillRect(40 + rnd(i) * (w - 80), 430 + rnd(i + 3) * 270, 4, 4); }
    g.fillStyle = '#4E7A9A'; g.fillRect(40, 300, 330, 130); g.fillStyle = '#4E7A9A'; g.fillRect(700, 360, w - 740, 70);
    for (let i = 0; i < 4; i++) { g.fillStyle = '#8A7A64'; g.fillRect(380 + i * 80, 430, 50, 190); g.strokeStyle = '#3A2A1A'; g.lineWidth = 3; g.strokeRect(380 + i * 80, 430, 50, 190); }
    g.fillStyle = '#A69C8A'; g.beginPath(); g.moveTo(370, 430); g.lineTo(370, 290); g.lineTo(450, 290); g.lineTo(720, 410); g.lineTo(720, 430); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#3A2A1A'; g.font = '800 30px Inter'; g.textAlign = 'left'; g.fillText('wide masonry apron', 520, 270); g.fillText('wells sunk into sand', 420, 660); g.fillText('SAND', 70, 520);
  }) })); vl.add(Lplan); faceList.push(Lplan);
  const allLabels = [L1833, Ldokkala, Lsea, Lcotton, Lisuka, Lq, LTN, Lkal, Lstand, L1847, Ldow, Lbubble, L1852, L10, Lbowl, Ldora, Lplan];
  const bowl = IN.riceBowl(); vl.add(bowl);
  const stat = IN.statue(); { const x = -40, z = -63; stat.position.set(x, H(x, z) - 0.05, z); stat.rotation.y = 0.35; } vl.add(stat);

  /** reset the whole valley for a shot */
  const showV = (o = {}) => {
    const t = o.t || 0, green = o.green ?? 1;
    N.TER.uGreen.value = green; N.VEG.uGreen.value = green; N.VEG.uTime.value = t; N.VEG.uWind.value = o.wind ?? 1; N.VEG.uGrow.value = o.grassGrow ?? lerp(0.45, 1, green); N.setCanopy(o.canopy ?? green);
    paddy.visible = (o.grow ?? 0) > 0.02; N.PADDY.value = o.grow ?? 0;
    const up = o.wUp ?? -0.9, dn = o.wDn ?? up; upR.userData.level(up); dnR.userData.level(dn);
    const wc = o.wCol || '#566E5A'; upR.material.color.set(wc); dnR.material.color.set(wc);
    canal.userData.set(o.canal ? o.canal[0] : -3, o.canal ? o.canal[1] : -30, t); canal.visible = !!o.canal;
    floods.forEach((f) => f.userData.spread(o.flood || 0));
    weir.userData.set(o.build || 0, o.flow || 0, t); sluice.visible = !!o.sluice; sluice.userData.lift(o.lift || 0);
    kal.visible = gop.visible = !!o.kal; if (o.kal) { const f = kal.userData.foam.material.map; f.offset.y = -t * 0.9; }
    WD.animWater(t); const rp = WD.TEX.ripple; rp.offset.set(t * 0.05, t * 0.006);
    palms.forEach((p) => p.userData.sway(t));
    tents.forEach((x) => (x.visible = !!o.camp)); kilns.forEach((k) => { k.visible = !!o.camp; if (o.camp) k.userData.smoke.userData.update(t + k.position.x, 10, 2.2, 2.4); });
    sacks.visible = !!o.sacks; poles.visible = !!o.poles; stones.visible = !!o.stones; theo.visible = block.visible = sandFx.visible = pot.visible = drop.visible = puff.visible = false;
    boat.visible = o.boat != null; if (o.boat != null) { const x = o.boat, z = N.zc(x) + 14; boat.position.set(x, up + 0.05, z); boat.rotation.y = Math.atan2(N.zc(x + 1) - N.zc(x), 1) * -1; boat.rotation.z = Math.sin(t * 1.3) * 0.03; }
    bowl.visible = false; stat.visible = !!o.statue;
    allLabels.forEach((b) => (b.visible = false)); vlPeople.forEach((p) => { p.show(false); p.flip = false; p.group.scale.setScalar(1); p.mat.color.set(TINT[o.tint || o.tod || 'dawn']); });
    VL.focusAt.copy(o.sunAt || V3(0, 0, -40)); VL.setTOD(o.tod || 'dawn', o.tod2, o.k || 0, { stars: 0 }); vl.fog.density *= o.fogK ?? 0.55; if (o.fogD != null) vl.fog.density = o.fogD; setShadow(o.box || 40);
    clouds.userData.tint(o.cloudCol || '#FFFFFF', o.cloudO ?? 0.8); birds.visible = !!o.birds;
  };
  const lookV = (o = {}) => ({ exposure: VL.look.exposure, bloom: 0.22, bloomThreshold: 0.88, vignette: 0.22, sat: 1.1, ...o });
  const setGrow = (g) => { N.PADDY.value = g; };

  // ═════════════════════════ SET 3 · MUSEUM ═════════════════════════
  const MU = IN.museumSet(E), mu = MU.scene;
  const visitor = new Person(LOOKS.youth, { height: 1.7 }), visKid = new Person(LOOKS.kid, { height: 1.12 }); [visitor, visKid].forEach((p) => { mu.add(p.group); p.mat.color.set(TINT.museum); });
  const lookM = (o = {}) => ({ exposure: 1.0, bloom: 0.35, bloomThreshold: 0.85, vignette: 0.3, ...o });

  // ═════════════════════════ SHOTS ═════════════════════════
  // ── [0] Godavari intlo … pooja room lo untundi. ──
  add('S01', 0, 'home: crane down onto the pooja shelf, granny lights the lamp, rack to the Cotton photo', (lt, d, t, blit) => {
    showHM({ t, lamp: 0.75 + 0.25 * popIn(t, W('pooja', 0), 0.6) });
    beat(W('chala', 0), W('British', 0), W('pooja', 0), W('untundi', 0));
    granny.show(true).at(1.05, 0, -1.95).set({ mood: t < W('British', 0) ? 'neutral' : 'happy', blink: blink(t), armL: [-10, -137], armR: [-10, -137], look: [-0.6, -0.2] });
    const k = softBack(lt / d), rack = popIn(t, W('British', 0), 0.9);
    shoot(hm, hmPeople, V3(-1.5, 2.6, 2.6), V3(0.15, 1.5, -0.55), V3(0, 1.2, -2.9), V3(0.35, 1.38, -2.9), k, lookH({ aperture: 0.0016 + rack * 0.001, focusAt: mix(CAB(0, 1.4, 0), CAB(0.6, 1.36, -0.2), rack), t }));
    blit();
  });
  // ── Devudi pakkane. ──
  add('S02', W('Devudi', 0) - 0.08, 'close pan: deity frame → Cotton photo beside it', (lt, d, t, blit) => {
    showHM({ t }); beat(W('pakkane', 0));
    const k = softBack(lt / Math.max(d, 1.1));
    shoot(hm, hmPeople, V3(-0.15, 1.5, -1.45), V3(0.45, 1.46, -1.6), CAB(0, 1.42, -0.22), CAB(0.6, 1.36, -0.2), k, lookH({ aperture: 0.0025, fov: 36, t }));
    blit();
  });
  // ── [1] Enduku? Oka Britisher ki intha gauravam enti? ──
  add('S03', W('Enduku', 1) - 0.08, 'granny + Cotton frame, ? pops, push in', (lt, d, t, blit) => {
    showHM({ t }); beat(W('Enduku', 1), W('Britisher', 1), W('gauravam', 1), W('enti', 1) + 0.6);
    granny.show(true).at(1.0, 0, -1.9).set({ mood: t < W('gauravam', 1) ? 'worried' : 'proud', blink: blink(t), armL: [8, 10], armR: t < W('Britisher', 1) ? [10, 10] : [62, 40], look: [0.6, -0.1], talk: 0 });
    const q = popInOut(t, W('Enduku', 1), T.dur, 0.6) * (1 + 0.12 * Math.sin(t * 6) * popIn(t, W('enti', 1) + 0.4)); pop(hmQ, q).position.copy(CAB(0.92, 1.72, -0.05)); hmQ.rotation.y = -0.35;
    const k = softBack(lt / d);
    shoot(hm, hmPeople, V3(2.2, 1.45, 0.6), V3(1.55, 1.42, -0.45), CAB(0.55, 1.3, 0.2), CAB(0.65, 1.35, 0.3), k, lookH({ aperture: 0.0022, t, focusAt: CAB(0.6, 1.36, 0.3) }));
    blit();
  });

  // ── [2] 1833 lo … karuvu vachindi. ──
  add('S04', W('1833', 2) - 0.08, 'famine wide: cracked dry delta, dead canopy, 1833 pops in the haze', (lt, d, t, blit) => {
    showV({ t, tod: 'famine', green: 0, canopy: 0.05, wUp: -2.7, sunAt: V3(-90, 0, -90), box: 90, tint: 'famine', cloudO: 0.35, birds: true, wind: 0.4 });
    beat(W('1833', 2), W('coast', 2), W('bhayankaramaina', 2), W('karuvu', 2), W('vachindi', 2));
    pop(L1833, easeOutBack(popIn(t, W('1833', 2), 0.7))).position.set(-96, 20 + 1.5 * Math.sin(t), -110);
    P(famE, -86, -74).set({ mood: 'sad', blink: blink(t, 0.5), armL: [4, 4], armR: [4, 30], lean: 4 }); P(famK, -84.9, -74.3).set({ mood: 'sad', blink: blink(t, 1.3), armL: [4, 4], armR: [4, 4] });
    birds.userData.update(t, V3(-90, 26, -120), cam);
    const k = softBack(lt / d), sh = 0.06 * popInOut(t, W('bhayankaramaina', 2), W('karuvu', 2) + 0.3, 0.3);
    shoot(vl, vlPeople, V3(-30, 46, 10), V3(-74, 4.2, -54), V3(-96, 2, -110), V3(-90, 6, -100), k, lookV({ aperture: 0.0004, t, shake: sh, sat: 0.92, warm: 0.05 }));
    blit();
  });
  // ── Dokkala Karuvu. ──
  add('S05', W('Dokkala', 2) - 0.08, 'low over cracked earth, toppled clay pot, DOKKALA KARUVU', (lt, d, t, blit) => {
    showV({ t, tod: 'famine', green: 0, canopy: 0.05, wUp: -2.7, sunAt: V3(-40, 0, -120), box: 14, tint: 'famine', wind: 0.3 });
    beat(W('Karuvu', 2));
    const x = -38, z = -121; pot.visible = true; pot.position.set(x, H(x, z) + 0.22, z); pot.rotation.set(0, 0.6, Math.PI / 2 - 0.1);
    pop(Ldokkala, easeOutBack(popIn(t, W('Dokkala', 2), 0.6))).position.set(x + 0.6, H(x, z) + 1.3, z - 1.2);
    const k = softBack(lt / Math.max(1.2, d));
    shoot(vl, vlPeople, V3(x + 3.4, H(x, z) + 0.45, z + 3.2), V3(x + 2.1, H(x, z) + 0.7, z + 2.2), V3(x, H(x, z) + 0.2, z), V3(x + 0.3, H(x, z) + 0.6, z - 0.6), k, lookV({ aperture: 0.0026, t, sat: 0.9, warm: 0.05, fov: 36 }));
    blit();
  });
  // ── Lakshala mandi aakalitho chanipoyaru. ──
  add('S06', W('Lakshala', 2) - 0.08, 'famine family by the dry well, pull back to the empty village', (lt, d, t, blit) => {
    showV({ t, tod: 'famine', tod2: 'sunset', k: seg01(t, W('chanipoyaru', 2), W('chanipoyaru', 2) + 1.4) * 0.45, green: 0, canopy: 0.05, wUp: -2.7, sunAt: V3(-92, 0, -80), box: 20, tint: 'famine', birds: true, wind: 0.3 });
    beat(W('Lakshala', 2), W('aakalitho', 2), W('chanipoyaru', 2), W('chanipoyaru', 2) + 1.3);
    const sadT = t >= W('aakalitho', 2);
    P(famM, -90.2, -78).set({ mood: 'sad', blink: blink(t, 0.4), tears: sadT ? t : 0, armL: [26, 70], armR: [26, 70], look: [0.2, 0.3] });
    P(famK, -89.4, -77.4).set({ mood: 'sad', blink: blink(t, 1.7), armL: [6, 6], armR: [6, 6], look: [-0.3, -0.3] });
    P(famE, -92.0, -79.2).set({ mood: 'sad', blink: blink(t, 2.4), armL: [4, 4], armR: [12, 50], lean: 6 });
    birds.userData.update(t, V3(-92, 14, -100), cam);
    const k = keys(t, [[W('Lakshala', 2), 0], [W('chanipoyaru', 2), 0.35], [T.lines[3].start, 1]]);
    shoot(vl, vlPeople, V3(-88.2, 1.5, -73.2), V3(-80, 4.5, -60), V3(-90.6, 1.1, -78), V3(-94, 2, -86), k, lookV({ aperture: lerp(0.002, 0.0008, k), t, sat: 0.85, warm: 0.04, focusAt: V3(-90.6, 1.1, -78) }));
    blit();
  });

  // ── [3] Godavari nindaga pravahisthundi… ──
  add('S07', W('Godavari', 3) - 0.08, 'aerial: the Godavari in flood, a sail boat, crane along the river', (lt, d, t, blit) => {
    showV({ t, tod: 'noon', green: 0.3, canopy: 0.6, wUp: -0.35, wCol: '#7A6E50', sunAt: V3(-180, 0, 0), box: 120, boat: -205 + lt * 3.2, birds: true });
    beat(W('nindaga', 3), W('pravahisthundi', 3), W('pravahisthundi', 3) + 0.9);
    birds.userData.update(t, V3(-200, 18, 30), cam);
    const k = eio(clamp(lt / d)) * 0.7 + 0.3 * softBack(lt / d);
    shoot(vl, vlPeople, V3(-320, 58, 95), V3(-232, 22, 62), V3(-120, 0, 0), V3(-190, 0, 10), k, lookV({ aperture: 0, t, fov: 46 }));
    blit();
  });
  // ── kani aa neeru antha samudram loki vellipoyedi. ──
  add('S08', W('kani', 3) - 0.08, 'fly east with the water to the sea; BAY OF BENGAL', (lt, d, t, blit) => {
    showV({ t, tod: 'noon', green: 0.3, canopy: 0.6, wUp: -0.35, wCol: '#7A6E50', sunAt: V3(500, 0, 0), box: 150, cloudO: 0.9 });
    beat(W('samudram', 3), W('vellipoyedi', 3), W('vellipoyedi', 3) + 0.8);
    pop(Lsea, easeOutBack(popIn(t, W('samudram', 3), 0.7)), 1.5).position.set(600, 24, 14);
    const k = eio(clamp(lt / d));
    shoot(vl, vlPeople, V3(180, 34, 52), V3(470, 30, 40), V3(400, 0, 0), V3(820, 12, 10), k, lookV({ aperture: 0, t, fov: 48 }));
    blit();
  });
  // ── Polalaki okka chukka kooda raaledu. ──
  add('S09', W('Polalaki', 3) - 0.08, 'dry field next to the full river: one drop falls and vanishes; farmer despairs', (lt, d, t, blit) => {
    showV({ t, tod: 'famine', green: 0.08, canopy: 0.5, wUp: -0.35, wCol: '#7A6E50', sunAt: V3(-60, 0, -80), box: 16, tint: 'famine', wind: 0.4 });
    beat(W('okka', 3), W('chukka', 3), W('raaledu', 3), W('raaledu', 3) + 0.9);
    const x = -62, z = -79.5, y0 = H(x, z); P(farmer, x - 1.1, z - 0.4).set({ mood: t < W('raaledu', 3) ? 'worried' : 'sad', blink: blink(t), armL: [20, 40], armR: t < W('chukka', 3) ? [40, 60] : [8, 10], look: [0.5, 0.6], tilt: t > W('raaledu', 3) ? Math.sin(t * 7) * 6 : 0 });
    const t0 = W('chukka', 3) - 0.25, fall = clamp((t - t0) / 0.55); drop.visible = t > t0 - 0.3 && t < t0 + 1.0;
    const sq = t > t0 + 0.55 ? Math.max(0.001, 1 - spring((t - t0 - 0.55) / 0.5)) : 1; drop.position.set(x, y0 + 2.0 - 1.95 * fall * fall, z); drop.scale.set(1 + (1 - sq) * 0.8, sq, 1 + (1 - sq) * 0.8);
    puff.visible = t > t0 + 0.55; puff.position.set(x, y0, z); puff.userData.update(t - t0, 1.2, 0.25, 0.25);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x + 4.6, y0 + 1.3, z + 4.6), V3(x + 3.4, y0 + 1.0, z + 3.6), V3(x - 0.5, y0 + 1.0, z), V3(x - 0.2, y0 + 0.7, z), k, lookV({ aperture: 0.0024, t, sat: 0.95, focusAt: V3(x, y0 + 0.5, z), fov: 38 }));
    blit();
  });

  // ── [4] Appudu vacharu Sir Arthur Cotton. ──
  add('S10', W('Appudu', 4) - 0.08, 'dawn hero: low crane up to Cotton on the bank, name card', (lt, d, t, blit) => {
    showV({ t, tod: 'dawn', green: 0.35, canopy: 0.7, wUp: -0.6, wCol: '#6E6E54', sunAt: V3(10, 0, -52), box: 18, birds: true });
    beat(W('vacharu', 4), W('Sir', 4), W('Cotton', 4), W('Cotton', 4) + 0.6);
    const x = 8, z = -52.5; P(cotton, x, z).set({ mood: t < W('Sir', 4) ? 'neutral' : 'proud', blink: blink(t), armL: [10, 12], armR: [30, 70], holdR: HOLD.book, look: [-0.2, -0.1] });
    pop(Lcotton, easeOutBack(popIn(t, W('Sir', 4), 0.6))).position.set(x + 1.15, H(x, z) + 2.35, z - 0.4);
    birds.userData.update(t, V3(30, 22, -10), cam);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x + 1.0, H(x, z) + 0.25, z - 3.2), V3(x + 2.6, H(x, z) + 1.4, z - 5.6), V3(x, H(x, z) + 1.9, z), V3(x + 0.6, H(x, z) + 1.5, z), k, lookV({ aperture: 0.0018, t, focusAt: V3(x, H(x, z) + 1.4, z), fov: 42 }));
    blit();
  });
  // ── Gurram meeda nadi ventane tirigi, ──
  add('S11', W('Gurram', 4) - 0.08, 'tracking: Cotton rides along the river bank at dawn', (lt, d, t, blit) => {
    showV({ t, tod: 'dawn', green: 0.35, canopy: 0.7, wUp: -0.6, wCol: '#6E6E54', sunAt: V3(-40, 0, -52), box: 30, birds: true });
    beat(W('meeda', 4), W('ventane', 4), W('tirigi', 4));
    const x = -70 + lt * 3.4, z = -53.5; P(rider, x, z).set({ gait: t * 7, mood: 'neutral', blink: blink(t), armL: [10, 30], armR: [58, 40], look: [0.6, 0] }); rider.flip = true;
    birds.userData.update(t, V3(-40, 26, 20), cam);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x + 1.5, H(x, z) + 1.9, z - 9.5), V3(x + 0.8, H(x, z) + 1.5, z - 7.2), V3(x, H(x, z) + 1.5, z + 6), V3(x - 0.5, H(x, z) + 1.4, z + 6), k, lookV({ aperture: 0.0012, t, focusAt: V3(x, H(x, z) + 1.4, z), fov: 44 }));
    blit();
  });
  // ── survey chesaru. ──
  add('S12', W('survey', 4) - 0.08, 'Cotton at the theodolite, assistant holds the staff across the sand', (lt, d, t, blit) => {
    showV({ t, tod: 'dawn', green: 0.35, canopy: 0.7, wUp: -2.4, wCol: '#6E6E54', sunAt: V3(-30, 0, -40), box: 24 });
    beat(W('chesaru', 4), W('chesaru', 4) + 0.7);
    const x = -30, z = -46; theo.visible = true; theo.position.set(x + 0.55, H(x + 0.55, z), z); theo.rotation.y = -1.2; theo.userData.head.rotation.y = Math.sin(t * 0.8) * 0.2;
    P(cotton, x, z).set({ mood: 'neutral', blink: 1, armL: [40, 60], armR: [70, 50], look: [0.8, 0], lean: 8 });
    P(asst, x + 7, z + 12).set({ mood: 'neutral', blink: blink(t, 1), armL: [8, 8], armR: [40, 50], holdR: HOLD.staff });
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x - 3.0, H(x, z) + 1.7, z - 5.2), V3(x - 2.2, H(x, z) + 1.6, z - 3.8), V3(x + 3.5, H(x, z) + 0.6, z + 6), V3(x + 3.5, H(x, z) + 0.7, z + 6), k, lookV({ aperture: 0.0016, t, focusAt: V3(x + 0.3, H(x, z) + 1.4, z), fov: 44 }));
    blit();
  });

  // ── [5] Kani problem enti ante, nadi adugu antha isuka. ──
  add('S13', W('Kani', 5) - 0.08, 'dry-season riverbed of sand bars; crane down to Cotton, sand pours from his hand', (lt, d, t, blit) => {
    showV({ t, tod: 'noon', green: 0.35, canopy: 0.7, wUp: -2.75, wCol: '#5E7A6A', sunAt: V3(-8, 0, -6), box: 30 });
    beat(W('problem', 5), W('nadi', 5), W('isuka', 5), W('isuka', 5) + 0.8);
    const x = -10, z = -10, y0 = H(x, z); P(cotton, x, z).set({ mood: t < W('nadi', 5) ? 'neutral' : 'worried', blink: blink(t), armL: [10, 10], armR: t > W('isuka', 5) - 0.4 ? [70, 30] : [20, 40], holdR: t > W('isuka', 5) - 0.4 ? HOLD.sand : null, look: [0.4, 0.5] });
    pop(Lisuka, easeOutBack(popIn(t, W('isuka', 5), 0.6))).position.set(x - 1.2, y0 + 2.6, z + 0.5);
    sandFx.visible = t > W('isuka', 5) - 0.2; const ts = t - W('isuka', 5) + 0.2;
    if (sandFx.visible) for (let i = 0; i < ringN; i++) { const ph = ((ts * 1.4 + rnd(i)) % 1); rPos.set([x + 0.42 + (rnd(i + 1) - 0.5) * 0.06, y0 + 1.18 - ph * 1.15, z + 0.1 + (rnd(i + 2) - 0.5) * 0.06], i * 3); } rGeo.attributes.position.needsUpdate = true;
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x + 30, y0 + 26, z + 26), V3(x + 2.6, y0 + 1.4, z + 4.4), V3(x, y0, z - 10), V3(x, y0 + 1.1, z), k, lookV({ aperture: lerp(0, 0.002, k), t, focusAt: V3(x, y0 + 1.1, z), fov: 42 }));
    blit();
  });
  // ── Isuka meeda anicut ela kadataru? ──
  add('S14', Wn('Isuka', 5, 1) - 0.08, 'a masonry block set on the sand sinks; Cotton shocked; ?', (lt, d, t, blit) => {
    showV({ t, tod: 'noon', green: 0.35, canopy: 0.7, wUp: -2.75, wCol: '#5E7A6A', sunAt: V3(-10, 0, -8), box: 12 });
    beat(W('anicut', 5), W('ela', 5), W('kadataru', 5), W('kadataru', 5) + 0.8);
    const x = -10.8, z = -8.4, y0 = H(x, z), ta = W('anicut', 5), tb = W('ela', 5) + 0.1;
    block.visible = t > ta; const drop0 = popIn(t, ta, 0.5), sink = spring(clamp((t - tb) / 1.1));
    block.position.set(x, y0 + 0.5 + (1 - drop0) * 2.5 - sink * 0.75, z); block.rotation.set(sink * 0.12, 0.4, -sink * 0.18);
    P(cotton, x - 1.6, z - 0.8).set({ mood: t < tb ? 'worried' : 'shock', blink: blink(t), armL: t < tb ? [10, 10] : [60, 90], armR: t < tb ? [20, 40] : [60, 90], look: [0.6, 0.6], lean: t > tb ? -4 : 0 });
    sandFx.visible = t > tb; if (sandFx.visible) { const ts = t - tb; for (let i = 0; i < ringN; i++) { const a = rnd(i) * 6.283, r = 0.75 + ts * 1.2 * rnd(i + 1), yy = Math.max(0, Math.sin(clamp(ts * 2) * Math.PI) * 0.4 * rnd(i + 2)); rPos.set([x + Math.cos(a) * r, y0 + 0.02 + yy, z + Math.sin(a) * r], i * 3); } rGeo.attributes.position.needsUpdate = true; }
    pop(Lq, easeOutBack(popIn(t, W('kadataru', 5), 0.6))).position.set(x - 0.4, y0 + 2.3, z - 0.4);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x + 4.4, y0 + 1.2, z + 4.6), V3(x + 3.6, y0 + 1.5, z + 3.8), V3(x - 0.6, y0 + 0.8, z), V3(x - 0.7, y0 + 1.0, z - 0.3), k, lookV({ aperture: 0.0026, t, focusAt: V3(x - 0.5, y0 + 0.8, z - 0.2), fov: 40, shake: 0.02 * popInOut(t, tb, tb + 0.6, 0.2) }));
    blit();
  });

  // ── [6] Answer Tamil Nadu lo dorikindi. ──
  add('S15', W('Answer', 6) - 0.08, 'Tamil Nadu at golden hour: gopuram, the Kaveri reach, TAMIL NADU', (lt, d, t, blit) => {
    showV({ t, tod: 'golden', green: 1, canopy: 1, grow: 1, wUp: -1.05, wCol: '#4E7268', kal: true, sunAt: V3(N.KAL_X, 0, 0), box: 120, birds: true, cloudCol: '#FFE2C8' });
    beat(W('Tamil', 6), W('dorikindi', 6), W('dorikindi', 6) + 0.8);
    pop(LTN, easeOutBack(popIn(t, W('Tamil', 6), 0.6))).position.set(N.KAL_X - 30, 24, 60);
    birds.userData.update(t, V3(N.KAL_X - 10, 30, 70), cam);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(N.KAL_X + 80, 46, -60), V3(N.KAL_X + 46, 20, -40), V3(N.KAL_X - 20, 10, 80), V3(N.KAL_X - 40, 14, 100), k, lookV({ aperture: 0, t, fov: 46, warm: 0.04 }));
    blit();
  });
  // ── Karikala Chola kattina 2,000 years old Kallanai. ──
  add('S16', W('Karikala', 6) - 0.08, 'Karikala Chola before the boulder weir; KALLANAI ~2,000 YEARS', (lt, d, t, blit) => {
    const zz = N.zc(N.KAL_X) - N.RW - 2, x = N.KAL_X - 4, z = zz - 6;
    showV({ t, tod: 'golden', green: 1, canopy: 1, grow: 1, wUp: -1.05, wCol: '#4E7268', kal: true, sunAt: V3(x, 0, z + 20), box: 40, cloudCol: '#FFE2C8', tint: 'sunset' });
    beat(W('Chola', 6), W('kattina', 6), W('2000', 6), W('Kallanai', 6), W('Kallanai', 6) + 0.7);
    P(karikala, x, z).set({ mood: t < W('kattina', 6) ? 'neutral' : 'proud', blink: blink(t), armL: [10, 10], armR: t > W('kattina', 6) ? [96, 20] : [14, 20], look: [0.5, 0] });
    pop(Lkal, easeOutBack(popIn(t, W('2000', 6), 0.6))).position.set(x + 4, H(x, z) + 3.2, z + 5);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x - 1.5, H(x, z) + 1.3, z - 7.5), V3(x - 1.0, H(x, z) + 1.6, z - 5.2), V3(x + 1.2, H(x, z) + 1.0, z + 8), V3(x + 0.8, H(x, z) + 1.4, z + 6), k, lookV({ aperture: 0.0012, t, focusAt: V3(x, H(x, z) + 1.4, z), fov: 44, warm: 0.04 }));
    blit();
  });
  // ── Isuka meeda kuda adi inka nilabadi undi. ──
  add('S17', W('Isuka', 6) - 0.08, 'low along the Kallanai: water tumbling over the boulders; Cotton studies it; STILL STANDING', (lt, d, t, blit) => {
    const z0 = N.zc(N.KAL_X) - N.RW + 6, x0 = N.KAL_X - 8;
    showV({ t, tod: 'golden', green: 1, canopy: 1, grow: 1, wUp: -1.05, wCol: '#4E7268', kal: true, sunAt: V3(N.KAL_X, 0, z0 + 10), box: 34, cloudCol: '#FFE2C8', tint: 'sunset' });
    beat(W('kuda', 6), W('nilabadi', 6), W('undi', 6), W('undi', 6) + 0.7);
    P(cotton, N.KAL_X - 8.6, z0 - 8.4).set({ mood: t < W('nilabadi', 6) ? 'neutral' : 'happy', blink: blink(t), armL: [30, 60], armR: [40, 70], holdR: HOLD.book, look: [0.6, 0.2] });
    pop(Lstand, easeOutBack(popIn(t, W('nilabadi', 6), 0.6))).position.set(N.KAL_X + 2, 2.6, z0 + 8);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(N.KAL_X - 12, 0.6, z0 - 14), V3(N.KAL_X - 10, 1.3, z0 - 11.5), V3(N.KAL_X + 2, -0.3, z0 + 14), V3(N.KAL_X + 3, 0.2, z0 + 20), k, lookV({ aperture: 0.001, t, fov: 46, focusAt: V3(N.KAL_X, 0, z0 + 6), warm: 0.04 }));
    blit();
  });

  // ── [7] Ade technique tho, ──
  add('S18', W('Ade', 7) - 0.08, 'dawn at Dowleswaram: Cotton holds up the sand-foundation plan', (lt, d, t, blit) => {
    showV({ t, tod: 'dawn', green: 0.35, canopy: 0.7, wUp: -2.4, wCol: '#6E6E54', sunAt: V3(4, 0, -56), box: 14 });
    beat(W('technique', 7), W('tho', 7));
    const x = 4, z = -56.5; P(cotton, x, z).set({ mood: 'proud', blink: blink(t), armL: [70, 50], armR: [70, 50], look: [0.3, -0.2], talk: 0 });
    pop(Lplan, easeOutBack(popIn(t, W('technique', 7), 0.6)), 0.72).position.set(x + 0.75, H(x, z) + 1.45, z + 0.35);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x + 2.0, H(x, z) + 1.5, z + 5.2), V3(x + 1.6, H(x, z) + 1.5, z + 4.0), V3(x + 0.4, H(x, z) + 1.25, z), V3(x + 0.45, H(x, z) + 1.3, z + 0.2), k, lookV({ aperture: 0.0022, t, fov: 38, focusAt: V3(x + 0.6, H(x, z) + 1.4, z + 0.4) }));
    blit();
  });
  // ── 1847 lo Dowleswaram daggara pani start chesaru. ──
  add('S19', W('1847', 7) - 0.08, 'aerial: work begins at Dowleswaram; foundations creep across, camp + kilns, 1847', (lt, d, t, blit) => {
    const b = 0.06 + 0.16 * spring(clamp((t - W('start', 7)) / 1.2));
    showV({ t, tod: 'dawn', green: 0.4, canopy: 0.7, wUp: -2.4, wCol: '#6E6E54', build: b, camp: true, sacks: true, stones: true, sunAt: V3(0, 0, -20), box: 80, birds: true, fogK: 0.3 });
    beat(W('Dowleswaram', 7), W('daggara', 7), W('start', 7), W('chesaru', 7) + 0.4);
    pop(L1847, easeOutBack(popIn(t, W('1847', 7), 0.6))).position.set(-14, 16, -40);
    pop(Ldow, easeOutBack(popIn(t, W('Dowleswaram', 7), 0.6))).position.set(30, 10, -30);
    placeStones(t, b, 0); birds.userData.update(t, V3(10, 30, 0), cam);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(-56, 44, -92), V3(-36, 20, -66), V3(10, 0, 0), V3(6, 0, -10), k, lookV({ aperture: 0, t, fov: 46 }));
    blit();
  });
  function placeStones(t, b, crowd) {
    const front = N.WEIR_Z0 + (N.WEIR_Z1 - N.WEIR_Z0) * b;
    stones.userData.place((i) => { if (i < 120) { const x = 3 + (i % 12) * 0.55 + rnd(i) * 0.3, z = -56 + Math.floor(i / 12) * 0.5, y = H(x, z) + 0.15 + (rnd(i * 3) < 0.4 ? 0.3 : 0); return { x, y, z, s: 0.2 + rnd(i * 5) * 0.16, ry: rnd(i) * 6 }; }
      if (i < 200) { const k = i - 120, x = -1.2 + (k % 8) * 1.6 + rnd(k) * 0.5, z = front + 1.2 + Math.floor(k / 8) * 0.9, y = H(x, z) + 0.15; return { x, y, z, s: 0.22 + rnd(k * 5) * 0.2, ry: rnd(k) * 6 }; } return null; });
    poles.userData.place((i) => { if (!crowd) return null; const r = Math.floor(i / 12), c = i % 12, x = -3 + (c % 6) * 3.1, z = front - 0.6 + Math.floor(c / 6) * 1.6 + r * 0.01; const y0 = Math.max(H(x, z), -2.6);
      if (r === 0) return { a: V3(x, y0, z), b: V3(x, 2.6, z) }; if (r === 1 && c < 5) return { a: V3(-3 + c * 3.1, 1.4, front - 0.6), b: V3(-3 + (c + 1) * 3.1, 1.4, front - 0.6) }; if (r === 2 && c < 5) return { a: V3(-3 + c * 3.1, 2.4, front + 1.0), b: V3(-3 + (c + 1) * 3.1, 2.4, front + 1.0) }; return null; });
  }
  // ── Velalla mandi kooleelu, raallu, sunnam. ──
  add('S20', W('Velalla', 7) - 0.08, 'thousands of coolies carry stones along the half-built weir; stones, lime', (lt, d, t, blit) => {
    const b = 0.42 + 0.03 * clamp(lt / d);
    showV({ t, tod: 'noon', green: 0.4, canopy: 0.75, wUp: -2.5, wCol: '#5E7A6A', build: b, camp: true, sacks: true, stones: true, poles: true, sunAt: V3(0, 0, -20), box: 26 });
    beat(W('mandi', 7), W('kooleelu', 7), W('raallu', 7), W('sunnam', 7), W('sunnam', 7) + 0.8);
    placeStones(t, b, 1);
    const front = N.WEIR_Z0 + (N.WEIR_Z1 - N.WEIR_Z0) * b;
    coolies.forEach((c, i) => { const z = -44 + ((i * 4.3 + lt * 1.3) % (front + 40)), onW = i % 3 !== 2; const x = onW ? -0.6 + (i % 2) * 0.9 : -5.5 - (i % 2) * 1.5, y = onW ? 0.3 : Math.max(H(x, z), -2.7);
      c.show(true).at(x, y, z).set({ walk: t * 6 + i, mood: i % 4 ? 'neutral' : 'happy', blink: blink(t, i), armL: [162, 28], armR: [162, 28], load: i % 3 === 1 ? 'sack' : 'stones' }); c.flip = false; });
    pop(stones, 1); stones.scale.setScalar(1);
    const k = softBack(lt / d), x0 = -9, z0 = -24;
    shoot(vl, vlPeople, V3(x0, 1.0, z0 - 6), V3(x0 + 2.5, 1.9, z0 - 1.5), V3(0, 1.2, -18), V3(0, 1.3, -12), k, lookV({ aperture: 0.0008, t, fov: 42, focusAt: V3(0, 0.8, -16) }));
    blit();
  });

  // ── [8] Chala mandi officers "idi dabbu waste" annaru. ──
  add('S21', W('Chala', 8) - 0.08, 'camp: two officers scoff "IDI DABBU WASTE!"; Cotton holds his ground', (lt, d, t, blit) => {
    showV({ t, tod: 'noon', tod2: 'storm', k: 0.25, green: 0.4, canopy: 0.75, wUp: -2.5, build: 0.5, camp: true, sacks: true, stones: true, sunAt: V3(20, 0, -64), box: 14 });
    beat(W('officers', 8), W('dabbu', 8), W('annaru', 8), W('annaru', 8) + 0.6);
    const x = 18, z = -61.2, angry = t >= W('dabbu', 8) - 0.2;
    P(off1, x - 1.2, z).set({ mood: angry ? 'angry' : 'neutral', blink: blink(t), talk: talk(t, angry && t < W('annaru', 8) + 0.4), armL: [10, 10], armR: angry ? [80, 60] : [16, 20], look: [0.6, 0] });
    P(off2, x - 2.3, z + 0.7).set({ mood: angry ? 'laugh' : 'neutral', blink: blink(t, 1.2), armL: [30, 110], armR: [30, 110], look: [0.7, 0] });
    P(cotton, x + 1.2, z + 0.4).set({ mood: t < W('annaru', 8) ? 'worried' : 'proud', blink: blink(t, 2), armL: [10, 10], armR: [30, 70], holdR: HOLD.plan, look: [-0.7, 0] }); cotton.flip = false;
    pop(Lbubble, easeOutBack(popIn(t, W('dabbu', 8) - 0.2, 0.5))).position.set(x - 1.5, H(x, z) + 2.6, z - 0.3);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x - 0.5, H(x, z) + 1.7, z - 11.5), V3(x - 0.6, H(x, z) + 1.8, z - 9.6), V3(x - 0.6, H(x, z) + 1.5, z + 0.3), V3(x - 0.6, H(x, z) + 1.6, z + 0.3), k, lookV({ aperture: 0.0016, t, fov: 42, focusAt: V3(x - 0.5, H(x, z) + 1.5, z) }));
    blit();
  });
  // ── Kani Cotton aagaledu. ──
  add('S22', W('Kani', 8) - 0.08, 'Cotton close-up, determined; the weir grows behind him', (lt, d, t, blit) => {
    showV({ t, tod: 'noon', green: 0.4, canopy: 0.75, wUp: -2.5, build: 0.55 + 0.2 * spring(clamp(lt / 1.2)), camp: true, poles: true, stones: true, sunAt: V3(6, 0, -56), box: 30 });
    beat(W('Cotton', 8), W('aagaledu', 8), W('aagaledu', 8) + 0.6);
    placeStones(t, 0.6, 1);
    const x = 6.5, z = -56; P(cotton, x, z).set({ mood: t < W('aagaledu', 8) ? 'neutral' : 'proud', blink: blink(t), armL: [10, 10], armR: [12, 14], look: [-0.4, -0.2], tilt: 4 });
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x - 1.4, H(x, z) + 1.6, z - 2.6), V3(x - 0.9, H(x, z) + 1.65, z - 1.8), V3(x + 0.1, H(x, z) + 1.55, z), V3(x + 0.1, H(x, z) + 1.62, z), k, lookV({ aperture: 0.004, t, fov: 34, focusAt: V3(x, H(x, z) + 1.6, z) }));
    blit();
  });

  // ── [9] 1852 ki anicut ready. ──
  add('S23', W('1852', 9) - 0.08, 'aerial: the finished anicut, water pours over the crest, 1852 ANICUT READY', (lt, d, t, blit) => {
    const fl = popIn(t, W('anicut', 9), 1.0);
    showV({ t, tod: 'noon', green: 0.4, canopy: 0.8, wUp: lerp(-1.4, 0.28, fl), wDn: -1.9, wCol: '#5A7262', build: 1, flow: fl, sluice: true, sunAt: V3(5, 0, 0), box: 70, birds: true });
    beat(W('anicut', 9), W('ready', 9), W('ready', 9) + 0.7);
    pop(L1852, easeOutBack(popIn(t, W('1852', 9), 0.6))).position.set(-10, 14, 20);
    birds.userData.update(t, V3(30, 22, 10), cam);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(70, 42, 70), V3(46, 16, 46), V3(0, 0, 4), V3(4, -1, 0), k, lookV({ aperture: 0, t, fov: 46 }));
    blit();
  });
  // ── Godavari neeru canals lo, polalloki parugettindi. ──
  add('S24', W('Godavari', 9) - 0.08, 'head-sluice gates lift, water races up the canal and spills into the plots', (lt, d, t, blit) => {
    const lift = spring(clamp((t - W('Godavari', 9)) / 0.9)), fr = eio(clamp((t - W('neeru', 9)) / 2.3)), front = -36 - fr * 360, fl = 34 * eio(clamp((t - W('polalloki', 9)) / 1.6));
    showV({ t, tod: 'noon', green: 0.45, canopy: 0.85, wUp: 0.28, wDn: -1.9, wCol: '#5A7262', build: 1, flow: 1, sluice: true, lift, canal: [-0.9, front], flood: fl, sunAt: V3(-20, 0, -120), box: 90 });
    beat(W('neeru', 9), W('canals', 9), W('polalloki', 9), W('parugettindi', 9), W('parugettindi', 9) + 0.7);
    const fx = N.canalX(Math.max(front + 12, -300)), ff = Math.max(front + 12, -300);
    const k = eio(clamp(lt / d));
    shoot(vl, vlPeople, V3(-6, 12, -34), V3(18, 34, -150), V3(-24, 0, -60), V3(fx, 0, ff - 60), k, lookV({ aperture: 0, t, fov: 46 }));
    blit();
  });

  // ── [10] Endipoyina bhoomi antha pachani vari polaluga maarindi. ──
  add('S25', W('Endipoyina', 10) - 0.08, 'time-lapse: the dry delta turns green, paddy rises', (lt, d, t, blit) => {
    const g = eio(clamp((t - W('bhoomi', 10)) / (W('maarindi', 10) - W('bhoomi', 10) + 0.3)));
    showV({ t, tod: 'noon', tod2: 'dawn', k: 1 - g, green: lerp(0.05, 1, g), canopy: lerp(0.2, 1, g), wUp: 0.28, wDn: -1.9, build: 1, flow: 1, sluice: true, lift: 1, canal: [-0.9, -620], flood: 34 + g * 140, sunAt: V3(-30, 0, -110), box: 60 });
    setGrow(lerp(0.05, 1, g)); paddy.visible = true;
    beat(W('bhoomi', 10), W('pachani', 10), W('vari', 10), W('maarindi', 10), W('maarindi', 10) + 0.6);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(40, 30, -40), V3(20, 12, -64), V3(-40, 0, -130), V3(-40, 0, -120), k, lookV({ aperture: 0, t, fov: 46 }));
    blit();
  });
  // ── Ippudu daadapu 10 lakh ekaralu ee neetitho pandutunnayi. ──
  add('S26', W('Ippudu', 10) - 0.08, 'farmers in the lush paddy; 10 LAKH ACRES', (lt, d, t, blit) => {
    showV({ t, tod: 'dawn', green: 1, canopy: 1, wUp: 0.28, wDn: -1.9, build: 1, flow: 1, sluice: true, lift: 1, canal: [-0.9, -620], flood: 180, sunAt: V3(-50, 0, -112), box: 16, birds: true });
    setGrow(1); paddy.visible = true;
    beat(W('daadapu', 10), W('10', 10), W('ekaralu', 10), W('neetitho', 10), W('pandutunnayi', 10) + 0.5);
    const x = -50, z = -113; P(farmer, x, z, -0.25).set({ mood: t < W('10', 10) ? 'happy' : 'laugh', blink: blink(t), armL: [16, 20], armR: t > W('ekaralu', 10) ? [150, 20] : [30, 40], look: [0.3, -0.2] });
    P(amma, x - 2.0, z - 1.6, -0.25).set({ mood: 'happy', blink: blink(t, 1.3), armL: [20, 30], armR: [20, 30], holdR: HOLD.basket }); P(youth, x + 2.2, z - 2.4, -0.25).set({ mood: t > W('neetitho', 10) ? 'laugh' : 'happy', blink: blink(t, 2), armL: [150, 10], armR: [12, 10] });
    pop(L10, easeOutBack(popIn(t, W('10', 10), 0.6))).position.set(x + 0.2, H(x, z) + 2.5, z - 4.0);
    birds.userData.update(t, V3(x, 16, z - 30), cam);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x + 1.2, H(x, z) + 0.75, z + 6.5), V3(x + 0.6, H(x, z) + 1.7, z + 4.4), V3(x, H(x, z) + 0.8, z - 2), V3(x, H(x, z) + 1.5, z - 2), k, lookV({ aperture: 0.0016, t, fov: 42, focusAt: V3(x, H(x, z) + 1.2, z) }));
    blit();
  });

  // ── [11] Anduke Godavari delta ni "Rice Bowl of Andhra Pradesh" antaru. ──
  add('S27', W('Anduke', 11) - 0.08, 'golden aerial of the green delta; a giant brass rice bowl rises from the fields', (lt, d, t, blit) => {
    showV({ t, tod: 'golden', green: 1, canopy: 1, wUp: 0.28, wDn: -1.9, build: 1, flow: 1, sluice: true, lift: 1, canal: [-0.9, -620], flood: 180, sunAt: V3(-60, 0, -230), box: 140, birds: true, cloudCol: '#FFE2C8' });
    setGrow(1); paddy.visible = true;
    beat(W('Godavari', 11), W('delta', 11), W('Rice', 11), W('Andhra', 11), W('antaru', 11), W('antaru', 11) + 0.8);
    const rise = spring(clamp((t - W('Rice', 11) + 0.1) / 1.1)); bowl.visible = rise > 0.01; bowl.scale.setScalar(1.9); bowl.position.set(-70, 0.4 - 36 * (1 - rise), -240); bowl.rotation.y = t * 0.05;
    pop(Lbowl, easeOutBack(popIn(t, W('Andhra', 11) - 0.3, 0.7))).position.set(-70, 50, -250);
    birds.userData.update(t, V3(-40, 30, -160), cam);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(30, 64, -90), V3(0, 46, -140), V3(-70, 10, -240), V3(-70, 24, -240), k, lookV({ aperture: 0, t, fov: 48, warm: 0.04 }));
    blit();
  });

  // ── [12] Dowleswaram Cotton Museum lo, aayana vaadina tools, anicut model … ──
  add('S28', W('Dowleswaram', 12) - 0.08, 'museum: dolly down the hall to his portrait under the banner', (lt, d, t, blit) => {
    beat(W('Cotton', 12), W('Museum', 12), W('aayana', 12), W('vaadina', 12));
    P2(visitor, -1.6, -9.5).set({ mood: 'happy', blink: blink(t), armL: [10, 10], armR: [70, 40], look: [0.3, -0.3] }); P2(visKid, -0.9, -9.2).set({ mood: 'happy', blink: blink(t, 1), armL: [130, 20], armR: [10, 10] });
    MU.banner.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * easeOutBack(popIn(t, W('Museum', 12), 0.6))));
    const k = eio(clamp(lt / d)) * 0.6 + 0.4 * softBack(lt / d);
    shoot(mu, [visitor, visKid], V3(2.2, 1.9, 4), V3(0.6, 1.8, -4.2), V3(0, 2.0, -16), V3(0, 2.4, -16), k, lookM({ aperture: 0.0008, t, focusAt: V3(0, 2.2, -16) }));
    blit();
  });
  const P2 = (p, x, z) => p.show(true).at(x, 0, z);
  add('S29', W('tools', 12) - 0.08, 'museum close: his theodolite + compass, then swing to the anicut model', (lt, d, t, blit) => {
    beat(W('anicut', 12), W('model', 12), W('chudochu', 12), W('chudochu', 12) + 0.7);
    visitor.show(false); visKid.show(false); MU.banner.scale.setScalar(1);
    MU.th.userData.head.rotation.y = Math.sin(t * 0.6) * 0.3;
    const k = eio(clamp((t - W('anicut', 12)) / 1.4)), tw = V3(-6.2, 1.15, -8), md = V3(0, 1.1, -5);
    shoot(mu, [], V3(-4.6, 1.8, -6.2), V3(1.8, 2.5, -1.9), tw, md, k, lookM({ aperture: 0.003, t, fov: 38, focusAt: mix(tw, md, k) }));
    blit();
  });

  // ── [13] Raithulu aayanni ippatiki "Cotton Dora" ani pilustharu. ──
  add('S30', W('Raithulu', 13) - 0.08, 'village statue of Cotton with garlands; farmers fold hands; COTTON DORA', (lt, d, t, blit) => {
    showV({ t, tod: 'sunset', green: 1, canopy: 1, wUp: 0.28, wDn: -1.9, build: 1, flow: 1, sluice: true, lift: 1, canal: [-0.9, -620], flood: 180, statue: true, sunAt: V3(-40, 0, -63), box: 18, birds: true, cloudCol: '#FFD8C0' });
    setGrow(1); paddy.visible = true;
    beat(W('aayanni', 13), W('ippatiki', 13), W('Cotton', 13), W('pilustharu', 13), W('pilustharu', 13) + 0.7);
    const x = -40, z = -63, y0 = H(x, z), pr = t >= W('Cotton', 13);
    P(farmer, x + 1.8, z + 3.2).set({ mood: pr ? 'happy' : 'neutral', blink: blink(t), armL: pr ? [-10, -137] : [10, 10], armR: pr ? [-10, -137] : [10, 10], look: [-0.5, -0.4] });
    P(elder, x - 1.6, z + 3.4).set({ mood: 'proud', blink: blink(t, 1.1), armL: [-10, -137], armR: [-10, -137], look: [0.5, -0.4] });
    P(amma, x + 0.2, z + 3.9).set({ mood: pr ? 'happy' : 'neutral', blink: blink(t, 2.2), armL: [-10, -137], armR: [-10, -137], look: [0, -0.4] });
    P(kid, x + 1.0, z + 4.4).set({ mood: 'laugh', blink: blink(t, 0.7), armL: [150, 10], armR: [10, 10] });
    pop(Ldora, easeOutBack(popIn(t, W('Cotton', 13), 0.6))).position.set(x, y0 + 4.6, z + 0.4);
    birds.userData.update(t, V3(x, 18, z - 20), cam);
    const k = softBack(lt / d);
    shoot(vl, vlPeople, V3(x + 5, y0 + 1.0, z + 9.5), V3(x + 2.2, y0 + 1.4, z + 7.6), V3(x, y0 + 2.6, z), V3(x, y0 + 2.9, z), k, lookV({ aperture: 0.001, t, fov: 44, focusAt: V3(x, y0 + 2.4, z) }));
    blit();
  });

  // ── [14] Next time meeru annam tinetappudu gurthupettukondi… ──
  add('S31', W('Next', 14) - 0.08, 'home: banana-leaf meal, the rice heap springs up, ghee drop, steam', (lt, d, t, blit) => {
    showHM({ t, meal: true }); beat(W('annam', 14), W('tinetappudu', 14), W('gurthupettukondi', 14), W('gurthupettukondi', 14) + 0.7);
    HM.rice.userData.set(spring(clamp((t - W('annam', 14) + 0.15) / 0.8)));
    const gt = W('gurthupettukondi', 14); HM.ghee.visible = t > gt - 0.4; HM.ghee.position.y = 0.12 + Math.max(0, 0.32 - spring(clamp((t - gt + 0.4) / 0.6)) * 0.32);
    hKid.show(true).at(-0.5, 0, -0.4).set({ mood: 'happy', blink: blink(t), armL: [20, 30], armR: [20, 30] }); granny.show(true).at(0.9, 0, -0.9).set({ mood: 'happy', blink: blink(t, 1.4), armL: [8, 10], armR: [10, 10] });
    const k = softBack(lt / d), m = HM.meal.position;
    shoot(hm, hmPeople, V3(m.x + 0.6, 0.55, m.z + 0.9), V3(m.x + 0.35, 0.42, m.z + 0.55), V3(m.x, 0.05, m.z), V3(m.x + 0.05, 0.08, m.z), k, lookH({ aperture: 0.006, maxblur: 0.01, t, fov: 38, focusAt: V3(m.x + 0.05, 0.06, m.z) }));
    blit();
  });
  // ── aa annam lo konchem Cotton kastam kuda undi. ──
  add('S32', W('aa', 14) - 0.08, 'rack focus from the rice to the Cotton photo; title COTTON DORA', (lt, d, t, blit) => {
    showHM({ t, meal: true, lamp: 1.15 }); beat(Wn('annam', 14, 1), W('Cotton', 14), W('kastam', 14), W('undi', 14) + 0.4);
    HM.rice.userData.set(1); HM.ghee.visible = false;
    const r = eio(clamp((t - Wn('annam', 14, 1)) / 1.0)), m = HM.meal.position;
    pop(hmTitle, easeOutBack(popIn(t, W('Cotton', 14), 0.7))).position.copy(CAB(0.6, 2.32, 0.1));
    const k = softBack(lt / d);
    shoot(hm, hmPeople, V3(m.x + 0.4, 0.5, m.z + 0.8), V3(m.x + 0.1, 0.95, m.z + 1.4), V3(m.x, 0.1, m.z), CAB(0.6, 1.5, -0.2), r, lookH({ aperture: 0.004, maxblur: 0.01, t, fov: 38 + k * 2, focusAt: mix(V3(m.x, 0.06, m.z), CAB(0.6, 1.36, -0.2), r) }));
    blit();
  });

  function seg01(t, a, b) { return clamp((t - a) / (b - a)); }
  S.forEach((s) => BEATS.add(+s.at.toFixed(2)));
  window.OP._beats = () => [...BEATS].sort((a, b) => a - b);
  window.OP.ray = (t) => { window.OP.draw(t); const { scene, cam: c } = window.__last; const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(0, 0), c); const h = rc.intersectObjects(scene.children, true)[0]; return h ? { d: h.distance, p: h.point.toArray().map((v) => +v.toFixed(2)), o: h.object.type } : null; };
  return { shots: S, cues: CUES };
}
