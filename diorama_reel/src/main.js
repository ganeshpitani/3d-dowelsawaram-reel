// 10 s diorama test clip (300 f @ 30 fps). Master clock = audio word timestamps (words.json).
// Deterministic: window.renderFrame(f) sets absolute time f/30 for every system and returns the frame as JPEG/PNG.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clamp, lerp, smooth, spring, softBack, popIn, settle, inOut2, vnoise, rng } from './lib.js';
import { buildWorld, updateWorld } from './world.js';
import { preloadCharacters, Actor, WALK_SPEED } from './chars.js';
import { drawCaptions, captionState, WORDS, FPS } from './captions.js';

const Q = new URLSearchParams(location.search);
const W = +Q.get('w') || 1080, H = +Q.get('h') || 1920, NOCAP = Q.has('nocap');
THREE.ColorManagement.enabled = true;
const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const out = document.createElement('canvas'); out.width = W; out.height = H; document.getElementById('root').appendChild(out);
const g2 = out.getContext('2d');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 1500); camera.filmGauge = 35;
let world, woman, farmer, composer, gtao, bokeh, bloom;
const qa = [];

// ---------- beats from audio word onsets ----------
const ws = (txt, from = 0) => WORDS.find(w => w.start >= from && w.text.replace(/[^\w]/g, '').toLowerCase() === txt.toLowerCase()).start;
const B = { jill: ws('jillallo'), chala: ws('chala'), intlo: ws('intlo'), british: ws('British'), engineer: ws('engineer'), photo: ws('photo'),
  pooja: ws('pooja'), untundi: ws('untundi'), devudi: ws('Devudi'), pakkane: ws('pakkane'), enduku: ws('Enduku'), britisher: ws('Britisher'),
  intha: ws('intha'), gauravam: ws('gauravam'), enti: ws('enti') };
const CUT1 = 2.5, CUT = 6.0; // beat 2 starts at 2.5 s (continuous move), hard cut at 6.0 s (frame 180)

// ---------- characters (existing C++ meshes, rigs and shaders, untouched) ----------
const WOMAN_POS = new THREE.Vector3(-0.66, 0, -1.2), WOMAN_RY = Math.PI / 2 + 0.35;
const F0 = new THREE.Vector3(1.9, 0, 0.62), F1 = new THREE.Vector3(1.02, 0, 0.06);
const WALK_T0 = 6.0, WALK_T1 = WALK_T0 + F0.distanceTo(F1) / WALK_SPEED;

function setupActors() {
  woman = new Actor('woman', 'woman', { seed: 1.3 });
  woman.play('idle', -3).play('lamp', 1.25, { fade: 0.5 });
  woman.root.position.copy(WOMAN_POS); woman.root.rotation.y = WOMAN_RY; scene.add(woman.root);
  farmer = new Actor('farmer', 'farmer', { seed: 2.6 });
  farmer.play('walk', WALK_T0 - 0.01, { fade: 0.01 }).play('think', WALK_T1 - 0.25, { fade: 0.5 }).play('present', B.enti - 0.95, { fade: 0.4 });
  scene.add(farmer.root);
}

// ---------- camera: target + yaw/pitch/dist (deg) ----------
const tgt = new THREE.Vector3();
function setCam(target, yaw, pitch, dist, focal) {
  const y = THREE.MathUtils.degToRad(yaw), p = THREE.MathUtils.degToRad(pitch);
  camera.position.set(target.x + dist * Math.cos(p) * Math.sin(y), target.y + dist * Math.sin(p), target.z + dist * Math.cos(p) * Math.cos(y));
  camera.setFocalLength(focal); camera.lookAt(target); camera.updateMatrixWorld();
}
function cameraFor(t) {
  const shake = (a) => new THREE.Vector3(a * vnoise(t * 2.1, 1), a * vnoise(t * 1.7, 2), 0); // handheld breath, tiny
  if (t < CUT) {
    // beat 1: fast eased dolly-in on woman + shrine (softBack, gentle overshoot); focal 50 -> 58 mm
    const d1 = softBack(t / 2.3);
    let dist = lerp(8.6, 6.0, d1), focal = lerp(48, 54, d1), yaw = lerp(-14, -6, d1), pitch = lerp(17, 11, d1);
    tgt.set(lerp(0.0, -0.32, d1), lerp(0.8, 0.82, d1), -1.3);
    // beat 2: smooth isometric orbital sweep (power2.inOut) with beat punches
    const o = inOut2((t - CUT1) / (CUT - CUT1));
    yaw += 34 * o; pitch += 8 * o; dist -= 0.4 * o; focal += 3 * o;
    const ph = popIn(t, B.photo, 0.9), dv = popIn(t, B.devudi, 0.8);
    tgt.x += 0.12 * ph * (1 - 0.3 * dv); tgt.y += 0.12 * ph;          // drift to the photo
    dist -= 0.4 * dv - 0.15 * popIn(t, B.pakkane + 0.25, 0.9);       // Devudi push-in, then relax
    tgt.add(shake(0.006));
    setCam(tgt, yaw, pitch, dist, focal);
  } else {
    // beat 3: snappy cut to a 45-deg isometric wide, power4-style pullback (softBack) revealing the floating diorama
    const lt = t - CUT, pb = softBack(lt / 1.25);
    let dist = lerp(7.6, 9.6, pb);
    dist -= 0.55 * popIn(t, B.britisher, 0.9);                       // push toward the photo on "Britisher"
    dist += 0.9 * popIn(t, B.enti - 0.06, 1.1);                      // final pullback lands on "enti?"
    const yaw = lerp(52, 45, settle(lt / 2.2)) + 2.5 * popIn(t, B.gauravam, 1.0);
    const pitch = lerp(36, 31, settle(lt / 2));
    tgt.set(0.18, lerp(0.95, 0.42, settle(lt / 1.6)), lerp(-0.2, 0.35, settle(lt / 2)));
    tgt.add(shake(0.008));
    setCam(tgt, yaw, pitch, dist, 50);
  }
}

// ---------- light / look schedule ----------
const WARM = new THREE.Color(0xffd2a0), COOL = new THREE.Color(0xc8d8ff), tmpC = new THREE.Color();
function lightFor(t) {
  const W_ = world;
  const snap = t < 0.034 ? 0.0 : 1; // key spotlight snaps on at frame 0 -> visible from frame 1, spring flicker settles
  const keyOn = 0.55 + 0.45 * snap * spring(t / 0.6);
  const cool = t < CUT ? 0 : settle((t - CUT) / 0.7), en = popIn(t, B.enti, 0.8);
  W_.key.intensity = (t < CUT ? 3.4 : lerp(4.4, 3.0, cool)) * keyOn;
  W_.key.color.copy(tmpC.copy(WARM).lerp(COOL, 0.85 * cool));
  W_.fill.intensity = lerp(0.35, 0.12, cool); W_.amb.intensity = lerp(0.18, 0.08, cool);
  W_.rim.intensity = lerp(2.2, 0.6, cool); W_.rim2.intensity = lerp(0.2, 4.2, cool) + 1.5 * en;
  W_.winLight.intensity = 9 * popIn(t, 0.25, 1.0) * lerp(1, 0.35, cool);
  W_.shaft.material.uniforms.uOp.value = 0.16 * popIn(t, 0.25, 1.0) * lerp(1, 0.4, cool);
  W_.shaft.material.uniforms.uColor.value.set(cool > 0.5 ? 0x9fc0ff : 0xffc47a);
  W_.spotCone.material.uniforms.uOp.value = (t < CUT ? 0.02 : 0.05) * keyOn * lerp(1, 0.6, cool);
  W_.void.material.uniforms.uCool.value = cool; W_.waterMat.uniforms.uCool.value = cool;
  W_.waterMat.uniforms.uKey.value.copy(W_.key.position).normalize();
  scene.fog.color.set(cool > 0.5 ? 0x0a1220 : 0x120d0c);
  renderer.toneMappingExposure = lerp(0.6, 1.0, settle(t / 0.8)) * (1 + 0.05 * en);
  bloom.strength = lerp(0.22, 0.34, cool) + 0.12 * popIn(t, B.devudi, 0.8) * (1 - cool);
}

// ---------- props / set-build beats ----------
function setS(o, s) { o.scale.setScalar(Math.max(1e-4, s)); }
function propsFor(t) {
  const Wd = world;
  // set rises out of the void (spring), pieces build on the opening words
  Wd.root.position.y = lerp(-1.3, 0, spring(t / 0.9, 5.2, 9)); Wd.root.rotation.y = 0.25 * (1 - spring(t / 1.3, 5, 8));
  Wd.walls.forEach((g, i) => { g.scale.y = Math.max(1e-4, popIn(t, 0.05 + i * 0.07, 0.75)); });
  Wd.roof.position.y = 2.75 + 1.2 * (1 - popIn(t, B.chala, 0.8)); setS(Wd.roof, popIn(t, B.chala - 0.1, 0.4));
  Wd.shrineParts.forEach((p, i) => { const s = popIn(t, B.jill + 0.12 * i, 0.7); p.scale.set(1, Math.max(1e-4, s), 1); });
  setS(Wd.deity, popIn(t, B.intlo, 0.75)); Wd.deity.rotation.z = 0.25 * (1 - popIn(t, B.intlo, 0.75));
  setS(Wd.photo, popIn(t, B.british, 0.75)); Wd.photo.rotation.z = -0.35 * (1 - popIn(t, B.british, 0.75)) + 0.01 * Math.sin(t * 1.4);
  setS(Wd.kalash, popIn(t, B.chala + 0.2, 0.7)); setS(Wd.plate, popIn(t, B.pakkane, 0.7));
  setS(Wd.tulasi, popIn(t, B.intlo + 0.2, 0.8)); setS(Wd.palm, popIn(t, B.jill, 0.9)); setS(Wd.kolam, popIn(t, B.engineer, 0.8));
  // halo glow on "Devudi", photo glow on "photo" / "Britisher" / "gauravam"
  const dv = popIn(t, B.devudi, 0.8); Wd.halo.material.emissiveIntensity = 1.1 * dv * (1 + 0.08 * Math.sin(t * 5)); Wd.rays.rotation.z = 0;
  const pg = 0.25 * popIn(t, B.photo, 0.6) * (1 - popIn(t, B.pooja + 0.3, 1)) + 0.35 * popIn(t, B.britisher, 0.7) + 0.25 * popIn(t, B.gauravam, 0.7);
  Wd.pic.material.emissiveIntensity = 0.12 + pg;
  // garland drops onto the photo on "untundi", sways on "gauravam"
  const gd = popIn(t, B.untundi - 0.15, 0.8); Wd.garland.position.y = 0.45 * (1 - gd); Wd.garland.visible = t >= B.untundi - 0.15;
  Wd.garland.rotation.z = 0.06 * Math.sin((t - B.gauravam) * 6) * Math.exp(-Math.max(0, t - B.gauravam) * 1.6) * (t > B.gauravam ? 1 : 0);
  // diyas: first lit by the woman's hand (lamp clip reach), the rest chain on "pooja"
  const lit = [B.british + 0.35, B.pooja, B.pooja + 0.14];
  Wd.diyas.forEach((d, i) => {
    const L = popIn(t, lit[i], 0.5), fl = 1 + 0.12 * vnoise(t * 9 + i * 3, i) + 0.06 * Math.sin(t * 23 + i);
    d.fl.visible = L > 0.01; d.fl.scale.set(L * fl, Math.max(1e-4, L * fl * 2.3), L * fl);
    d.glow.material.opacity = 0.75 * L * fl; d.pl.intensity = 1.1 * L * fl;
  });
}

function actorsFor(t) {
  // woman: idle -> lights the lamp -> namaste hold; turns to us on "Enduku?", back to the photo on "gauravam"
  const turn = popIn(t, B.enduku, 0.8) * (1 - popIn(t, B.gauravam, 0.9));
  const toPhoto = popIn(t, B.gauravam, 0.9);
  woman.update(t, { yaw: -0.75 * turn + 0.25 * toPhoto, pitch: -0.04 * turn, eyeYaw: -0.2 * turn });
  // farmer: walks in from the courtyard edge at the cut, stops, thinks, gestures on "enti?"
  farmer.root.visible = t >= WALK_T0;
  const u = clamp((t - WALK_T0) / (WALK_T1 - WALK_T0));
  const stopE = u < 1 ? u : 1; // constant gait speed while walking (feet locked to clip cadence)
  farmer.root.position.lerpVectors(F0, F1, stopE);
  const walkRy = Math.atan2(F1.x - F0.x, F1.z - F0.z), endRy = 0.15;
  farmer.root.rotation.y = lerp(walkRy, endRy, smooth((t - WALK_T1 + 0.2) / 0.8));
  const lk = popIn(t, B.britisher, 0.8);
  farmer.update(t, { yaw: -0.5 * lk, pitch: 0.06 * lk, eyeYaw: -0.15 * lk });
}

// ---------- Cotton portrait for the shrine: rendered from the C++ cotton mesh ----------
function bakePortrait() {
  const ps = new THREE.Scene(); ps.background = new THREE.Color(0x6b5a46);
  const a = new Actor('cotton', 'cotton', { seed: 4 }); a.play('idle', -5); a.update(1.0, { yaw: 0.12, pitch: 0.02 }); ps.add(a.root);
  a.root.updateMatrixWorld(true);
  const head = new THREE.Vector3(); a.bone('head').getWorldPosition(head);
  const k = new THREE.DirectionalLight(0xfff0e0, 3.2); k.position.set(1.2, 2.4, 2.2); ps.add(k);
  const f = new THREE.DirectionalLight(0xc0d0ff, 0.9); f.position.set(-2, 1.5, 1.5); ps.add(f); ps.add(new THREE.HemisphereLight(0xffffff, 0x443322, 0.7));
  const pc = new THREE.PerspectiveCamera(16, 0.72, 0.1, 20); pc.position.set(head.x + 0.25, head.y - 0.05, head.z + 2.3); pc.lookAt(head.x, head.y - 0.12, head.z); pc.updateMatrixWorld();
  const pw = 720, ph = 1000;
  renderer.setSize(pw, ph, false); renderer.render(ps, pc);
  const c = document.createElement('canvas'); c.width = 360; c.height = 500; const g = c.getContext('2d');
  g.filter = 'sepia(0.85) contrast(1.08) brightness(1.02)'; g.drawImage(canvas, 0, 0, 360, 500); g.filter = 'none';
  const v = g.createRadialGradient(180, 230, 80, 180, 250, 300); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,22,8,.6)'); g.fillStyle = v; g.fillRect(0, 0, 360, 500);
  const R = rng(3); for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,240,210' : '40,25,10'},${0.05 * R()})`; g.fillRect(R() * 360, R() * 500, 1.5, 1.5); }
  renderer.setSize(W, H, false);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

// 2D finish: vignette + fine deterministic grain (after tone mapping)
let grain;
function finish(f) {
  if (!grain) { grain = document.createElement('canvas'); grain.width = grain.height = 512; const g = grain.getContext('2d'), im = g.createImageData(512, 512), R = rng(99);
    for (let i = 0; i < 512 * 512; i++) { const v = R() * 255; im.data.set([v, v, v, 16], i * 4); } g.putImageData(im, 0, 0); }
  const R = rng(f + 1); g2.globalCompositeOperation = 'overlay'; g2.drawImage(grain, -R() * 300, -R() * 300, 1600, 2400); g2.globalCompositeOperation = 'source-over';
  const v = g2.createRadialGradient(W / 2, H * 0.45, H * 0.28, W / 2, H * 0.48, H * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
  g2.fillStyle = v; g2.fillRect(0, 0, W, H);
}

async function init() {
  await preloadCharacters(['woman', 'farmer', 'cotton']);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22;
  world = buildWorld(renderer, scene);
  setupActors();
  world.pic.material.map = bakePortrait(); world.pic.material.emissiveMap = world.pic.material.map; world.pic.material.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt); composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  gtao = new GTAOPass(scene, camera, W, H); gtao.blendIntensity = 0.9; gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 16 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  { const orig = gtao.render.bind(gtao), hide = [];
    scene.traverse(o => { if (o.isSprite || o.isPoints || (o.material && (o.material.transparent || o.material.isShaderMaterial))) hide.push(o); });
    gtao.render = (...a) => { const v = hide.map(o => o.visible); hide.forEach(o => o.visible = false); orig(...a); hide.forEach((o, i) => o.visible = v[i]); }; }
  composer.addPass(gtao);
  bokeh = new BokehPass(scene, camera, { focus: 4, aperture: 0.0012, maxblur: 0.006 }); composer.addPass(bokeh);
  bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.25, 0.5, 0.85); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  window.filmReady = true;
}

const SAFE = { x0: 180, x1: 900, y0: 260, y1: 1450 };
const proj = (v) => { const p = v.clone().project(camera); if (v.clone().applyMatrix4(camera.matrixWorldInverse).z > 0) return [NaN, NaN, false]; return [+((p.x + 1) / 2 * W).toFixed(1), +((1 - p.y) / 2 * H).toFixed(1), p.z < 1]; };
window.renderFrame = (f, png) => {
  const t = f / FPS;
  propsFor(t); actorsFor(t); cameraFor(t); lightFor(t); updateWorld(world, t);
  // focus on the woman's head (close shots) / diorama centre (wide)
  const hp = new THREE.Vector3(); woman.bone('head').getWorldPosition(hp);
  bokeh.uniforms.focus.value = t < CUT ? camera.position.distanceTo(hp) : camera.position.distanceTo(tgt);
  bokeh.uniforms.aperture.value = t < CUT ? 0.0010 : 0.0016; // wide shot -> tilt-shift miniature falloff
  composer.render();
  if (renderer.getContext().isContextLost()) throw new Error('WebGL context lost');
  g2.clearRect(0, 0, W, H); g2.drawImage(canvas, 0, 0, W, H); finish(f);
  const capBox = NOCAP ? null : drawCaptions(g2, W, H, f);
  const pts = {};
  for (const [n, a] of [['woman', woman], ['farmer', farmer]]) {
    if (!a.root.visible) continue; const h = new THREE.Vector3(), ft = new THREE.Vector3(), hd = new THREE.Vector3();
    a.bone('head').getWorldPosition(hd); h.copy(hd).add(new THREE.Vector3(0, 0.14, 0)); a.bone('toeL').getWorldPosition(ft);
    pts[n] = { top: proj(h), feet: proj(ft), head: proj(hd) };
  }
  qa[f] = { f, t: +t.toFixed(4), cap: captionState(f), capBox, pts, cam: camera.position.toArray().map(v => +v.toFixed(3)) };
  return out.toDataURL(png ? 'image/png' : 'image/jpeg', 0.95).split(',')[1];
};
window.filmInfo = () => ({ W, H, beats: B, walk: [WALK_T0, WALK_T1] });
window.qaDump = () => qa;
init().catch(e => { console.error('init failed', e.stack || e); });
