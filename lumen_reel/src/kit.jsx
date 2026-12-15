// Lumen technical-world kit: dark studio void, emissive grid floor, glowing schematic lines/rings/panels,
// flow particles, data bars, plots. Plus Actor/Camera glue for the C++ 3D characters (chars.js, unmodified).
import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clock } from './clock.js';
import { Actor } from './chars.js';
import { clamp, spring, softBack, popInF, smooth, wob, rng, mix, easeOutBack } from './lib.js';
import { go } from './timeline.js';

export const CY = 0x39d7ff, AMBER = 0xffb43a, RED = 0xff3b30, GREEN = 0x4dff8a, GOLD = 0xffd27a, WHITE = 0xe8f6ff;

export function useLocal(fn, prio = 0) { useFrame(s => fn(clock.local, s), prio); }

export function hdr(color, k = 2.5, opacity = 1, additive = true) {
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(k), transparent: true, opacity,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
}

// ---------------- camera ----------------
export function Cam({ fn }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useLocal(t => {
    const c = fn(t);
    camera.position.fromArray(c.pos);
    camera.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0);
    camera.lookAt(v.fromArray(c.look));
    camera.fov = c.fov || 36;
    camera.aspect = size.width / size.height;
    camera.near = 0.05; camera.far = 400;
    camera.updateProjectionMatrix();
  }, -1);
  return null;
}
const lerp3 = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
// push-in on softBack from shot start + continuous handheld drift + optional extra beats [{t, pos, look, dur}]
export function camPath(from, to, { look, lookTo, dur = 2.2, fov = 34, fovTo, beats = [], drift = 0.018, shakeAt = [], roll = 0 } = {}) {
  return t => {
    let u = softBack(t / dur);
    let pos = lerp3(from, to, u), lk = lerp3(look, lookTo || look, u), f = mix(fov, fovTo ?? fov, u);
    for (const b of beats) {
      if (t < b.t - 1e-4) continue;
      const k = softBack((t - b.t) / (b.dur || 0.9) + 1 / 30 / (b.dur || 0.9));
      if (b.pos) pos = lerp3(pos, b.pos, k);
      if (b.look) lk = lerp3(lk, b.look, k);
      if (b.fov) f = mix(f, b.fov, k);
    }
    pos = [pos[0] + wob(t * 0.9, 1) * drift, pos[1] + wob(t * 0.8, 4) * drift * 0.7, pos[2] + wob(t * 0.7, 7) * drift];
    for (const s of shakeAt) {
      const q = (t - s) / 0.45;
      if (q >= -1e-4 && q < 1) { const a = 0.05 * (1 - q) * (1 - q); pos = [pos[0] + Math.sin(t * 61) * a, pos[1] + Math.sin(t * 47) * a, pos[2]]; }
    }
    return { pos, look: lk, fov: f, roll: roll + wob(t * 0.5, 2) * 0.004 };
  };
}

// ---------------- actors (existing C++ meshes) ----------------
export function useActor(mesh, palette, plays = [], opts) {
  return useMemo(() => {
    const a = new Actor(mesh, palette, opts);
    for (const [clip, at, o] of plays) a.play(clip, at <= 0 ? at : go(at), o || {});
    return a;
  }, []);
}
// pos/rotY may be functions of local time; enter = spring pop (scale + rise) at shot-local time
export function Act({ a, pos = [0, 0, 0], rotY = 0, look, scale = 1, attached = false }) {
  useLocal(t => {
    const p = typeof pos === 'function' ? pos(t) : pos;
    a.root.position.fromArray(p);
    a.root.rotation.y = typeof rotY === 'function' ? rotY(t) : rotY;
    const s = typeof scale === 'function' ? scale(t) : scale;
    a.root.scale.setScalar(Math.max(1e-4, s));
    a.update(t, look ? look(t) : null);
  }, -2);
  return attached ? null : <primitive object={a.root} />;
}

// ---------------- stage ----------------
const gridVS = `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const gridFS = `uniform vec3 col; uniform float t, fade, scale, pulse; uniform vec2 c0; varying vec3 vW;
float ln(float x, float w){ float d = abs(fract(x - .5) - .5) / fwidth(x); return 1. - min(d / w, 1.); }
void main(){
  vec2 p = vW.xz / scale;
  float g = max(ln(p.x, 1.1), ln(p.y, 1.1)) * .55 + max(ln(p.x / 5., 1.4), ln(p.y / 5., 1.4)) * .9;
  float r = length(vW.xz - c0);
  float f = exp(-r / fade);
  float wave = pulse > 0. ? smoothstep(1.2, 0., abs(r - pulse)) * 1.6 : 0.;
  gl_FragColor = vec4(col * g * (f * .9 + wave), 1.);
}`;
export function Grid({ color = CY, k = 1.2, fade = 9, scale = 0.5, y = 0.003, size = 120, center = [0, 0], pulse }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: gridVS, fragmentShader: gridFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { col: { value: new THREE.Color(color).multiplyScalar(k) }, t: { value: 0 }, fade: { value: fade }, scale: { value: scale }, pulse: { value: 0 }, c0: { value: new THREE.Vector2(...center) } },
    extensions: { derivatives: true },
  }), []);
  useLocal(t => { mat.uniforms.pulse.value = pulse ? pulse(t) : 0; });
  return <mesh rotation-x={-Math.PI / 2} position={[center[0], y, center[1]]} material={mat}><planeGeometry args={[size, size]} /></mesh>;
}

const voidFS = `uniform vec3 top, bot, glow; varying vec3 vP;
void main(){ vec3 d = normalize(vP); float h = d.y;
  vec3 c = mix(bot, top, smoothstep(-.1, .7, h));
  c += glow * exp(-abs(h - .02) * 9.) * .55;
  gl_FragColor = vec4(c, 1.); }`;
export function Stage({ bg = [0x061325, 0x010204], horizon = 0x0c3550, keyPos = [3.5, 7, 5], keyC = 0xfff1e2, keyI = 2.6,
  rim = CY, rimI = 2.4, rimPos = [-3, 3.5, -5], fill = 0x2a4a70, fillI = 0.35, grid = CY, gridK = 1.1, gridFade = 9,
  gridCenter = [0, 0], pulse, floor = 0x05080d, shadowBox = 7, target = [0, 0.9, 0], fog = [12, 60], env = 0.32 }) {
  const { scene, gl } = useThree();
  const voidMat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: voidFS,
    uniforms: { top: { value: new THREE.Color(bg[0]) }, bot: { value: new THREE.Color(bg[1]) }, glow: { value: new THREE.Color(horizon) } },
  }), []);
  useMemo(() => {
    if (!window.__envTex) {
      const pm = new THREE.PMREMGenerator(gl);
      window.__envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    }
    scene.environment = window.__envTex;
    scene.environmentIntensity = env;
    scene.background = new THREE.Color(bg[1]);
    scene.fog = new THREE.Fog(new THREE.Color(bg[1]), fog[0], fog[1]);
  }, []);
  const sun = useMemo(() => {
    const l = new THREE.DirectionalLight(keyC, keyI);
    l.position.fromArray(keyPos); l.target.position.fromArray(target);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera; c.left = c.bottom = -shadowBox; c.right = c.top = shadowBox; c.near = 0.5; c.far = 40;
    l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 4;
    return l;
  }, []);
  const rimL = useMemo(() => { const l = new THREE.DirectionalLight(rim, rimI); l.position.fromArray(rimPos); l.target.position.fromArray(target); return l; }, []);
  return (
    <>
      <mesh material={voidMat} renderOrder={-10}><sphereGeometry args={[300, 32, 16]} /></mesh>
      <hemisphereLight args={[fill, 0x020306, fillI]} />
      <primitive object={sun} /><primitive object={sun.target} />
      <primitive object={rimL} /><primitive object={rimL.target} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color={floor} roughness={0.42} metalness={0.35} />
      </mesh>
      <Grid color={grid} k={gridK} fade={gridFade} center={gridCenter} pulse={pulse} />
    </>
  );
}

// ---------------- glowing schematic primitives ----------------
function curveOf(pts, closed, tension = 0.0) {
  const v = pts.map(p => new THREE.Vector3(p[0], p[1], p[2]));
  return tension > 0 ? new THREE.CatmullRomCurve3(v, closed, 'catmullrom', tension) : new THREE.CatmullRomCurve3(v, closed, 'centripetal');
}
// A tube polyline that draws itself on a spring from local time t0 over dur.
export function GlowLine({ pts, color = CY, k = 2.6, r = 0.012, t0 = 0, dur = 0.9, closed = false, seg = 200, opacity = 1, off, fadeAt }) {
  const { geo, total, mat } = useMemo(() => {
    const geo = new THREE.TubeGeometry(curveOf(pts, closed), seg, r, 6, closed);
    return { geo, total: geo.index.count, mat: hdr(color, k, opacity) };
  }, []);
  useLocal(t => {
    const on = t < t0 - 1e-4 ? 0 : clamp(spring((t - t0) / dur + 1 / 30 / dur));
    geo.setDrawRange(0, Math.floor(on * seg) * 6 * 6);
    let o = opacity;
    if (fadeAt != null && t >= fadeAt) o *= Math.max(0, 1 - spring((t - fadeAt) / 0.6));
    mat.opacity = o * (off ? off(t) : 1);
  });
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}
// polyline helper: flat path on floor from 2D points [x,z]
export const flat = (pts2, y = 0.02) => pts2.map(([x, z]) => [x, y, z]);

export function Ring({ pos = [0, 0, 0], r = 1, tube = 0.015, color = CY, k = 2.5, t0 = 0, rot = [-Math.PI / 2, 0, 0], spin = 0, pulse = false, dur = 0.7 }) {
  const ref = useRef(); const mat = useMemo(() => hdr(color, k), []);
  useLocal(t => {
    const s = popInF(t, t0, dur);
    ref.current.scale.setScalar(Math.max(1e-4, s));
    ref.current.rotation.z = spin * t;
    mat.opacity = pulse ? 0.65 + 0.35 * Math.sin(t * 6) : 1;
  });
  return <mesh ref={ref} position={pos} rotation={rot} material={mat}><torusGeometry args={[r, tube, 8, 128]} /></mesh>;
}

// rectangular holo panel: glowing frame + faint fill, spring pop
export function Panel({ pos, w = 1, h = 0.6, rot = [0, 0, 0], color = CY, t0 = 0, fill = 0.07, k = 2.4, children, out }) {
  const ref = useRef();
  const { frame, fillMat } = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2);
    const hole = new THREE.Path(); const b = 0.012;
    hole.moveTo(-w / 2 + b, -h / 2 + b); hole.lineTo(w / 2 - b, -h / 2 + b); hole.lineTo(w / 2 - b, h / 2 - b); hole.lineTo(-w / 2 + b, h / 2 - b); hole.lineTo(-w / 2 + b, -h / 2 + b);
    s.holes.push(hole);
    return { frame: new THREE.ShapeGeometry(s), fillMat: hdr(color, 0.6, fill) };
  }, []);
  const fm = useMemo(() => hdr(color, k), []);
  useLocal(t => {
    let s = popInF(t, t0, 0.6);
    if (out != null && t >= out) s *= Math.max(0, 1 - spring((t - out) / 0.5));
    ref.current.scale.set(Math.max(1e-4, s), Math.max(1e-4, Math.min(1.2, s * s)), 1);
  });
  return (
    <group ref={ref} position={pos} rotation={rot}>
      <mesh geometry={frame} material={fm} />
      <mesh material={fillMat}><planeGeometry args={[w, h]} /></mesh>
      {children}
    </group>
  );
}

// particles flowing along a curve (river / canal / scan)
export function Flow({ pts, count = 600, color = CY, k = 2.4, size = 0.05, speed = 0.25, spread = 0.25, t0 = 0, until = 1, y = 0.05, seed = 3, flatY = true, grow = 1.2 }) {
  const { geo, mat, curve, base } = useMemo(() => {
    const curve = curveOf(pts, false);
    const R = rng(seed);
    const base = Array.from({ length: count }, () => [R(), (R() - 0.5) * 2, (R() - 0.5) * 2, 0.6 + R() * 0.8]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const mat = new THREE.PointsMaterial({ color: new THREE.Color(color).multiplyScalar(k), size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true });
    return { geo, mat, curve, base };
  }, []);
  const tmp = useMemo(() => new THREE.Vector3(), []), tan = useMemo(() => new THREE.Vector3(), []);
  useLocal(t => {
    const a = geo.attributes.position.array;
    const reach = t < t0 - 1e-4 ? 0 : clamp(spring((t - t0) / grow + 1 / 30 / grow)) * until;
    for (let i = 0; i < count; i++) {
      const b = base[i];
      let u = (b[0] + t * speed * b[3]) % 1;
      if (u > reach) { a[i * 3 + 1] = -50; continue; }
      curve.getPointAt(u, tmp); curve.getTangentAt(u, tan);
      const nx = -tan.z, nz = tan.x;
      a[i * 3] = tmp.x + nx * b[1] * spread;
      a[i * 3 + 1] = flatY ? y + Math.abs(b[2]) * 0.04 : tmp.y + b[2] * spread;
      a[i * 3 + 2] = tmp.z + nz * b[1] * spread;
    }
    geo.attributes.position.needsUpdate = true;
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

// instanced field plots: dry -> green wave from origin at tGreen (local time); optional crack red
export function Plots({ nx = 8, nz = 8, cell = 0.7, gap = 0.08, center = [0, 0], dry = 0x6b4a2a, green = 0x3fae4a, tGreen = 1e9, origin = [0, 0], wave = 4, t0 = 0, h = 0.06, crack = 0 }) {
  const n = nx * nz;
  const { mesh, cells } = useMemo(() => {
    const g = new THREE.BoxGeometry(cell - gap, h, cell - gap);
    const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.0, emissive: new THREE.Color(0x000000), vertexColors: false });
    const mesh = new THREE.InstancedMesh(g, m, n);
    mesh.receiveShadow = true; mesh.castShadow = false;
    const cells = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = center[0] + (i - (nx - 1) / 2) * cell, z = center[1] + (j - (nz - 1) / 2) * cell;
      cells.push([x, z, Math.hypot(x - origin[0], z - origin[1])]);
    }
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    return { mesh, cells };
  }, []);
  const M = useMemo(() => new THREE.Matrix4(), []), C = useMemo(() => new THREE.Color(), []);
  const cd = useMemo(() => new THREE.Color(dry), []), cg = useMemo(() => new THREE.Color(green), []);
  useLocal(t => {
    for (let i = 0; i < n; i++) {
      const [x, z, d] = cells[i];
      const ap = popInF(t, t0 + d * 0.04, 0.6);
      const gu = clamp(spring((t - tGreen - d / wave) / 0.6));
      const hh = 1 + gu * 2.5 * (0.8 + 0.2 * Math.sin(i * 1.7));
      M.makeScale(Math.max(1e-3, ap), hh * Math.max(1e-3, ap), Math.max(1e-3, ap)); M.setPosition(x, (h * hh) / 2, z);
      mesh.setMatrixAt(i, M);
      C.copy(cd).lerp(cg, gu);
      if (crack > 0) C.lerp(new THREE.Color(0x3a1a10), crack * (1 - gu));
      mesh.setColorAt(i, C);
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}

// rising data bars (counter, budget, crowd count)
export function Bars({ n = 8, pos = [0, 0, 0], w = 0.12, gap = 0.06, heights, color = CY, k = 2, t0 = 0, stagger = 0.06, rotY = 0, drain }) {
  const ref = useRef();
  const { mesh } = useMemo(() => {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(w, 1, w), hdr(color, k, 0.9, false), n);
    return { mesh };
  }, []);
  const M = useMemo(() => new THREE.Matrix4(), []);
  useLocal(t => {
    for (let i = 0; i < n; i++) {
      let s = popInF(t, t0 + i * stagger, 0.7);
      if (drain) s *= drain(t, i);
      const hh = Math.max(1e-3, heights[i] * s);
      M.makeScale(1, hh, 1); M.setPosition((i - (n - 1) / 2) * (w + gap), hh / 2, 0);
      mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <group ref={ref} position={pos} rotation-y={rotY}><primitive object={mesh} /></group>;
}

// map pin: glowing cone + ring, drops with spring
export function Pin({ pos = [0, 0, 0], color = AMBER, t0 = 0, h = 0.6 }) {
  const ref = useRef(); const m = useMemo(() => hdr(color, 3, 1, false), []);
  useLocal(t => {
    const s = popInF(t, t0, 0.65);
    ref.current.position.set(pos[0], pos[1] + (1 - s) * 1.2, pos[2]);
    ref.current.scale.setScalar(Math.max(1e-4, s));
    ref.current.rotation.y = t * 1.6;
  });
  return (
    <>
      <group ref={ref}>
        <mesh position={[0, h * 0.5, 0]} rotation-x={Math.PI} material={m}><coneGeometry args={[h * 0.18, h * 0.7, 4]} /></mesh>
        <mesh position={[0, h * 0.95, 0]} material={m}><octahedronGeometry args={[h * 0.16]} /></mesh>
      </group>
      <Ring pos={[pos[0], pos[1] + 0.02, pos[2]]} r={h * 0.5} color={color} t0={t0 + 0.12} pulse />
    </>
  );
}

// thin glowing box outline (glass case / blueprint block)
export function BoxEdges({ pos = [0, 0, 0], size = [1, 1, 1], color = CY, k = 2.2, r = 0.008, t0 = 0, rotY = 0 }) {
  const ref = useRef();
  const geo = useMemo(() => {
    const [x, y, z] = size.map(s => s / 2);
    const P = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
    const E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    const gs = E.map(([a, b]) => {
      const A = new THREE.Vector3(...P[a]), B = new THREE.Vector3(...P[b]);
      const len = A.distanceTo(B), g = new THREE.CylinderGeometry(r, r, len, 5, 1);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
      g.applyQuaternion(q); const m = A.clone().add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return g;
    });
    return mergeG(gs);
  }, []);
  const m = useMemo(() => hdr(color, k), []);
  useLocal(t => { const s = popInF(t, t0, 0.6); ref.current.scale.setScalar(Math.max(1e-4, s)); });
  return <mesh ref={ref} geometry={geo} material={m} position={pos} rotation-y={rotY} />;
}
function mergeG(gs) {
  let n = 0, ni = 0; gs.forEach(g => { n += g.attributes.position.count; ni += g.index.count; });
  const pos = new Float32Array(n * 3), idx = new Uint32Array(ni); let o = 0, oi = 0;
  for (const g of gs) {
    pos.set(g.attributes.position.array, o * 3);
    for (let i = 0; i < g.index.count; i++) idx[oi + i] = g.index.array[i] + o;
    o += g.attributes.position.count; oi += g.index.count;
  }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setIndex(new THREE.BufferAttribute(idx, 1)); return r;
}

// PBR stone blocks wall (anicut / kallanai) — blocks drop in with spring, stagger by index
export function StoneWall({ pos = [0, 0, 0], len = 4, h = 0.5, d = 0.6, rows = 2, cols = 10, t0 = 0, stagger = 0.05, color = 0x8d8170, rotY = 0, curve = 0, drop = 1.5, built = 1 }) {
  const { mesh, cells } = useMemo(() => {
    const bw = len / cols, bh = h / rows;
    const g = new THREE.BoxGeometry(bw * 0.96, bh * 0.94, d);
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.02 });
    const mesh = new THREE.InstancedMesh(g, m, rows * cols);
    mesh.castShadow = true; mesh.receiveShadow = true;
    const R = rng(11);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(rows * cols * 3), 3);
    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const off = (r % 2) * bw * 0.5;
      const x = -len / 2 + bw * (c + 0.5) + off - (r % 2 ? bw * 0.25 : 0);
      const z = curve * Math.pow(x / (len / 2), 2);
      cells.push([x, bh * (r + 0.5), z, r * cols + c]);
      const v = 0.82 + R() * 0.3; mesh.setColorAt(r * cols + c, new THREE.Color(v, v * 0.98, v * 0.94));
    }
    return { mesh, cells };
  }, []);
  const M = useMemo(() => new THREE.Matrix4(), []), Q = useMemo(() => new THREE.Quaternion(), []), S = useMemo(() => new THREE.Vector3(), []), P = useMemo(() => new THREE.Vector3(), []);
  useLocal(t => {
    const n = cells.length;
    for (let i = 0; i < n; i++) {
      const [x, y, z, k] = cells[i];
      const show = k / n <= built + 1e-6;
      const s = show ? popInF(t, t0 + k * stagger, 0.55) : 0;
      P.set(x, y + (1 - Math.min(s, 1)) * drop, z); S.setScalar(Math.max(1e-4, Math.min(s, 1.08)));
      M.compose(P, Q, S); mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <group position={pos} rotation-y={rotY}><primitive object={mesh} /></group>;
}

// sand bed: instanced grains, gentle shimmer, golden highlight at t1
export function Sand({ pos = [0, 0, 0], w = 4, d = 1.6, depth = 0.6, count = 2200, t0 = 0, hot = 1e9, color = 0xc9a35a }) {
  const { mesh, pts } = useMemo(() => {
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.022, 0), new THREE.MeshStandardMaterial({ color, roughness: 0.9, emissive: new THREE.Color(0x000000) }), count);
    const R = rng(5); const pts = [];
    for (let i = 0; i < count; i++) pts.push([(R() - 0.5) * w, -R() * depth, (R() - 0.5) * d, R()]);
    return { mesh, pts };
  }, []);
  const M = useMemo(() => new THREE.Matrix4(), []);
  useLocal(t => {
    const s = popInF(t, t0, 0.7);
    for (let i = 0; i < count; i++) {
      const p = pts[i];
      M.makeScale(s, s, s); M.setPosition(p[0], p[1] + Math.sin(t * 3 + p[3] * 20) * 0.006, p[2]); mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
    const h = t >= hot - 1e-4 ? 0.5 + 0.5 * Math.sin((t - hot) * 9) : 0;
    mesh.material.emissive.setRGB(0.5 * h, 0.33 * h, 0.08 * h);
  });
  return <group position={pos}><primitive object={mesh} /></group>;
}

// shimmering animated wave lines (sea / water surface schematic)
export function Waves({ pos = [0, 0, 0], n = 6, len = 8, gapZ = 0.35, color = CY, k = 2, amp = 0.05, t0 = 0, speed = 2 }) {
  const lines = useMemo(() => Array.from({ length: n }, (_, i) => {
    const seg = 80, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(seg * 3), 3));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, toneMapped: false }));
    return { l, seg, i };
  }), []);
  useLocal(t => {
    const s = popInF(t, t0, 0.8);
    for (const { l, seg, i } of lines) {
      const a = l.geometry.attributes.position.array;
      for (let j = 0; j < seg; j++) {
        const x = (j / (seg - 1) - 0.5) * len * s;
        a[j * 3] = x; a[j * 3 + 1] = Math.sin(x * 2.4 + t * speed + i) * amp; a[j * 3 + 2] = i * gapZ;
      }
      l.geometry.attributes.position.needsUpdate = true;
      l.material.opacity = (1 - i / n) * s;
    }
  });
  return <group position={pos}>{lines.map(({ l }, i) => <primitive key={i} object={l} />)}</group>;
}

// spring pop group helper (props): scale from 0 at t0, optional exit
export function Pop({ t0 = 0, dur = 0.7, out, children, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, bob = 0, spin = 0 }) {
  const ref = useRef();
  useLocal(t => {
    let s = popInF(t, t0, dur);
    if (out != null && t >= out) s *= Math.max(0, 1 - spring((t - out) / 0.45));
    ref.current.scale.setScalar(Math.max(1e-4, s * scale));
    ref.current.position.set(pos[0], pos[1] + Math.sin(t * 2.2) * bob, pos[2]);
    ref.current.rotation.set(rot[0], rot[1] + spin * t, rot[2]);
  });
  return <group ref={ref}>{children}</group>;
}

// small diya flame with point light
export function Flame({ pos, t0 = 0, color = 0xffa23a }) {
  const ref = useRef(), L = useRef(); const m = useMemo(() => hdr(color, 4, 1, false), []);
  useLocal(t => {
    const s = popInF(t, t0, 0.5) * (1 + 0.12 * Math.sin(t * 23 + pos[0] * 9));
    ref.current.scale.set(Math.max(1e-4, s), Math.max(1e-4, s * 1.6), Math.max(1e-4, s));
    L.current.intensity = 0.6 * s;
  });
  return (
    <group position={pos}>
      <mesh position={[0, -0.03, 0]}><cylinderGeometry args={[0.05, 0.035, 0.04, 16]} /><meshStandardMaterial color={0x9b5a2a} roughness={0.6} /></mesh>
      <mesh ref={ref} material={m}><sphereGeometry args={[0.022, 12, 8]} /></mesh>
      <pointLight ref={L} color={color} distance={1.6} decay={2} />
    </group>
  );
}

export { spring, softBack, popInF, clamp, smooth, wob, rng, mix, easeOutBack };
