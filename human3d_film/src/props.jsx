// Shared React Three Fiber building blocks: actors, camera, lighting, 3D titles and props.
import React, { useMemo, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clock } from './clock.js';
import { Actor } from './chars.js';
import { clamp, spring, popIn, rng, wob, softBack } from './lib.js';
import { waterNormal } from './textures.js';

export const FONTS = {};
export async function initFonts() {
  const L = new FontLoader();
  for (const n of ['helvetiker_bold', 'optimer_bold']) FONTS[n] = L.parse(await (await fetch(`/assets/fonts/${n}.typeface.json`)).json());
}

// ---------------------------------------------------------------- frame hook (shot-local time)
export function useLocal(fn, prio = 0) { useFrame((state) => fn(clock.local, state), prio); }

// camera driven by a function of shot-local time -> {pos:[...], look:[...], fov, roll}
export function Cam({ fn }) {
  const { camera, size } = useThree();
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useLocal((t) => {
    const c = fn(t);
    camera.position.fromArray(c.pos);
    tmp.fromArray(c.look);
    camera.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0);
    camera.lookAt(tmp);
    if (c.fov) camera.fov = c.fov;
    camera.aspect = size.width / size.height;
    camera.near = c.near || 0.05; camera.far = c.far || 600;
    camera.updateProjectionMatrix();
  }, -1);
  return null;
}
// camera shake helper
export const shake = (t, t0, amp = 0.04, dur = 0.5) => { const u = (t - t0) / dur; if (u < 0 || u > 1) return [0, 0, 0]; const k = amp * (1 - u) * (1 - u); return [Math.sin(t * 61) * k, Math.sin(t * 47 + 1) * k, Math.sin(t * 53 + 2) * k * 0.5]; };

// ---------------------------------------------------------------- actor
export function useActor(mesh, palette, setup, opts) {
  return useMemo(() => { const a = new Actor(mesh, palette, opts); setup && setup(a); return a; }, []);
}
export function ActorNode({ actor, pos = [0, 0, 0], rotY = 0, update, attached = false }) {
  useLocal((t) => {
    if (!attached) { actor.root.position.fromArray(pos); actor.root.rotation.y = rotY; }
    const look = update ? update(t, actor) : null;
    actor.update(t, look || null);
  }, -2);
  return attached ? null : <primitive object={actor.root} />;
}

// ---------------------------------------------------------------- environment / lighting
export function Env({ kind = 'room', intensity = 1, sky, bg }) {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    let tex;
    if (kind === 'sky') {
      const s = new Sky(); s.scale.setScalar(1000);
      const u = s.material.uniforms;
      u.turbidity.value = sky?.turbidity ?? 6; u.rayleigh.value = sky?.rayleigh ?? 1.6; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.8;
      const el = THREE.MathUtils.degToRad(sky?.elevation ?? 35), az = THREE.MathUtils.degToRad(sky?.azimuth ?? 140);
      u.sunPosition.value.setFromSphericalCoords(1, Math.PI / 2 - el, az);
      const sc = new THREE.Scene(); sc.add(s);
      tex = pm.fromScene(sc, 0, 0.1, 1100).texture;
    } else {
      tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    }
    scene.environment = tex; scene.environmentIntensity = kind === 'sky' ? intensity * 0.28 : intensity;
    if (bg !== undefined) scene.background = bg === 'env' ? tex : new THREE.Color(bg);
    scene.backgroundIntensity = kind === 'sky' ? 0.13 : 1;
    return () => { scene.environment = null; scene.background = null; tex.dispose(); pm.dispose(); };
  }, []);
  return null;
}
export function SkyDome({ elevation = 35, azimuth = 140, turbidity = 6, rayleigh = 1.6 }) {
  const s = useMemo(() => {
    const s = new Sky(); s.scale.setScalar(900);
    const u = s.material.uniforms;
    u.turbidity.value = turbidity; u.rayleigh.value = rayleigh; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.8;
    u.sunPosition.value.setFromSphericalCoords(1, Math.PI / 2 - THREE.MathUtils.degToRad(elevation), THREE.MathUtils.degToRad(azimuth));
    return s;
  }, []);
  return <primitive object={s} />;
}
export function Sun({ pos = [8, 14, 6], color = 0xfff1dc, intensity = 3, target = [0, 0, 0], size = 8, mapSize = 2048, bias = -0.0004, normalBias = 0.02 }) {
  const ref = useRef();
  const tgt = useMemo(() => { const o = new THREE.Object3D(); o.position.fromArray(target); return o; }, []);
  useLayoutEffect(() => {
    const l = ref.current; l.target = tgt;
    const c = l.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 0.5; c.far = 80; c.updateProjectionMatrix();
    l.shadow.mapSize.set(mapSize, mapSize); l.shadow.bias = bias; l.shadow.normalBias = normalBias; l.shadow.radius = 4;
  }, []);
  return (<>
    <primitive object={tgt} />
    <directionalLight ref={ref} position={pos} color={color} intensity={intensity} castShadow />
  </>);
}

export function Spot({ pos, target, intensity = 4, angle = 0.45, penumbra = 0.6, distance = 8, color = 0xffffff, fn }) {
  const l = useMemo(() => { const s = new THREE.SpotLight(color, intensity, distance, angle, penumbra, 1.2); s.position.fromArray(pos); s.target.position.fromArray(target); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0005; return s; }, []);
  useLocal((t) => { if (fn) l.intensity = fn(t); });
  return (<><primitive object={l} /><primitive object={l.target} /></>);
}

// ---------------------------------------------------------------- 3D title text that springs in
export function makeText(str, { size = 0.5, depth = 0.12, font = 'helvetiker_bold', bevel = 0.012, center = true } = {}) {
  const g = new TextGeometry(str, { font: FONTS[font], size, depth, curveSegments: 6, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 3 });
  g.computeBoundingBox();
  if (center) { const b = g.boundingBox; g.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, -(b.max.z + b.min.z) / 2); }
  g.computeVertexNormals();
  return g;
}
// title: pops in at t0 with a spring (scale + rise), optional exit at t1
export function Title3D({ text, t0, t1 = 1e9, pos = [0, 0, 0], rot = [0, 0, 0], size = 0.5, depth = 0.12, color = 0xf4e9d2, metal = 0.1, rough = 0.45, font, emissive = 0x000000, from = [0, -0.6, 0], drop = false }) {
  const mesh = useMemo(() => {
    const m = new THREE.Mesh(makeText(text, { size, depth, font }), new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: rough, clearcoat: 0.3, emissive, emissiveIntensity: 0.6 }));
    m.castShadow = true; m.receiveShadow = true; return m;
  }, []);
  useLocal((t) => {
    const k = popIn(t, t0, 0.75);
    const out = t > t1 ? clamp(1 - (t - t1) / 0.3) : 1;
    const s = Math.max(0.0001, k * out);
    mesh.scale.set(s, drop ? Math.max(0.0001, s * (1 + 0.25 * Math.sin(Math.min(1, (t - t0) / 0.5) * Math.PI) * (1 - Math.min(1, (t - t0) / 0.5)))) : s, s);
    mesh.position.set(pos[0] + from[0] * (1 - k), pos[1] + from[1] * (1 - k), pos[2] + from[2] * (1 - k));
    mesh.rotation.set(rot[0], rot[1] + (1 - k) * 0.5, rot[2]);
    mesh.visible = t >= t0 && out > 0;
  });
  return <primitive object={mesh} />;
}

// ---------------------------------------------------------------- props
export function Diya({ pos = [0, 0, 0], scale = 1, lit = 0, light = true }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const brass = new THREE.MeshPhysicalMaterial({ color: 0xc8962e, metalness: 0.9, roughness: 0.28 });
    const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new THREE.Vector2(0.03 + 0.05 * Math.sin(u * Math.PI * 0.9), u * 0.035)); }
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), brass); bowl.castShadow = true; grp.add(bowl);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.08, 24), brass); stem.position.y = -0.04; grp.add(stem);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.012, 32), brass); base.position.y = -0.085; grp.add(base);
    const oil = new THREE.Mesh(new THREE.CircleGeometry(0.06, 24), new THREE.MeshPhysicalMaterial({ color: 0x5a3a08, roughness: 0.1, metalness: 0.2 })); oil.rotation.x = -Math.PI / 2; oil.position.y = 0.03; grp.add(oil);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }));
    fl.scale.set(1, 2.4, 1); fl.position.set(0.05, 0.065, 0); grp.add(fl);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); core.scale.set(1, 2, 1); fl.add(core);
    const pl = new THREE.PointLight(0xffa850, 0, 3.5, 1.6); pl.position.set(0.05, 0.1, 0); pl.castShadow = false; grp.add(pl);
    grp.userData = { fl, pl };
    return grp;
  }, []);
  useLocal((t) => {
    const k = typeof lit === 'function' ? lit(t) : lit;
    const f = 1 + 0.12 * Math.sin(t * 23) + 0.08 * Math.sin(t * 37 + 1);
    g.userData.fl.scale.set(k * f, 2.4 * k * (2 - f), k * f);
    g.userData.fl.visible = k > 0.01;
    g.userData.pl.intensity = light ? 1.6 * k * f : 0;
    g.position.fromArray(pos); g.scale.setScalar(scale);
  });
  return <primitive object={g} />;
}

// marigold + jasmine garland hanging as a catenary between two points
export function garlandGeometry(span = 0.6, sag = 0.35, n = 46, r = 0.022) {
  const geos = []; const rr = rng(3);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), x = (u - 0.5) * span, y = -sag * (1 - Math.pow(2 * u - 1, 2));
    const s = new THREE.IcosahedronGeometry(r * (0.85 + rr() * 0.3), 1);
    const col = new THREE.Color(i % 6 === 5 ? 0xf6f1e4 : (i % 2 ? 0xf29a12 : 0xf5b820));
    const c = new Float32Array(s.attributes.position.count * 3); for (let k = 0; k < c.length; k += 3) { c[k] = col.r; c[k + 1] = col.g; c[k + 2] = col.b; }
    s.setAttribute('color', new THREE.BufferAttribute(c, 3));
    s.translate(x, y, 0); geos.push(s);
  }
  return mergeGeometries(geos);
}
export const marigoldMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });

// picture frame with a texture
export function PictureFrame({ tex, w = 0.5, h = 0.62, depth = 0.04, frame = 0.05, pos = [0, 0, 0], rot = [0, 0, 0], gold = true, material }) {
  const g = useMemo(() => {
    const grp = new THREE.Group();
    const fm = new THREE.MeshPhysicalMaterial({ color: gold ? 0xc99a3a : 0x4a2c18, metalness: gold ? 0.85 : 0.1, roughness: gold ? 0.3 : 0.6, clearcoat: 0.4 });
    const parts = [[w + frame * 2, frame, 0, (h + frame) / 2], [w + frame * 2, frame, 0, -(h + frame) / 2], [frame, h, -(w + frame) / 2, 0], [frame, h, (w + frame) / 2, 0]];
    for (const [pw, ph, x, y] of parts) { const m = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, depth), fm); m.position.set(x, y, 0); m.castShadow = true; grp.add(m); }
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material || new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
    pic.position.z = -depth * 0.2; grp.add(pic);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.08, clearcoat: 1 }));
    glass.position.z = depth * 0.1; grp.add(glass);
    grp.position.fromArray(pos); grp.rotation.set(...rot);
    return grp;
  }, []);
  return <primitive object={g} />;
}

// render an actor into a texture (for portraits / photos), sepia graded in the picture shader
export function usePortrait(actor, { w = 512, h = 640, camPos = [0, 1.62, 0.75], look = [0, 1.6, 0], fov = 26, bg = 0x6b5a48, pose = 0.5 } = {}) {
  const { gl } = useThree();
  return useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace });
    const sc = new THREE.Scene(); sc.background = new THREE.Color(bg);
    const pm = new THREE.PMREMGenerator(gl); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.5;
    const key = new THREE.DirectionalLight(0xfff0e0, 3.2); key.position.set(1.5, 2.6, 2.2); sc.add(key);
    const rim = new THREE.DirectionalLight(0xffe0c0, 2.0); rim.position.set(-2, 2, -1.5); sc.add(rim);
    sc.add(actor.root); actor.update(pose);
    const cam = new THREE.PerspectiveCamera(fov, w / h, 0.05, 20); cam.position.fromArray(camPos); cam.lookAt(...look);
    const prevTM = gl.toneMapping; gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.setRenderTarget(rt); gl.render(sc, cam); gl.setRenderTarget(null);
    gl.toneMapping = prevTM;
    sc.remove(actor.root);
    return rt.texture;
  }, []);
}
export function sepiaMaterial(tex, amount = 0.85) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, amt: { value: amount } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float amt; varying vec2 vUv;
      void main(){ vec3 c = texture2D(map, vUv).rgb; float l = dot(c, vec3(.299,.587,.114));
        vec3 s = vec3(l*1.07+0.05, l*0.92+0.03, l*0.72); c = mix(c, s, amt);
        vec2 d = vUv-0.5; c *= 1.0 - 0.7*smoothstep(0.25, 0.75, length(d*vec2(1.0,0.85)));
        gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0); }`,
  });
}

// palm tree (coconut) - trunk curve + fronds
export function palmGeometry(seed = 1, height = 7) {
  const r = rng(seed); const geos = [];
  const lean = (r() - 0.5) * 0.6;
  const curve = new THREE.CatmullRomCurve3([0, 0.33, 0.66, 1].map(u => new THREE.Vector3(lean * u * u * height * 0.3, u * height, 0)));
  const trunk = new THREE.TubeGeometry(curve, 24, 0.14, 8, false);
  const tc = new THREE.Color(0x7a6650);
  const paint = (g, c) => { const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  geos.push(paint(trunk, tc));
  const top = curve.getPoint(1);
  for (let i = 0; i < 14; i++) {
    const ang = i / 14 * Math.PI * 2 + r() * 0.3, droop = 0.4 + r() * 0.6, L = 2.2 + r() * 0.8;
    const pts = []; for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push(new THREE.Vector3(Math.cos(ang) * u * L, Math.sin(u * 1.2) * 0.6 - u * u * droop * 2.0, Math.sin(ang) * u * L)); }
    const c = new THREE.CatmullRomCurve3(pts);
    // frond as a flat ribbon
    const pos = [], idx = [];
    for (let k = 0; k <= 16; k++) {
      const u = k / 16, p = c.getPoint(u), tn = c.getTangent(u);
      const side = new THREE.Vector3().crossVectors(tn, new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(0.35 * Math.sin(u * Math.PI) + 0.03);
      pos.push(p.x - side.x, p.y - side.y - 0.08 * Math.sin(u * Math.PI), p.z - side.z, p.x + side.x, p.y + side.y - 0.08 * Math.sin(u * Math.PI), p.z + side.z);
      if (k < 16) { const b = k * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.computeVertexNormals();
    fg.translate(top.x, top.y, top.z);
    geos.push(paint(fg, new THREE.Color().setHSL(0.24 + r() * 0.04, 0.55, 0.22 + r() * 0.08)));
  }
  return mergeGeometries(geos.map(g => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); if (!n.attributes.normal) n.computeVertexNormals(); return n; }));
}
export const foliageMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });

// leafless, drought-dead tree
export function deadTreeGeometry(seed = 1, h = 3) {
  const r = rng(seed); const geos = [];
  const branch = (p, dir, len, rad, depth) => {
    const end = p.clone().addScaledVector(dir, len);
    const g = new THREE.CylinderGeometry(rad * 0.65, rad, len, 7); g.translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)); g.translate(p.x, p.y, p.z);
    geos.push(g);
    if (depth > 0) for (let i = 0; i < 2 + (r() < 0.4 ? 1 : 0); i++) {
      const d = dir.clone().add(new THREE.Vector3((r() - 0.5) * 1.4, r() * 0.4, (r() - 0.5) * 1.4)).normalize();
      branch(end, d, len * (0.55 + r() * 0.2), rad * 0.62, depth - 1);
    }
  };
  branch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), h * 0.42, 0.14, 4);
  return mergeGeometries(geos);
}

// animated water: physical material with two scrolling normal layers, optional flow direction
export function useWaterMaterial({ color = 0x3d6f73, rough = 0.06, scale = 6, flow = [0, 1], speed = 0.25, opacity = 1 } = {}) {
  const m = useMemo(() => {
    const n1 = waterNormal(17).clone(), n2 = waterNormal(29).clone();
    n1.needsUpdate = n2.needsUpdate = true;
    n1.repeat.set(scale, scale); n2.repeat.set(scale * 1.7, scale * 1.7);
    const mat = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0.0, normalMap: n1, normalScale: new THREE.Vector2(0.55, 0.55), clearcoat: 1, clearcoatRoughness: 0.04, clearcoatNormalMap: n2, clearcoatNormalScale: new THREE.Vector2(0.4, 0.4), transparent: opacity < 1, opacity, ior: 1.33, reflectivity: 0.5, envMapIntensity: 0.7 });
    mat.userData = { n1, n2 };
    return mat;
  }, []);
  useLocal((t) => {
    const { n1, n2 } = m.userData;
    n1.offset.set(flow[0] * t * speed * 0.1, flow[1] * t * speed * 0.1);
    n2.offset.set(-flow[1] * t * speed * 0.05 + flow[0] * t * speed * 0.16, flow[1] * t * speed * 0.16);
  });
  return m;
}

// floating dust / sand motes (instanced quads)
export function Motes({ count = 200, box = [6, 3, 6], center = [0, 1.5, 0], color = 0xfff0d0, size = 0.012, drift = [0.05, 0.02, 0], opacity = 0.6, seed = 4 }) {
  const mesh = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(size, 0);
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const im = new THREE.InstancedMesh(g, m, count);
    const r = rng(seed); im.userData.p = Array.from({ length: count }, () => [r(), r(), r(), r() * 6]);
    im.frustumCulled = false;
    return im;
  }, []);
  const M = useMemo(() => new THREE.Matrix4(), []);
  useLocal((t) => {
    mesh.userData.p.forEach((p, i) => {
      const x = center[0] + ((p[0] + drift[0] * t / box[0]) % 1 - 0.5) * box[0] + 0.05 * Math.sin(t + p[3]);
      const y = center[1] + ((p[1] + drift[1] * t / box[1]) % 1 - 0.5) * box[1] + 0.04 * Math.sin(t * 1.3 + p[3]);
      const z = center[2] + ((p[2] + drift[2] * t / box[2]) % 1 - 0.5) * box[2];
      M.makeTranslation(x, y, z); mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}
export { spring, popIn, softBack, wob };
