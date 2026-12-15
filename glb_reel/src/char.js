// Rigged Rocketbox character (MIT) loaded as GLB via GLTFLoader, driven by Rocketbox mocap clips through
// THREE.AnimationMixer (deterministic: action times/weights set per frame, then mixer.update(0)),
// ARKit blendshapes for face. Feet anchored at y = 0.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export async function loadCharacter(scene) {
  const gltf = await new GLTFLoader().loadAsync('/assets/cotton.glb');
  const model = gltf.scene;
  const root = new THREE.Group(); root.add(model); scene.add(root);
  model.scale.setScalar(0.01); // FBX centimetres -> metres
  let face = null; const bones = {};
  model.traverse(o => {
    if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (o.morphTargetDictionary && Object.keys(o.morphTargetDictionary).length) face = o; }
    if (o.isBone) bones[o.name] = o;
  });
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const c of gltf.animations) { const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.paused = true; actions[c.name] = a; }
  const morph = {};
  if (face) for (const [k, i] of Object.entries(face.morphTargetDictionary)) morph[k.replace(/^.*\./, '').replace(/^A[KUV]_\d+_/, '').replace(/^AA_VI_\d+_/, 'vis_')] = i;

  const C = { root, model, mixer, actions, bones, face, morph, clips: gltf.animations.map(c => [c.name, c.duration]), anchor: new THREE.Vector3() };

  // pose: list of {name, time, weight}; weights normalised
  C.pose = (layers) => {
    for (const a of Object.values(actions)) a.setEffectiveWeight(0);
    const tot = layers.reduce((s, l) => s + l.weight, 0) || 1;
    for (const l of layers) {
      const a = actions[l.name]; if (!a) throw new Error('no clip ' + l.name);
      a.time = Math.min(l.time, a.getClip().duration - 1e-3); a.setEffectiveWeight(l.weight / tot);
    }
    mixer.update(0); root.updateMatrixWorld(true);
  };
  C.setFace = (vals) => {
    if (!face) return;
    face.morphTargetInfluences.fill(0);
    for (const [k, v] of Object.entries(vals)) { const i = morph[k]; if (i !== undefined) face.morphTargetInfluences[i] = Math.max(0, Math.min(1, v)); }
  };
  const wp = new THREE.Vector3();
  C.world = (name, out = new THREE.Vector3()) => bones[name].getWorldPosition(out);
  C.feet = () => ({ L: C.world('Bip01_L_Toe0'), R: C.world('Bip01_R_Toe0'), LF: C.world('Bip01_L_Foot'), RF: C.world('Bip01_R_Foot') });
  C.ground = () => { // lowest sole point -> y 0 (toe/foot bone sit above the sole)
    const f = C.feet(); return Math.min(f.L.y, f.R.y, f.LF.y - 0.075, f.RF.y - 0.075);
  };
  return C;
}

// sepia portrait of the same character for the shrine photo frame (rendered once from the rig, not an AI image)
export function bakePortrait(renderer, scene, C, hideList) {
  const vis = hideList.map(o => o.visible); hideList.forEach(o => { o.visible = false; });
  const bg = scene.background, fog = scene.fog; scene.background = new THREE.Color(0x8a7a66); scene.fog = null;
  const head = C.world('Bip01_Head');
  const cam = new THREE.PerspectiveCamera(14, 0.76, 0.1, 20);
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(C.root.quaternion);
  cam.position.copy(head).addScaledVector(fwd, 2.4).add(new THREE.Vector3(0, 0.02, 0)); cam.lookAt(head.x, head.y - 0.12, head.z);
  const w = 384, h = 504, rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.toneMapping = tm;
  const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
  hideList.forEach((o, i) => { o.visible = vis[i]; }); scene.background = bg; scene.fog = fog;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4;
    // linear RT -> approx display gamma, then sepia + vignette + grain
    const L = Math.pow((0.3 * px[s] + 0.59 * px[s + 1] + 0.11 * px[s + 2]) / 255, 1 / 2.2);
    const vx = x / w - 0.5, vy = y / h - 0.45, vig = 1 - Math.min(1, (vx * vx + vy * vy) * 2.2);
    const n = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 * 0.05;
    const v = Math.max(0, Math.min(1, (L * 1.12 - 0.04) * (0.35 + 0.65 * vig) + n));
    img.data[d] = 255 * Math.min(1, v * 1.08 + 0.05); img.data[d + 1] = 255 * v * 0.9 + 8; img.data[d + 2] = 255 * v * 0.68 + 4; img.data[d + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
