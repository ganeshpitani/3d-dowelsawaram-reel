// Foliage geometry (silhouette-trimmed cutout cards) + chunked InstancedMesh LOD system.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, popIn } from './lib.js';

export const CHUNK = 32;

// cutout material rule: transparent false, alphaTest .5, DoubleSide, alphaToCoverage
export function cutoutMat(map, extra = {}) {
  return new THREE.MeshStandardMaterial({ map, transparent: false, alphaTest: 0.5, side: THREE.DoubleSide,
    alphaToCoverage: true, roughness: 0.82, metalness: 0, ...extra });
}

// wind sway (background motion) injected into instanced foliage
export const wind = { value: 0 };
export function addWind(mat, amp = 0.05, ref = 8) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = wind;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.21;
      #else
      float ph = 0.0;
      #endif
      float hh = max(transformed.y, 0.0) / ${ref.toFixed(2)};
      float sw = (sin(uTime * 1.6 + ph) + 0.45 * sin(uTime * 3.7 + ph * 1.7)) * ${amp.toFixed(3)} * hh * hh * ${ref.toFixed(2)};
      transformed.x += sw; transformed.z += sw * 0.4;`);
  };
  mat.customProgramCacheKey = () => 'wind' + amp + ref;
  return mat;
}

// ---- palm ---------------------------------------------------------------------------------
function trunkGeo(H, radial, rings) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= rings; j++) {
    const v = j / rings, y = v * H, lean = 0.55 * v * v * H * 0.12;
    const rad = 0.2 * (1 - v * 0.38) * (1 + 0.06 * Math.sin(v * 90));
    for (let i = 0; i <= radial; i++) {
      const a = i / radial * Math.PI * 2;
      pos.push(lean + Math.cos(a) * rad, y, Math.sin(a) * rad); uv.push(i / radial, v * 6);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < radial; i++) {
    const a = j * (radial + 1) + i, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}

// frond: strip whose width follows the leaflet envelope (trimmed to the cluster silhouette, not a square card)
function frondGeo(len, width, segL, segW, droop) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= segL; j++) {
    const u = j / segL, env = Math.max(0.04, Math.sin(Math.PI * Math.pow(u, 0.75)));
    const z = len * u * (1 - 0.18 * u), y = len * (0.32 * u - droop * u * u);
    for (let i = 0; i <= segW; i++) {
      const v = i / segW * 2 - 1, w = v * width * env * 0.5;
      pos.push(w, y - Math.abs(v) * width * env * 0.18, z); uv.push(0.5 + v * 0.5 * env, u);
    }
  }
  for (let j = 0; j < segL; j++) for (let i = 0; i < segW; i++) {
    const a = j * (segW + 1) + i, b = a + segW + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}

export function palmGeos(detail) {
  const H = 9;
  const D = detail === 'near' ? { r: 16, rings: 40, n: 16, sl: 36, sw: 4 } : { r: 6, rings: 6, n: 9, sl: 6, sw: 1 };
  const trunk = trunkGeo(H, D.r, D.rings);
  const top = new THREE.Vector3(0.55 * H * 0.12, H, 0);
  const r = rng(4), fronds = [];
  for (let k = 0; k < D.n; k++) {
    const f = frondGeo(3.4 + r() * 0.8, 1.15, D.sl, D.sw, 0.55 + r() * 0.35);
    f.rotateX(-0.25 - r() * 0.35 + (k % 3 === 0 ? -0.5 : 0));
    f.rotateY(k / D.n * Math.PI * 2 + r() * 0.3);
    f.translate(top.x, top.y, top.z); fronds.push(f);
  }
  return { trunk, fronds: mergeGeometries(fronds), H };
}

export function bushGeo(detail) {
  // octagonal leaf-cluster cards (cluster silhouette instead of square cards)
  const n = detail === 'near' ? 14 : 5, seg = detail === 'near' ? 10 : 8, r = rng(17), cards = [];
  for (let k = 0; k < n; k++) {
    const g = new THREE.CircleGeometry(0.55 + r() * 0.25, seg);
    g.rotateY(r() * Math.PI); g.rotateX((r() - .5) * 1.2);
    g.translate((r() - .5) * 0.7, 0.55 + r() * 0.45, (r() - .5) * 0.7); cards.push(g);
  }
  return mergeGeometries(cards);
}

export function grassGeo() {
  const cards = [];
  for (let k = 0; k < 3; k++) { const g = new THREE.PlaneGeometry(0.7, 0.55, 2, 2); g.translate(0, 0.27, 0); g.rotateY(k / 3 * Math.PI); cards.push(g); }
  return mergeGeometries(cards);
}

// bake a 2-triangle impostor texture of a near-LOD object (front orthographic view)
export function bakeImpostor(renderer, parts, H, W) {
  const sc = new THREE.Scene();
  sc.add(new THREE.AmbientLight(0xffffff, 1.2)); const d = new THREE.DirectionalLight(0xfff1d8, 2.2); d.position.set(-3, 6, 5); sc.add(d);
  for (const p of parts) sc.add(new THREE.Mesh(p.geo, p.mat.clone()));
  const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H, 0, 0.1, 50); cam.position.set(0, 0, 20); cam.lookAt(0, 0, 0);
  cam.position.set(0, 0, 20);
  const rt = new THREE.WebGLRenderTarget(256, 512, { samples: 4 });
  const prevT = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(null);
  renderer.toneMapping = prevT;
  const px = new Uint8Array(256 * 512 * 4); renderer.readRenderTargetPixels(rt, 0, 0, 256, 512, px);
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); const img = g.createImageData(256, 512);
  for (let y = 0; y < 512; y++) img.data.set(px.subarray((511 - y) * 1024, (512 - y) * 1024), y * 1024);
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(W, H); geo.translate(0, H / 2, 0);
  return { geo, mat: cutoutMat(tex, { roughness: 1, side: THREE.FrontSide }) };
}

// items: [{x,y,z,s,ry,reveal?}] ; lods: [{parts:[{geo,mat,shadow}], maxDist, billboard}]
export class ChunkedInstances {
  constructor(scene, items, lods) {
    this.lods = lods; this.chunks = new Map(); this.meshes = [];
    for (const it of items) {
      const key = Math.floor(it.x / CHUNK) + ',' + Math.floor(it.z / CHUNK);
      if (!this.chunks.has(key)) this.chunks.set(key, { items: [], cx: 0, cz: 0, lods: [] });
      this.chunks.get(key).items.push(it);
    }
    const m = new THREE.Matrix4();
    for (const ch of this.chunks.values()) {
      ch.cx = ch.items.reduce((a, b) => a + b.x, 0) / ch.items.length; ch.cz = ch.items.reduce((a, b) => a + b.z, 0) / ch.items.length;
      ch.hasReveal = ch.items.some(i => i.reveal !== undefined);
      ch.lods = lods.map(l => l.parts.map(p => {
        const im = new THREE.InstancedMesh(p.geo, p.mat, ch.items.length);
        im.castShadow = !!p.shadow; im.receiveShadow = true; im.visible = false;
        ch.items.forEach((it, i) => im.setMatrixAt(i, this.mtx(it, 1, l.billboard ? 0 : it.ry, m)));
        im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); scene.add(im); this.meshes.push(im); return im;
      }));
    }
  }
  mtx(it, k, ry, m) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0));
    return m.compose(new THREE.Vector3(it.x, it.y, it.z), q, new THREE.Vector3(it.s * k, it.s * k, it.s * k));
  }
  update(camera, t) {
    const m = new THREE.Matrix4(), cp = camera.position;
    for (const ch of this.chunks.values()) {
      const d = Math.hypot(ch.cx - cp.x, ch.cz - cp.z);
      let li = this.lods.findIndex(l => d < l.maxDist); if (li < 0) li = this.lods.length - 1;
      ch.lods.forEach((ims, k) => ims.forEach(im => { im.visible = k === li; }));
      const lod = this.lods[li];
      if (lod.billboard || ch.hasReveal) {
        ch.lods[li].forEach(im => {
          ch.items.forEach((it, i) => {
            const k = it.reveal !== undefined ? Math.max(0.0001, popIn(t, it.reveal, 0.8)) : 1;
            const ry = lod.billboard ? Math.atan2(cp.x - it.x, cp.z - it.z) : it.ry;
            im.setMatrixAt(i, this.mtx(it, k, ry, m));
          });
          im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
        });
      }
    }
  }
}
