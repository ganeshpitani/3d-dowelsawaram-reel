// Loads C++ multi-layer skinned 3D characters & IK animation clips into Three.js Actors.
import * as THREE from 'three';
import { clamp, smooth, wob } from './lib.js';

const cache = { meta: {}, geo: {}, clips: {} };
export const MAT = { SKIN: 0, HAIR: 1, TOP: 2, BOTTOM: 3, ACCENT: 4, SHOE: 5, LIPS: 6, EXTRA: 7 };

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
  for (let i = 0; i < nv; i++) {
    const a = 0.42 + 0.58 * ao[i];
    col[i * 3] = a;
    col[i * 3 + 1] = a * 0.985;
    col[i * 3 + 2] = a * 0.972;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  for (const [m, start, count] of meta.groups) g.addGroup(start, count, m);
  g.computeBoundingSphere();
  cache.meta[name] = meta;
  cache.geo[name] = g;
}

async function loadClips(kind) {
  const j = await (await fetch(`/assets/clips_${kind}.json`)).json();
  for (const c of Object.values(j.clips)) {
    c.q = new Float32Array(c.q);
    c.root = new Float32Array(c.root);
  }
  cache.clips[kind] = j;
}

export async function preloadCharacters(names) {
  await Promise.all([loadClips('human'), loadClips('horse'), ...names.map(loadMesh)]);
}

function skinMaterial(color) {
  const m = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.54,
    metalness: 0,
    vertexColors: true,
    sheen: 0.28,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xff9b7e),
    clearcoat: 0.04,
    clearcoatRoughness: 0.55,
  });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.09, 0.036, 0.022);`
    );
  };
  return m;
}

function clothMaterial(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts.roughness ?? 0.84,
    metalness: opts.metalness ?? 0,
    vertexColors: true,
    sheen: opts.sheen ?? 0.5,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.3),
  });
}

function hairMaterial(color) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.48,
    vertexColors: true,
    sheen: 0.65,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xfff5e8), 0.32),
    clearcoat: 0.14,
    clearcoatRoughness: 0.45,
  });
}

export const PALETTES = {
  // Sir Arthur Cotton: warm fair skin, dignified silver-ash-brown hair (NOT bright white!), deep navy frock coat, fawn trousers, ivory collar, buff-gold waistcoat
  cotton:   { skin: 0xdba88c, hair: 0x7d746b, top: 0x1c2536, bottom: 0xcfc1a3, accent: 0xf2ede1, shoe: 0x1a1410, lips: 0xc28574, extra: 0xb89658, iris: 0x456888 },
  woman:    { skin: 0x9e6545, hair: 0x18120e, top: 0x981d2c, bottom: 0x981d2c, accent: 0x1e6b3b, shoe: 0x3a2a20, lips: 0x803e35, extra: 0xf4eed8, iris: 0x2a1a10 },
  woman2:   { skin: 0x8e583b, hair: 0x1b1410, top: 0xc4751e, bottom: 0xc4751e, accent: 0x6e2058, shoe: 0x3a2a20, lips: 0x743830, extra: 0xe6b84c, iris: 0x2a1a10 },
  farmer:   { skin: 0x824f34, hair: 0x1a130f, top: 0xede7d8, bottom: 0xf0ebe0, accent: 0xe8dfc8, shoe: 0x3a2a20, lips: 0x6e392e, extra: 0xba482e, iris: 0x24170e },
  farmer2:  { skin: 0x74452c, hair: 0x26201c, top: 0xdcd3bd, bottom: 0xe8e2d2, accent: 0xd88c2c, shoe: 0x3a2a20, lips: 0x623328, extra: 0x2d6e8e, iris: 0x24170e },
  officer:  { skin: 0xe4b49c, hair: 0x5c3e28, top: 0xa42220, bottom: 0x1d2536, accent: 0xf0ece0, shoe: 0x141210, lips: 0xc48377, extra: 0xd8b03c, iris: 0x48606e },
  officer2: { skin: 0xdeaa90, hair: 0x34241a, top: 0x96201e, bottom: 0x22293a, accent: 0xeee9db, shoe: 0x141210, lips: 0xbd7d71, extra: 0xd8b03c, iris: 0x3b4d2e },
  worker:   { skin: 0x6f4128, hair: 0x140e0b, top: 0x6f4128, bottom: 0xd8ceb5, accent: 0xe4dac0, shoe: 0x3a2a20, lips: 0x5d3126, extra: 0xa83b28, iris: 0x1e130b },
  worker2:  { skin: 0x7e4c30, hair: 0x140e0b, top: 0x7e4c30, bottom: 0xa87a56, accent: 0xc24a2e, shoe: 0x3a2a20, lips: 0x5d3126, extra: 0xd8a63c, iris: 0x1e130b },
  famine:   { skin: 0x724832, hair: 0x26221e, top: 0xa69a84, bottom: 0xb2a58c, accent: 0xa69a84, shoe: 0x3a2a20, lips: 0x5c3b31, extra: 0x7a6e5c, iris: 0x22160e },
  child:    { skin: 0x925c3e, hair: 0x150f0c, top: 0x2c78ba, bottom: 0x3a3b48, accent: 0xffffff, shoe: 0x222222, lips: 0x7c4236, extra: 0x111111, iris: 0x24170e },
  // Warm golden-bronze monument statue for "Cotton Dora" (iconic Godavari bronze statue look!)
  statue:   { skin: 0x9e793e, bronze: true },
  horse:    { skin: 0x6d4022, hair: 0x1c130d, top: 0x4e2714, bottom: 0x000000, accent: 0x962820, shoe: 0x1c1712, lips: 0x000000, extra: 0x120c08, iris: 0x111111 },
};

function buildMaterials(pal) {
  if (pal.bronze) {
    const b = new THREE.MeshPhysicalMaterial({
      color: pal.skin,
      metalness: 0.78,
      roughness: 0.34,
      clearcoat: 0.25,
      clearcoatRoughness: 0.4,
      vertexColors: true,
    });
    return Array(8).fill(b);
  }
  return [
    skinMaterial(pal.skin),
    hairMaterial(pal.hair),
    clothMaterial(pal.top),
    clothMaterial(pal.bottom),
    clothMaterial(pal.accent),
    clothMaterial(pal.shoe, { roughness: 0.38, sheen: 0.12 }),
    skinMaterial(pal.lips),
    clothMaterial(pal.extra, { roughness: 0.55 }),
  ];
}

function makeEye(r, irisColor, skinColor, bronze) {
  const g = new THREE.Group();
  if (bronze) {
    g.add(new THREE.Mesh(
      new THREE.SphereGeometry(r, 16, 12),
      new THREE.MeshPhysicalMaterial({ color: 0x9e793e, metalness: 0.78, roughness: 0.34 })
    ));
    return { group: g, ball: g, lid: null };
  }
  const ball = new THREE.Group();
  g.add(ball);
  ball.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xf4efe8, roughness: 0.32 })));
  const cap = (ang, col, rr) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(r * rr, 24, 6, 0, Math.PI * 2, 0, ang),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.25 })
    );
    m.rotation.x = Math.PI / 2;
    return m;
  };
  ball.add(cap(0.54, irisColor, 1.004));
  ball.add(cap(0.24, 0x060504, 1.008));
  // Subtle crisp catchlight dot on cornea so eyes look alive in every light
  const catchDot = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.13, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  catchDot.position.set(r * 0.22, r * 0.24, r * 0.96);
  ball.add(catchDot);
  const cornea = new THREE.Mesh(
    new THREE.SphereGeometry(r * 1.025, 24, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.10, clearcoat: 1, depthWrite: false })
  );
  ball.add(cornea);

  const lidMat = skinMaterial(skinColor);
  lidMat.vertexColors = false;
  lidMat.color.multiplyScalar(0.93);
  lidMat.side = THREE.DoubleSide;
  const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.09, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
  g.add(lid);
  return { group: g, ball, lid };
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
function sampleClip(set, name, t, outQ, outRoot) {
  const c = set.clips[name];
  if (!c) throw new Error('missing clip ' + name);
  const nb = set.bones.length;
  let f = t * set.fps;
  if (c.loop) f = ((f % c.frames) + c.frames) % c.frames;
  else f = clamp(f, 0, c.frames - 1);
  const f0 = Math.floor(f), f1 = c.loop ? (f0 + 1) % c.frames : Math.min(f0 + 1, c.frames - 1), u = f - f0;
  for (let b = 0; b < nb; b++) {
    const i0 = (f0 * nb + b) * 4, i1 = (f1 * nb + b) * 4;
    _q.set(c.q[i0], c.q[i0 + 1], c.q[i0 + 2], c.q[i0 + 3]);
    _q2.set(c.q[i1], c.q[i1 + 1], c.q[i1 + 2], c.q[i1 + 3]);
    outQ[b].copy(_q).slerp(_q2, u);
  }
  outRoot.set(
    c.root[f0 * 3] * (1 - u) + c.root[f1 * 3] * u,
    c.root[f0 * 3 + 1] * (1 - u) + c.root[f1 * 3 + 1] * u,
    c.root[f0 * 3 + 2] * (1 - u) + c.root[f1 * 3 + 2] * u
  );
}

export const WALK_SPEED = 0.7;

export class Actor {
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
      else {
        const p = meta.bones[b.parent].pos;
        bone.position.set(b.pos[0] - p[0], b.pos[1] - p[1], b.pos[2] - p[2]);
        this.bones[b.parent].add(bone);
      }
    });
    this.rest = this.bones.map(b => b.position.clone());
    this.mesh = new THREE.SkinnedMesh(geo, buildMaterials(pal));
    this.mesh.add(this.bones[0]);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(this.bones), this.mesh.matrixWorld);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.root.add(this.mesh);
    this.byName = Object.fromEntries(this.bones.map((b, i) => [b.name, i]));
    this.scale = this.kind === 'horse' ? 1 : (meta.bones[this.byName.head].pos[1] / 1.592);

    this.eyes = [];
    if (this.kind === 'human' && !opts.noEyes) {
      const head = this.bones[this.byName.head];
      const hp = meta.bones[this.byName.head].pos;
      for (const key of ['eyeL', 'eyeR']) {
        const e = makeEye(meta.eyeRadius, pal.iris, pal.skin, pal.bronze);
        e.group.position.set(meta[key][0] - hp[0], meta[key][1] - hp[1], meta[key][2] - hp[2]);
        head.add(e.group);
        this.eyes.push(e);
      }
    }
    this.qs = this.bones.map(() => new THREE.Quaternion());
    this.tmpQ = this.bones.map(() => new THREE.Quaternion());
    this.rootOff = new THREE.Vector3();
    this.tmpRoot = new THREE.Vector3();
    this.seed = opts.seed ?? 1.7;
    this.schedule = [{ clip: 'idle', at: -10, fade: 0.01, speed: 1, offset: 0 }];
  }

  play(clip, at, opts = {}) {
    this.schedule.push({ clip, at, fade: opts.fade ?? 0.45, speed: opts.speed ?? 1, offset: opts.offset ?? 0 });
    this.schedule.sort((a, b) => a.at - b.at);
    return this;
  }

  attach(boneName, obj, pos = [0, 0, 0], rot = [0, 0, 0]) {
    const b = this.bones[this.byName[boneName]];
    obj.position.fromArray(pos);
    obj.rotation.set(rot[0], rot[1], rot[2]);
    b.add(obj);
    return obj;
  }

  bone(name) { return this.bones[this.byName[name]]; }

  update(t, look = null) {
    let first = true;
    for (const s of this.schedule) {
      if (t < s.at) continue;
      const lt = (t - s.at) * s.speed + s.offset;
      sampleClip(this.set, s.clip, lt, this.tmpQ, this.tmpRoot);
      const w = first ? 1 : smooth((t - s.at) / s.fade);
      if (first) {
        for (let b = 0; b < this.qs.length; b++) this.qs[b].copy(this.tmpQ[b]);
        this.rootOff.copy(this.tmpRoot);
        first = false;
      } else {
        for (let b = 0; b < this.qs.length; b++) this.qs[b].slerp(this.tmpQ[b], w);
        this.rootOff.lerp(this.tmpRoot, w);
      }
    }
    for (let b = 0; b < this.bones.length; b++) this.bones[b].quaternion.copy(this.qs[b]);
    this.bones[0].position.copy(this.rest[0]).addScaledVector(this.rootOff, this.scale);

    if (look && this.kind === 'human') {
      const e = new THREE.Euler((look.pitch || 0) * 0.55, (look.yaw || 0) * 0.55, look.roll || 0, 'YXZ');
      this.bone('head').quaternion.premultiply(new THREE.Quaternion().setFromEuler(e));
      this.bone('neck').quaternion.premultiply(
        new THREE.Quaternion().setFromEuler(new THREE.Euler((look.pitch || 0) * 0.35, (look.yaw || 0) * 0.35, 0, 'YXZ'))
      );
    }

    if (this.eyes.length) {
      const sx = 0.08 * Math.round(wob(t * 0.55, this.seed) * 2) / 2 + (look?.eyeYaw || 0);
      const sy = 0.04 * Math.round(wob(t * 0.42, this.seed + 3) * 2) / 2 + (look?.eyePitch || 0);
      let blink = 0;
      const period = 3.2 + (this.seed % 1.3);
      const ph = ((t + this.seed * 0.77) % period + period) % period;
      if (ph < 0.15) blink = Math.sin(ph / 0.15 * Math.PI);
      if (look?.close != null) blink = Math.max(blink, look.close);
      for (const e of this.eyes) {
        e.ball.rotation.set(sy, sx, 0);
        if (e.lid) {
          e.lid.visible = blink > 0.02;
          e.lid.rotation.x = -0.55 + blink * 2.10;
        }
      }
    }
  }
}
