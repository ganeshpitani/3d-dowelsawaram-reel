// One-time asset bake: Rocketbox FBX (MIT) + Rocketbox mocap FBX clips -> single GLB (loaded later by GLTFLoader).
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const CLIPS = ['m_idle_neutral_01', 'm_idle_neutral_02', 'm_gestic_talk_neutral_01', 'm_gestic_talk_neutral_02',
  'm_gestic_talk_excited_01', 'm_gestic_presentation_right_01', 'm_gestic_presentation_left_01', 'm_gestic_shrug_01',
  'm_gestic_thoughtful_01', 'm_gestic_talk_relaxed_01', 'm_idle_look_around_01'];

const mgr = new THREE.LoadingManager();
mgr.setURLModifier(u => (/\.(tga|png|jpg)$/i.test(u) && !u.includes('/dl/tex/')) ? 'data:,' : u);
const fbx = new FBXLoader(mgr);
const texL = new THREE.TextureLoader();
const load = u => new Promise((res, rej) => fbx.load(u, res, undefined, rej));
const tex = (n, srgb) => new Promise(res => texL.load(`/dl/tex/${n}.png`, t => {
  t.flipY = false; // FBX UVs: three's FBXLoader keeps flipY=true textures; we re-check visually after export
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; res(t);
}));

async function imgToCanvasTex(colorT, alphaT) {
  // merge opacity map into color alpha so one baseColor texture carries cutout (eyelashes/hair cards)
  const w = 1024, c = document.createElement('canvas'); c.width = c.height = w;
  const g = c.getContext('2d'); g.drawImage(colorT.image, 0, 0, w, w);
  const col = g.getImageData(0, 0, w, w);
  const c2 = document.createElement('canvas'); c2.width = c2.height = w;
  const g2 = c2.getContext('2d'); g2.drawImage(alphaT.image, 0, 0, w, w);
  const a = g2.getImageData(0, 0, w, w).data;
  for (let i = 0; i < col.data.length; i += 4) col.data[i + 3] = a[i];
  g.putImageData(col, 0, 0);
  const t = new THREE.CanvasTexture(c); t.flipY = colorT.flipY; t.colorSpace = THREE.SRGBColorSpace; return t;
}

window.runConvert = async (flipY) => {
  const report = {};
  const root = await load('/dl/Male_Adult_03_facial.fbx');
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  report.bbox = [box.min.toArray(), box.max.toArray()];
  report.rootScale = root.scale.toArray();
  report.meshes = []; let bones = 0; const boneNames = [];
  root.traverse(o => {
    if (o.isBone) { bones++; boneNames.push(o.name); }
    if (o.isMesh) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      report.meshes.push({ name: o.name, skinned: !!o.isSkinnedMesh, verts: o.geometry.attributes.position.count,
        groups: o.geometry.groups.length, mats: mats.map(m => m.name + '|' + (m.map ? m.map.name : '-')),
        morphs: o.morphTargetDictionary ? Object.keys(o.morphTargetDictionary) : [] });
    }
  });
  report.bones = bones; report.boneNames = boneNames;
  // keep only ARKit (AK_*) + viseme (AA_VI_*) shapes, drop morph normals -> fits iGPU memory
  root.traverse(o => {
    if (!o.isMesh || !o.morphTargetDictionary) return;
    const names = Object.keys(o.morphTargetDictionary).sort((a, b) => o.morphTargetDictionary[a] - o.morphTargetDictionary[b]);
    const keep = names.map((n, i) => [n, i]).filter(([n]) => /\.(AK_|AA_VI_)/.test(n));
    const ma = o.geometry.morphAttributes;
    ma.position = keep.map(([n, i]) => { const a = ma.position[i]; a.name = n; return a; });
    delete ma.normal;
    o.morphTargetDictionary = Object.fromEntries(keep.map(([n], j) => [n, j]));
    o.morphTargetInfluences = new Array(keep.length).fill(0);
    report.morphsKept = keep.length;
  });

  const T = {};
  for (const [n, s] of [['m004_body_color', 1], ['m004_body_normal', 0], ['m004_head_color', 1], ['m004_head_normal', 0], ['m004_opacity_color', 0]]) {
    T[n] = await tex(n, s); T[n].flipY = flipY;
  }
  const headCol = await imgToCanvasTex(T.m004_head_color, T.m004_opacity_color);
  const mk = (map, nrm, rough, cut, name) => {
    const m = new THREE.MeshStandardMaterial({ name, map, normalMap: nrm, roughness: rough, metalness: 0 });
    if (cut) { m.alphaTest = 0.5; m.transparent = false; m.side = THREE.DoubleSide; }
    return m;
  };
  const matBody = mk(T.m004_body_color, T.m004_body_normal, 0.78, false, 'body');
  const matHead = mk(T.m004_head_color, T.m004_head_normal, 0.55, false, 'head');
  const matCut = mk(headCol, null, 0.6, true, 'cutout');
  root.traverse(o => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map(m => {
      const n = (m.name + ' ' + (m.map ? m.map.name : '')).toLowerCase();
      if (n.includes('opacity') || n.includes('lash') || n.includes('alpha') || n.includes('hair')) return matCut;
      if (n.includes('head')) return matHead;
      return matBody;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
    o.castShadow = o.receiveShadow = true;
  });

  const animations = [];
  report.clips = [];
  for (const c of CLIPS) {
    const a = await load(`/dl/anim/${c}.fbx`);
    const clip = a.animations[0]; clip.name = c.replace(/^m_/, '');
    // keep only rotation tracks + hip position (static/in-place clips), drops per-bone scale noise
    clip.tracks = clip.tracks.filter(t => t.name.endsWith('.quaternion') || (t.name.endsWith('.position') && /Pelvis|Bip01\.|Bip01$/.test(t.name.split('.')[0])));
    report.clips.push({ name: clip.name, dur: +clip.duration.toFixed(2), tracks: clip.tracks.length, sample: clip.tracks.slice(0, 2).map(t => t.name) });
    animations.push(clip);
  }
  const glb = await new GLTFExporter().parseAsync(root, { binary: true, animations, onlyVisible: false, maxTextureSize: 1024 });
  const bytes = new Uint8Array(glb); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return { report, b64: btoa(s) };
};
window.convReady = true;
