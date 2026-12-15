// Loads the C++-generated skinned characters and their animation clips, and builds Actors:
// a skinned mesh + eyes with blinking lids + a clip mixer driven by the film clock.
import * as THREE from 'three';
import { clamp, smooth, wob } from './lib.js';

const cache = { meta: {}, geo: {}, clips: {} };
const MAT = { SKIN: 0, HAIR: 1, TOP: 2, BOTTOM: 3, ACCENT: 4, SHOE: 5, LIPS: 6, EXTRA: 7 };

async function loadMesh(name) {
  const meta = await (await fetch(`/assets/${name}.json`)).json();
  const buf = await (await fetch(`/assets/${name}.bin`)).arrayBuffer();
  const nv = meta.vertexCount, ni = meta.indexCount;
  let o = 0;
  const pos = new Float32Array(buf, o, nv * 3); o += nv * 12;
  const nrm = new Float32Array(buf, o, nv * 3); o += nv * 12;
  const si = new Uint16Array(buf, o, nv * 4); o += nv * 8;
  const sw = new Float32Array(buf, o, nv * 4); o += nv * 16;
  const ao = new Float32Array(buf, o, nv); o += nv * 4;
  const idx = new Uint32Array(buf, o, ni);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const col = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) { const a = 0.35 + 0.65 * ao[i]; col[i * 3] = a; col[i * 3 + 1] = a * 0.985; col[i * 3 + 2] = a * 0.975; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  for (const [m, start, count] of meta.groups) g.addGroup(start, count, m);
  g.computeBoundingSphere();
  cache.meta[name] = meta; cache.geo[name] = g;
}
async function loadClips(kind) {
  const j = await (await fetch(`/assets/clips_${kind}.json`)).json();
  for (const c of Object.values(j.clips)) { c.q = new Float32Array(c.q); c.root = new Float32Array(c.root); }
  cache.clips[kind] = j;
}
export async function preloadCharacters(names) {
  await Promise.all([loadClips('human'), loadClips('horse'), ...names.map(loadMesh)]);
}

// ------------------------------------------------------------ materials
function skinMaterial(color) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.52, metalness: 0, vertexColors: true, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xff9a80), clearcoat: 0.06, clearcoatRoughness: 0.5 });
  // cheap subsurface: warm wrap lighting lift in the terminator
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.10, 0.035, 0.02);`);
  };
  return m;
}
function clothMaterial(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: opts.roughness ?? 0.85, metalness: opts.metalness ?? 0, vertexColors: true, sheen: opts.sheen ?? 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35) });
}
function hairMaterial(color) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, vertexColors: true, sheen: 0.8, sheenRoughness: 0.35, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.4), clearcoat: 0.2, clearcoatRoughness: 0.4 });
}

export const PALETTES = {
  cotton: { skin: 0xd9a487, hair: 0xe6e2da, top: 0x1d2330, bottom: 0xd8cdb4, accent: 0xf2efe6, shoe: 0x17120f, lips: 0xc28877, extra: 0x15151a, iris: 0x4a6a88 },
  woman: { skin: 0x9a6243, hair: 0x15100d, top: 0x8e1b2a, bottom: 0x8e1b2a, accent: 0x1f6b3a, shoe: 0x3a2a20, lips: 0x7a3b33, extra: 0xf5f0e0, iris: 0x2a1a10 },
  woman2: { skin: 0x8a553a, hair: 0x1b1410, top: 0xc0731d, bottom: 0xc0731d, accent: 0x6a1f56, shoe: 0x3a2a20, lips: 0x6e352e, extra: 0xf5f0e0, iris: 0x2a1a10 },
  farmer: { skin: 0x7b4a30, hair: 0x18120e, top: 0xeee9dc, bottom: 0xf2eee4, accent: 0xe8e2d0, shoe: 0x3a2a20, lips: 0x6a372c, extra: 0xb5462e, iris: 0x24170e },
  farmer2: { skin: 0x6e412a, hair: 0x2a2420, top: 0xdcd3bd, bottom: 0xe9e3d3, accent: 0xd88a2a, shoe: 0x3a2a20, lips: 0x5e3127, extra: 0x2f6e8e, iris: 0x24170e },
  officer: { skin: 0xe8b8a0, hair: 0x6b4a32, top: 0xa3201f, bottom: 0x1d2434, accent: 0xf1ede2, shoe: 0x111111, lips: 0xc6857a, extra: 0xd4af37, iris: 0x48606e },
  officer2: { skin: 0xe2ae94, hair: 0x2c2018, top: 0x962020, bottom: 0x23293a, accent: 0xefeadc, shoe: 0x111111, lips: 0xbf7f73, extra: 0xd4af37, iris: 0x3b4d2e },
  worker: { skin: 0x6a3d26, hair: 0x120d0a, top: 0x6a3d26, bottom: 0xd9cfb6, accent: 0xe6dcc4, shoe: 0x3a2a20, lips: 0x5a2f25, extra: 0x111111, iris: 0x1e130b },
  worker2: { skin: 0x7c4a2f, hair: 0x120d0a, top: 0x7c4a2f, bottom: 0x9a6a48, accent: 0xc2482e, shoe: 0x3a2a20, lips: 0x5a2f25, extra: 0x111111, iris: 0x1e130b },
  famine: { skin: 0x6e4630, hair: 0x2a2622, top: 0xa89c86, bottom: 0xb3a68d, accent: 0xa89c86, shoe: 0x3a2a20, lips: 0x5a3a30, extra: 0x111111, iris: 0x22160e },
  child: { skin: 0x8f5a3c, hair: 0x120d0a, top: 0x2e7bbf, bottom: 0x3b3b46, accent: 0xffffff, shoe: 0x222222, lips: 0x7a4034, extra: 0x111111, iris: 0x24170e },
  statue: { skin: 0xb9b3a7, hair: 0xb9b3a7, top: 0xb9b3a7, bottom: 0xb9b3a7, accent: 0xb9b3a7, shoe: 0xb9b3a7, lips: 0xb9b3a7, extra: 0xb9b3a7, iris: 0xb9b3a7, stone: true },
  horse: { skin: 0x6b3f22, hair: 0x1a120c, top: 0x5a2e1a, bottom: 0x000000, accent: 0x9a2a22, shoe: 0x1c1712, lips: 0x000000, extra: 0x0b0806, iris: 0x111111 },
};

function buildMaterials(pal) {
  if (pal.stone) {
    const s = new THREE.MeshStandardMaterial({ color: pal.skin, roughness: 0.9, vertexColors: true });
    return Array(8).fill(s);
  }
  return [
    skinMaterial(pal.skin), hairMaterial(pal.hair), clothMaterial(pal.top), clothMaterial(pal.bottom),
    clothMaterial(pal.accent), clothMaterial(pal.shoe, { roughness: 0.4, sheen: 0.1 }), skinMaterial(pal.lips), clothMaterial(pal.extra, { roughness: 0.6 }),
  ];
}

// ------------------------------------------------------------ eyes
function makeEye(r, irisColor, skinColor, stone) {
  const g = new THREE.Group();
  if (stone) {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshStandardMaterial({ color: 0xb0aa9e, roughness: 0.9 })));
    return { group: g, ball: g, lid: null };
  }
  const ball = new THREE.Group(); g.add(ball);
  ball.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xf1ebe3, roughness: 0.35 })));
  const cap = (ang, col, rr) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * rr, 24, 6, 0, Math.PI * 2, 0, ang), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.3 }));
    m.rotation.x = Math.PI / 2; return m;
  };
  ball.add(cap(0.62, irisColor, 1.004));
  ball.add(cap(0.28, 0x050403, 1.008));
  const cornea = new THREE.Mesh(new THREE.SphereGeometry(r * 1.03, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.12, clearcoat: 1, depthWrite: false }));
  ball.add(cornea);
  const lidMat = skinMaterial(skinColor); lidMat.vertexColors = false; lidMat.color.multiplyScalar(0.92); lidMat.side = THREE.DoubleSide;
  const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
  g.add(lid);
  return { group: g, ball, lid };
}

// ------------------------------------------------------------ clip sampling
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
function sampleClip(set, name, t, outQ, outRoot) {
  const c = set.clips[name];
  if (!c) throw new Error('no clip ' + name);
  const nb = set.bones.length;
  let f = t * set.fps;
  if (c.loop) f = ((f % c.frames) + c.frames) % c.frames; else f = clamp(f, 0, c.frames - 1);
  const f0 = Math.floor(f), f1 = c.loop ? (f0 + 1) % c.frames : Math.min(f0 + 1, c.frames - 1), u = f - f0;
  for (let b = 0; b < nb; b++) {
    const i0 = (f0 * nb + b) * 4, i1 = (f1 * nb + b) * 4;
    _q.set(c.q[i0], c.q[i0 + 1], c.q[i0 + 2], c.q[i0 + 3]);
    _q2.set(c.q[i1], c.q[i1 + 1], c.q[i1 + 2], c.q[i1 + 3]);
    outQ[b].copy(_q).slerp(_q2, u);
  }
  outRoot.set(c.root[f0 * 3] * (1 - u) + c.root[f1 * 3] * u, c.root[f0 * 3 + 1] * (1 - u) + c.root[f1 * 3 + 1] * u, c.root[f0 * 3 + 2] * (1 - u) + c.root[f1 * 3 + 2] * u);
}

export const WALK_SPEED = 0.7;   // m/s for the base 1.75 m skeleton (clip stride / stance time)

// ------------------------------------------------------------ Actor
export class Actor {
  // mesh: asset name, palette: key in PALETTES or object
  constructor(mesh, palette, opts = {}) {
    const meta = cache.meta[mesh], geo = cache.geo[mesh];
    if (!meta) throw new Error('mesh not loaded ' + mesh);
    this.kind = mesh === 'horse' ? 'horse' : 'human';
    this.set = cache.clips[this.kind];
    const pal = typeof palette === 'string' ? PALETTES[palette] : palette;
    this.pal = pal;
    this.root = new THREE.Group();
    this.bones = meta.bones.map(b => { const o = new THREE.Bone(); o.name = b.name; return o; });
    meta.bones.forEach((b, i) => {
      const bone = this.bones[i];
      if (b.parent < 0) bone.position.fromArray(b.pos);
      else { const p = meta.bones[b.parent].pos; bone.position.set(b.pos[0] - p[0], b.pos[1] - p[1], b.pos[2] - p[2]); this.bones[b.parent].add(bone); }
    });
    this.rest = this.bones.map(b => b.position.clone());
    this.mesh = new THREE.SkinnedMesh(geo, buildMaterials(pal));
    this.mesh.add(this.bones[0]);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(this.bones), this.mesh.matrixWorld);
    this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.root.add(this.mesh);
    this.byName = Object.fromEntries(this.bones.map((b, i) => [b.name, i]));
    this.scale = this.kind === 'horse' ? 1 : (meta.bones[this.byName.head].pos[1] / 1.595);
    // eyes
    this.eyes = [];
    if (this.kind === 'human' && !opts.noEyes) {
      const head = this.bones[this.byName.head];
      const hp = meta.bones[this.byName.head].pos;
      for (const key of ['eyeL', 'eyeR']) {
        const e = makeEye(meta.eyeRadius, pal.iris, pal.skin, pal.stone);
        e.group.position.set(meta[key][0] - hp[0], meta[key][1] - hp[1], meta[key][2] - hp[2]);
        head.add(e.group); this.eyes.push(e);
      }
    }
    this.qs = this.bones.map(() => new THREE.Quaternion());
    this.tmpQ = this.bones.map(() => new THREE.Quaternion());
    this.rootOff = new THREE.Vector3(); this.tmpRoot = new THREE.Vector3();
    this.seed = opts.seed ?? Math.random() * 10;
    this.schedule = [{ clip: this.kind === 'horse' ? 'idle' : 'idle', at: -10, fade: 0.01, speed: 1, offset: 0 }];
    this.blinkTimes = opts.blinks || null;
    this.extras = {};   // named attachments
  }
  // queue a clip at absolute time `at` (shot-local seconds); it fades in over `fade`
  play(clip, at, opts = {}) { this.schedule.push({ clip, at, fade: opts.fade ?? 0.45, speed: opts.speed ?? 1, offset: opts.offset ?? 0 }); this.schedule.sort((a, b) => a.at - b.at); return this; }
  attach(boneName, obj, pos = [0, 0, 0], rot = [0, 0, 0]) {
    const b = this.bones[this.byName[boneName]];
    obj.position.fromArray(pos); obj.rotation.set(rot[0], rot[1], rot[2]);
    b.add(obj); return obj;
  }
  bone(name) { return this.bones[this.byName[name]]; }
  // evaluate the pose at shot-local time t
  update(t, look = null) {
    let first = true;
    for (const s of this.schedule) {
      if (t < s.at) continue;
      const lt = (t - s.at) * s.speed + s.offset;
      sampleClip(this.set, s.clip, lt, this.tmpQ, this.tmpRoot);
      const w = first ? 1 : smooth((t - s.at) / s.fade);
      if (first) { for (let b = 0; b < this.qs.length; b++) this.qs[b].copy(this.tmpQ[b]); this.rootOff.copy(this.tmpRoot); first = false; }
      else { for (let b = 0; b < this.qs.length; b++) this.qs[b].slerp(this.tmpQ[b], w); this.rootOff.lerp(this.tmpRoot, w); }
    }
    for (let b = 0; b < this.bones.length; b++) this.bones[b].quaternion.copy(this.qs[b]);
    this.bones[0].position.copy(this.rest[0]).addScaledVector(this.rootOff, this.scale);
    // additive gaze: look = {yaw, pitch} in radians
    if (look && this.kind === 'human') {
      const e = new THREE.Euler(look.pitch * 0.55 || 0, look.yaw * 0.55 || 0, look.roll || 0, 'YXZ');
      const qh = new THREE.Quaternion().setFromEuler(e);
      this.bone('head').quaternion.premultiply(qh);
      const qn = new THREE.Quaternion().setFromEuler(new THREE.Euler((look.pitch || 0) * 0.35, (look.yaw || 0) * 0.35, 0, 'YXZ'));
      this.bone('neck').quaternion.premultiply(qn);
    }
    // eyes: saccades + blinks
    if (this.eyes.length) {
      const sx = 0.12 * Math.round(wob(t * 0.6, this.seed) * 2) / 2 + (look?.eyeYaw || 0);
      const sy = 0.05 * Math.round(wob(t * 0.45, this.seed + 3) * 2) / 2 + (look?.eyePitch || 0);
      let blink = 0;
      const period = 3.1 + (this.seed % 1.3);
      const ph = (t + this.seed * 0.77) % period;
      if (ph < 0.16) blink = Math.sin(ph / 0.16 * Math.PI);
      if (look?.close != null) blink = Math.max(blink, look.close);
      for (const e of this.eyes) {
        e.ball.rotation.set(sy, sx, 0);
        if (e.lid) e.lid.rotation.x = -0.45 + blink * 2.05;
      }
    }
  }
}
export { MAT };
