// 10 s test clip (300 f @ 30 fps), master clock = audio word timestamps. Deterministic: renderFrame(f) sets
// absolute time f/30 for every system (mixer, face, rig, foliage, post) and returns a JPEG/PNG of the frame.
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { clamp, lerp, smooth, spring, softBack, popIn, settle, vnoise } from './lib.js';
import { buildWorld, updateWorld } from './world.js';
import { loadCharacter, bakePortrait } from './char.js';
import { CameraRig } from './rig.js';
import { drawCaptions, captionState, WORDS, FPS } from './captions.js';
import ENV from './envelope.json';

const Q = new URLSearchParams(location.search);
const W = +Q.get('w') || 1080, H = +Q.get('h') || 1920;
const NOCAP = Q.has('nocap');

// ---------- layer 1: colour management (once) ----------
THREE.ColorManagement.enabled = true;
const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); // pixel-ratio cap 1.5
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
// ---------- layer 2: tone mapping applied once, in OutputPass ----------
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.info.autoReset = false;

const out = document.createElement('canvas'); out.width = W; out.height = H; document.getElementById('root').appendChild(out);
const g2 = out.getContext('2d');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 2500);
const rig = new CameraRig(camera);

let world, C, composer, bokeh, bloom, renderPass;
const qa = [];

// ---------- timeline (frames; word onsets from audio) ----------
const wf = (txt, from = 0) => WORDS.find(w => w.f >= from && w.text.replace(/[^\w]/g, '').toLowerCase() === txt.toLowerCase()).f;
const B = {
  british: wf('British'), photo: wf('photo'), pooja: wf('pooja'), devudi: wf('Devudi'), enduku: wf('Enduku'),
  britisher: wf('Britisher'), gauravam: wf('gauravam'), enti: wf('enti'), jill: wf('jillallo'), intlo: wf('intlo'),
};
const CUT = 180;

function cameraFor(t, f, subj) {
  if (f < CUT) {
    // beat 1: fov 40, boom 2.47 -> 2.15 dolly-in (softBack, no linear); beat 2: boomYaw orbital arc
    const d = lerp(2.47, 2.15, softBack(t / 2.5));
    const arc = f < 75 ? 0 : softBack((t - 2.5) / 3.4);
    rig.fov = 40; rig.boomLength = d + 0.12 * arc;
    rig.boomYaw = lerp(14, -16, arc); rig.boomPitch = lerp(3.5, 6, arc);
    rig.target.set(subj.x, 0.98, subj.z); rig.lookAtOffset.y = 0;
    rig.lockThirds(new THREE.Vector3(subj.x, 1.1, subj.z), 0.35);
  } else {
    // beat 3: hard cut to medium close-up fov 30 / boom 3.36 on the 0.65 third; settles, then a climax punch at "enti?"
    const lt = t - CUT / FPS;
    const pre = lerp(3.78, 3.46, softBack(lt / 1.7));
    const punch = popIn(t, B.enti / FPS - 0.05, 0.9);
    rig.fov = 30; rig.boomLength = lerp(pre, 3.36, punch);
    rig.boomYaw = lerp(-30, -26, settle(lt / 3)); rig.boomPitch = 3.0;
    rig.target.set(subj.x, 1.22, subj.z); rig.lookAtOffset.y = 0.02;
    rig.lockThirds(new THREE.Vector3(subj.x, 1.3, subj.z), 0.65);
  }
}

// mocap layer schedule -> [{name,time,weight}]
function motionFor(t) {
  const xf = (t0, d) => smooth((t - t0) / d);
  const L = [];
  const wIdle = 1 - xf(B.british / FPS - 0.35, 0.6);
  const wTalk = xf(B.british / FPS - 0.35, 0.6) * (1 - xf(B.devudi / FPS - 0.3, 0.55));
  const wPres = xf(B.devudi / FPS - 0.3, 0.55);
  if (t < CUT / FPS) {
    L.push({ name: 'idle_neutral_01', time: 2.0 + t, weight: wIdle });
    L.push({ name: 'gestic_talk_neutral_01', time: 6.0 + t, weight: wTalk });
    L.push({ name: 'gestic_presentation_left_01', time: 3.2 + (t - B.devudi / FPS), weight: wPres });
  } else {
    const lt = t - CUT / FPS, ts = B.enti / FPS - 0.55; // shrug lands on "enti?"
    const wS = xf(ts, 0.35);
    L.push({ name: 'gestic_thoughtful_01', time: 1.2 + lt, weight: 1 - wS });
    // shrug: play to its peak, then slow to keep the held climax alive (not frozen)
    const st = t - ts, peak = SHRUG_PEAK;
    L.push({ name: 'gestic_shrug_01', time: st < peak ? st : peak + (st - peak) * 0.12, weight: wS });
  }
  return L.filter(l => l.weight > 1e-4);
}
let SHRUG_PEAK = 0.8;

const VIS = { a: 'vis_aa', e: 'vis_E', i: 'vis_I', o: 'vis_O', u: 'vis_U', p: 'vis_PP', b: 'vis_PP', m: 'vis_PP', f: 'vis_FF', v: 'vis_FF', s: 'vis_SS', t: 'vis_DD', d: 'vis_DD', k: 'vis_kk', g: 'vis_kk', r: 'vis_RR', n: 'vis_nn', l: 'vis_nn', c: 'vis_CH', j: 'vis_CH' };
function faceFor(f, t) {
  const v = {};
  const m = ENV.mouth[f] || 0;
  const w = WORDS.find(w => t >= w.start && t < w.end);
  if (w) {
    const txt = w.text.toLowerCase().replace(/[^a-z]/g, '') || 'a';
    const ch = txt[Math.min(txt.length - 1, Math.floor((t - w.start) / (w.end - w.start) * txt.length))];
    const key = VIS[ch] || 'vis_aa'; v[key] = 0.25 + 0.55 * m;
    v.JawOpen = 0.32 * m; if ('aeiou'.includes(ch)) v.JawOpen += 0.12 * m;
  } else v.MouthClose = 0.1;
  // blinks
  for (const b of [38, 126, 206, 283]) { const k = (f - b) / 2.2; if (k > -1 && k < 1.6) { const c = k < 0 ? 1 + k : 1 - k / 1.6; v.EyeBlinkLeft = v.EyeBlinkRight = Math.max(v.EyeBlinkLeft || 0, c); } }
  // expression beats (spring-in, no linear)
  const warm = popIn(t, B.british / FPS, 0.8) * (1 - popIn(t, CUT / FPS, 0.3));
  const smile = popIn(t, B.devudi / FPS, 0.9) * (1 - popIn(t, CUT / FPS, 0.3));
  v.MouthSmileLeft = v.MouthSmileRight = 0.12 * warm + 0.42 * smile;
  v.CheekSquintLeft = v.CheekSquintRight = 0.3 * smile;
  v.BrowOuterUpLeft = v.BrowOuterUpRight = 0.25 * warm * (1 - smile);
  if (t >= CUT / FPS) {
    const q = popIn(t, B.enduku / FPS, 0.8), br = popIn(t, B.britisher / FPS, 0.8), gr = popIn(t, B.gauravam / FPS, 0.8), en = popIn(t, B.enti / FPS - 0.05, 0.7);
    v.BrowInnerUp = 0.65 * q * (1 - 0.5 * gr) + 0.55 * en;
    v.BrowDownLeft = 0.18 * br * (1 - en);
    v.EyeSquintLeft = v.EyeSquintRight = 0.25 * br * (1 - en);
    v.MouthSmileLeft = v.MouthSmileRight = 0.28 * gr * (1 - 0.6 * en);
    v.BrowOuterUpLeft = v.BrowOuterUpRight = 0.85 * en; v.EyeWideLeft = v.EyeWideRight = 0.45 * en;
    v.MouthShrugUpper = 0.3 * en; v.MouthPressLeft = v.MouthPressRight = 0.15 * q * (1 - gr);
  }
  return v;
}

// ---------- look / light schedule ----------
function lookFor(f, t) {
  if (f < CUT) {
    const rev = settle((t - 2.5) / 3);                  // beat 2 reveal: fog lifts across mid/background
    scene.fog.density = lerp(0.016, 0.0075, rev) - 0.004 * popIn(t, 0, 1.2) + 0.004;
    world.key.intensity = 3.1; world.fill.intensity = 0.55; bloom.strength = 0.16; renderer.toneMappingExposure = lerp(0.82, 1.0, settle(t / 1.0));
  } else {
    // dramatic key/fill contrast shift + bloom lift on highlights
    const k = settle((t - CUT / FPS) / 0.8), en = popIn(t, B.enti / FPS, 0.8);
    scene.fog.density = 0.0085;
    world.key.intensity = lerp(3.1, 4.3, k); world.fill.intensity = lerp(0.55, 0.16, k);
    bloom.strength = lerp(0.16, 0.3, k) + 0.1 * en; renderer.toneMappingExposure = 1.0;
  }
}

function propsFor(t) {
  const S = world.shrine;
  const ph = popIn(t, B.photo / FPS, 0.75);
  S.photo.scale.setScalar(Math.max(1e-4, ph)); S.photo.rotation.z = (1 - ph) * 0.4;
  S.diyas.forEach((d, i) => {
    const p = popIn(t, B.pooja / FPS + i * 0.12, 0.6); d.g.scale.setScalar(Math.max(1e-4, p));
    const lit = popIn(t, B.devudi / FPS + i * 0.1, 0.5);
    const fl = 1 + 0.12 * vnoise(t * 9 + i * 3, i) + 0.06 * Math.sin(t * 23 + i);
    d.fl.scale.set(lit * fl * 0.9, Math.max(1e-4, lit * fl * (1 + 0.1 * vnoise(t * 7, i + 5))), lit * fl * 0.9);
  });
  // foreground reeds nudge on "intlo"
  world.fg.position.y = -0.04 * (1 - popIn(Math.max(t, 0), B.intlo / FPS, 0.8));
}

async function init() {
  const hdr = await new HDRLoader().loadAsync('/dl/kloofendal_43d_clear_puresky_1k.hdr');
  world = buildWorld(renderer, scene, hdr);
  C = await loadCharacter(scene);
  C.root.rotation.y = 0.12;
  // shrug peak = time of highest wrist height in the shrug clip
  let best = -1e9;
  for (let s = 0.2; s < 1.7; s += 1 / 30) { C.pose([{ name: 'gestic_shrug_01', time: s, weight: 1 }]); const y = C.world('Bip01_R_Hand').y + C.world('Bip01_L_Hand').y; if (y > best) { best = y; SHRUG_PEAK = s; } }
  C.pose(motionFor(0)); C.root.position.y = -C.ground(); C.root.updateMatrixWorld(true);
  C.anchor.set(0, 0, 0);
  // photo for the shrine: portrait rendered from the rig itself
  world.shrine.pic.material.map = bakePortrait(renderer, scene, C, scene.children.filter(o => o !== C.root && !o.isLight));
  world.shrine.pic.material.needsUpdate = true;

  // ---------- post stack: RenderPass -> Bokeh -> restrained Bloom -> single OutputPass (ACES) ----------
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt); composer.setPixelRatio(1); composer.setSize(W, H);
  renderPass = new RenderPass(scene, camera); composer.addPass(renderPass);
  bokeh = new BokehPass(scene, camera, { focus: 2.3, aperture: 0.0016, maxblur: 0.0055 }); composer.addPass(bokeh);
  bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.16, 0.45, 0.92); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  window.filmReady = true;
}

const feetPrev = {};
window.renderFrame = (f, png) => {
  const t = f / FPS;
  const layers = motionFor(t);
  C.root.position.y = 0; C.pose(layers);
  const gnd = C.ground(); C.root.position.y = -gnd; C.root.updateMatrixWorld(true); // anchor soles at y = 0 (no hip float)
  C.setFace(faceFor(f, t));
  const subj = C.anchor;
  cameraFor(t, f, subj);
  // BokehPass focus tracks the subject (camera -> head distance)
  const head = C.world('Bip01_Head');
  bokeh.uniforms.focus.value = camera.position.distanceTo(head);
  bokeh.uniforms.aperture.value = f < CUT ? 0.0016 : 0.0024;
  world.key.target.position.set(subj.x, 1, subj.z); world.key.position.set(subj.x - 4.6, 5.4, subj.z + 2.4);
  lookFor(f, t); propsFor(t); updateWorld(world, t);
  world.palms.update(camera, t); world.bushes.update(camera, t); world.grass.update(camera, t);

  renderer.info.reset();
  // count the beauty pass only (bokeh depth pre-pass doubles it)
  composer.render();
  const calls = renderer.info.render.calls, tris = renderer.info.render.triangles;
  if (renderer.getContext().isContextLost()) throw new Error('WebGL context lost');
  g2.clearRect(0, 0, W, H); g2.drawImage(canvas, 0, 0, W, H);
  const capBox = NOCAP ? null : drawCaptions(g2, W, H, f);

  const ft = C.feet(), sp = rig.screen(new THREE.Vector3(subj.x, f < CUT ? 1.1 : 1.3, subj.z));
  const slide = feetPrev.L ? Math.max(Math.hypot(ft.L.x - feetPrev.L.x, ft.L.z - feetPrev.L.z), Math.hypot(ft.R.x - feetPrev.R.x, ft.R.z - feetPrev.R.z)) : 0;
  feetPrev.L = ft.L.clone(); feetPrev.R = ft.R.clone();
  qa[f] = { f, subjX: +sp.x.toFixed(4), solesMinY: +Math.min(ft.LF.y - 0.075, ft.RF.y - 0.075, ft.L.y, ft.R.y).toFixed(4),
    toeL: ft.L.toArray().map(v => +v.toFixed(4)), toeR: ft.R.toArray().map(v => +v.toFixed(4)), slide: +slide.toFixed(4),
    pelvisY: +C.world('Bip01_Pelvis').y.toFixed(3), calls, tris, focus: +bokeh.uniforms.focus.value.toFixed(3),
    cam: { fov: rig.fov, boom: +rig.boomLength.toFixed(3), yaw: +rig.boomYaw.toFixed(2) }, cap: captionState(f), capBox,
    layers: layers.map(l => l.name + ':' + l.weight.toFixed(2)) };
  return out.toDataURL(png ? 'image/png' : 'image/jpeg', 0.95).split(',')[1];
};
window.filmInfo = () => ({ W, H, clips: C.clips, morphs: Object.keys(C.morph).length, beats: B, shrugPeak: SHRUG_PEAK, palms: world.counts.palms,
  height: (() => { const b = new THREE.Box3().setFromObject(C.root); return [b.min.y, b.max.y]; })() });
window.qaDump = () => qa;
init().catch(e => { console.error('init failed', e.stack || e); });
