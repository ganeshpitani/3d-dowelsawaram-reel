// Stylized 3D micro-diorama: a cutaway Godavari village house on a floating earth block, in a dark gradient void.
// Matte clay / beveled geometry (roughness 0.5-0.7, metalness ~0.1), three-point studio light + volumetric accents.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { rng, clamp, popIn, spring, vnoise, lerp } from './lib.js';

// ---------- clay surface micro-texture (shared bump) ----------
function noiseTex(size = 256, seed = 7, scale = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const R = rng(seed); const img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const v = 128 + (R() - 0.5) * 60; img.data.set([v, v, v, 255], i * 4); }
  g.putImageData(img, 0, 0);
  for (let k = 0; k < 220 * scale; k++) { // soft thumb-press blotches
    const x = R() * size, y = R() * size, r = 4 + R() * 18, gr = g.createRadialGradient(x, y, 0, x, y, r);
    const a = R() < .5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.10)'; gr.addColorStop(0, a); gr.addColorStop(1, 'rgba(128,128,128,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
let BUMP;
const MATS = {};
export function clay(color, o = {}) {
  const key = color + JSON.stringify(o); if (MATS[key]) return MATS[key];
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.62, metalness: o.m ?? 0.1, bumpMap: o.nobump ? null : BUMP, bumpScale: o.bump ?? 0.6,
    emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: !!o.op, opacity: o.op ?? 1, side: o.side ?? THREE.FrontSide, flatShading: !!o.flat });
  return (MATS[key] = m);
}
const RB = (w, h, d, r = 0.03, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
function box(parent, w, h, d, x, y, z, mat, r = 0.03, shadow = true) {
  const m = new THREE.Mesh(RB(w, h, d, r), mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
function pivotGroup(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

// ---------- void backdrop: dark radial gradient + slow atmospheric haze ----------
function makeVoid() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uCool: { value: 0 }, uGlow: { value: 1 } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vP; uniform float uTime, uCool, uGlow;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
      void main(){
        float up = vP.y;
        vec3 warmTop = vec3(.030,.026,.034), warmMid = vec3(.085,.060,.050);
        vec3 coolTop = vec3(.012,.020,.040), coolMid = vec3(.030,.055,.090);
        vec3 top = mix(warmTop, coolTop, uCool), mid = mix(warmMid, coolMid, uCool);
        vec3 c = mix(mid, top, smoothstep(-.05, .65, up));
        c = mix(c, vec3(.006,.005,.008), smoothstep(-.05,-.6, up));
        float az = atan(vP.x, vP.z);
        float haze = n(vec2(az*3. + uTime*.03, up*4.)) * n(vec2(az*7. - uTime*.05, up*9. + 3.));
        c += mid * haze * .55 * smoothstep(.5, -.1, abs(up-.08));
        gl_FragColor = vec4(c * uGlow, 1.);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), mat); m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

// ---------- volumetric light shaft (additive, soft-edged cone) ----------
function shaft(len, r0, r1, color, op) {
  const g = new THREE.CylinderGeometry(r0, r1, len, 32, 12, true); g.translate(0, -len / 2, 0);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOp: { value: op }, uLen: { value: len }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vY = position.y; vec4 mv = modelViewMatrix*vec4(position,1.);
      vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; varying float vY; uniform vec3 uColor; uniform float uOp, uLen, uTime;
      void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float along = clamp(-vY/uLen, 0., 1.);
        float fade = smoothstep(0., .12, along) * (1. - smoothstep(.55, 1., along));
        float flick = .85 + .15*sin(vY*9. + uTime*1.3);
        gl_FragColor = vec4(uColor * edge * fade * uOp * flick, 1.); }`,
  });
  return new THREE.Mesh(g, m);
}

// ---------- animated water surface ----------
function waterMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uKey: { value: new THREE.Vector3(1, 1, 1) }, uCool: { value: 0 } }]),
    vertexShader: `#include <fog_pars_vertex>
      varying vec3 vW; varying vec3 vV; uniform float uTime; void main(){ vec3 p = position; vec4 w = modelMatrix*vec4(p,1.);
      w.y += .012*sin(w.x*6.+uTime*1.7) + .008*sin(w.z*9.-uTime*2.3); vW = w.xyz; vec4 mvPosition = viewMatrix*w; vV = normalize(cameraPosition - w.xyz);
      gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `#include <fog_pars_fragment>
      varying vec3 vW; varying vec3 vV; uniform float uTime, uCool; uniform vec3 uKey;
      void main(){ vec2 q = vW.xz;
        vec3 n = normalize(vec3(.08*sin(q.x*7.+uTime*1.6)+.05*sin(q.y*13.-uTime*2.1+q.x*3.), 1., .07*cos(q.y*8.-uTime*1.3)+.04*cos(q.x*15.+uTime*2.7)));
        float fr = pow(1.-max(dot(n, normalize(vV)),0.), 3.);
        vec3 deep = mix(vec3(.05,.20,.22), vec3(.04,.14,.24), uCool), sky = mix(vec3(.95,.70,.45), vec3(.55,.75,1.), uCool);
        vec3 h = normalize(normalize(uKey) + normalize(vV)); float sp = pow(max(dot(n,h),0.), 140.) * 2.2;
        vec3 c = mix(deep, sky*.55, fr) + sky*sp; gl_FragColor = vec4(c, .82 + .15*fr);
        #include <fog_fragment>
      }`,
  });
}

// ---------- the diorama ----------
export function buildWorld(renderer, scene) {
  BUMP = noiseTex(256, 11); BUMP.repeat.set(3, 3);
  const W = { anim: [] };
  scene.background = null;
  W.void = makeVoid(); scene.add(W.void);
  scene.fog = new THREE.FogExp2(0x120d0c, 0.018);

  const root = new THREE.Group(); scene.add(root); W.root = root;
  const C = {
    plinth: 0xb9a184, laterite: 0xa4553a, soil: 0x4a3226, rock: 0x3a3634, wall: 0xd6bf9c, wallIn: 0xd9b98f, lime: 0xf1e7d3,
    ochre: 0xc8873e, teak: 0x6a4126, teakD: 0x47291a, tile: 0xb4643f, tileD: 0x95492c, roof: 0xa8492b, brass: 0xc9973c,
    leaf: 0x4f7a34, leafD: 0x355a26, trunk: 0x7a5a3e, earth: 0x9c7a55, kolam: 0xf6f1e6, red: 0xa82424, marigold: 0xf29a1c,
  };

  // ===== earth block with exposed strata (cutaway) =====
  const block = pivotGroup(root, 0, 0, 0); W.block = block;
  const X0 = -2.0, X1 = 2.0, Z0 = -2.0, Z1 = 2.9;
  const bw = X1 - X0, bd = Z1 - Z0, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  box(block, bw, 0.16, bd - 1.05, cx, -0.08, cz - 0.525, clay(C.plinth, { r: 0.7 }), 0.035);
  box(block, bw - 0.03, 0.42, 3.88, cx, -0.37, -0.06, clay(C.laterite, { r: 0.68, bump: 1.2 }), 0.04);
  box(block, bw - 0.07, 0.45, bd - 0.07, cx, -0.80, cz, clay(C.soil, { r: 0.7, bump: 1.4 }), 0.05);
  box(block, bw - 0.14, 0.24, bd - 0.14, cx, -1.13, cz, clay(C.rock, { r: 0.6, bump: 1.8 }), 0.06);
  { // pebbles + roots poking out of the cut faces
    const R = rng(3), peb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), clay(0x5e554c, { r: 0.6, flat: true }), 40);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < 40; i++) {
      const side = R() < 0.55; const y = -0.62 - R() * 0.6, sc = 0.025 + R() * 0.05;
      p.set(side ? X1 - 0.01 : X0 + R() * bw, y, side ? Z0 + R() * bd : Z1 - 0.01);
      q.setFromEuler(new THREE.Euler(R() * 3, R() * 3, R() * 3)); s.set(sc, sc * 0.75, sc); m4.compose(p, q, s); peb.setMatrixAt(i, m4);
    }
    peb.castShadow = false; peb.receiveShadow = true; block.add(peb);
  }
  // courtyard packed earth & step
  box(block, bw, 0.12, 0.85, cx, -0.06, 1.4, clay(C.earth, { r: 0.7, bump: 1 }), 0.03);
  // river cutaway: bed + water volume with visible cut face
  box(block, bw - 0.08, 0.04, 0.95, cx, -0.565, 2.38, clay(0x5c4a3a, { r: 0.7 }), 0.015);
  { const steps = [[-0.14, 1.86], [-0.30, 1.98], [-0.46, 2.10]]; // ghat steps into the river
    steps.forEach(([y, z]) => box(block, 1.1, 0.16, 0.16, -1.2, y, z, clay(0xc9b79c, { r: 0.65 }), 0.025)); }
  const water = new THREE.Group(); block.add(water); W.water = water;
  const wm = waterMat(); W.waterMat = wm;
  const wsurf = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.04, 0.95, 80, 24), wm); wsurf.rotation.x = -Math.PI / 2; wsurf.position.set(cx, -0.16, 2.38); water.add(wsurf);
  const vol = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.09, 0.38, 0.93), new THREE.MeshPhysicalMaterial({ color: 0x1f6f78, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false }));
  vol.position.set(cx, -0.355, 2.38); water.add(vol);
  // country boat on the river
  { const boat = pivotGroup(block, 0.9, -0.16, 2.42); W.boat = boat;
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), clay(0x5a3a24, { r: 0.6, side: THREE.DoubleSide }));
    hull.scale.set(0.62, 0.13, 0.17); hull.castShadow = true; boat.add(hull);
    box(boat, 0.9, 0.02, 0.2, 0, 0.0, 0, clay(0x7a5232), 0.008);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.1, 6), clay(0x8a6a48)); pole.position.set(0.3, 0.35, 0.05); pole.rotation.z = 0.45; boat.add(pole);
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 16, 1, true, 0, Math.PI), clay(0xa0763e, { side: THREE.DoubleSide }));
    canopy.rotation.z = Math.PI / 2; canopy.position.set(-0.12, 0.02, 0); canopy.castShadow = true; boat.add(canopy); }

  // ===== house shell: back wall + left wall, open front/right (cutaway) =====
  const house = pivotGroup(root, 0, 0, 0); W.house = house;
  const walls = []; W.walls = walls;
  const wallMat = clay(C.wall, { r: 0.66, bump: 0.9 }), dado = clay(C.ochre, { r: 0.62 }), limeMat = clay(C.lime, { r: 0.6 });
  // back wall with stepped broken top on the right end (cut-away silhouette)
  const backSegs = [[-2.0, 0.9, 2.75], [0.9, 1.45, 2.45], [1.45, 1.75, 2.05], [1.75, 2.0, 1.5]];
  for (const [a, b, h] of backSegs) { const g = pivotGroup(house, (a + b) / 2, 0, -1.9); box(g, b - a, h, 0.2, 0, h / 2, 0, wallMat, 0.03); walls.push(g); }
  box(house, 3.96, 0.55, 0.02, 0, 0.275, -1.795, dado, 0.008, false);
  box(house, 3.96, 0.04, 0.03, 0, 0.57, -1.79, limeMat, 0.01, false);
  // left wall with window opening z[-1.25,-0.45] y[1.05,1.8]
  const L = [[-2.0, -1.25, 0, 2.75], [-0.45, 0.85, 0, 2.6], [-1.25, -0.45, 0, 1.05], [-1.25, -0.45, 1.8, 2.75]];
  for (const [a, b, y0, y1] of L) { const g = pivotGroup(house, -1.9, y0, (a + b) / 2); box(g, 0.2, y1 - y0, b - a, 0, (y1 - y0) / 2, 0, wallMat, 0.03); walls.push(g); }
  box(house, 0.02, 0.55, 2.8, -1.795, 0.275, -0.6, dado, 0.008, false);
  { // window bars + sill
    box(house, 0.3, 0.06, 0.9, -1.88, 1.04, -0.85, clay(C.teak), 0.015);
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.75, 8), clay(C.teakD, { r: 0.5 })); b.position.set(-1.9, 1.425, -1.15 + i * 0.16); b.castShadow = true; house.add(b); }
  }
  // roof eave: teak beam + Mangalore tile rows over the back wall
  const roof = pivotGroup(house, 0, 2.75, -1.9); W.roof = roof;
  box(roof, 2.9, 0.12, 0.16, -0.55, 0.05, 0.12, clay(C.teak, { r: 0.55 }), 0.02);
  { const tileGeo = RB(0.24, 0.035, 0.3, 0.012); const n = 11 * 3; const tm = new THREE.InstancedMesh(tileGeo, clay(C.roof, { r: 0.6 }), n);
    const m4 = new THREE.Matrix4(), R = rng(9), col = new THREE.Color(); let k = 0;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 11; i++) {
      m4.makeRotationX(-0.42); m4.setPosition(-1.85 + i * 0.25 + (row % 2) * 0.12, 0.17 + row * 0.1, -0.1 + row * 0.22 - 0.2);
      tm.setMatrixAt(k, m4); tm.setColorAt(k++, col.set(C.roof).offsetHSL(0, 0, (R() - 0.5) * 0.08));
    }
    tm.castShadow = true; tm.receiveShadow = true; roof.add(tm); }
  // terracotta floor tiles (interior)
  { const geo = RB(0.37, 0.04, 0.37, 0.012); const nx = 10, nz = 7; const tm = new THREE.InstancedMesh(geo, clay(0xffffff, { r: 0.55, m: 0.08, bump: 0.4 }), nx * nz);
    const m4 = new THREE.Matrix4(), R = rng(21), col = new THREE.Color(); let k = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      m4.makeTranslation(-1.8 + 0.19 + i * 0.385, 0.02, -1.8 + 0.19 + j * 0.385);
      tm.setMatrixAt(k, m4); tm.setColorAt(k++, col.set((i + j) % 2 ? C.tile : C.tileD).offsetHSL((R() - .5) * 0.02, 0, (R() - 0.5) * 0.06));
    }
    tm.receiveShadow = true; house.add(tm); W.floor = tm; }
  // threshold + doorway frame stub on the right (open side)
  box(house, 0.12, 0.08, 1.1, 2.0 - 0.06, 0.04, 0.3, clay(C.teak), 0.02);

  // ===== pooja shrine on the back wall =====
  const shrine = pivotGroup(root, 0.35, 0, -1.62); W.shrine = shrine;
  const teak = clay(C.teak, { r: 0.55 });
  const sb = []; // stepped teak mandapam pieces (pop in on cue)
  sb.push(box(shrine, 1.5, 0.5, 0.42, 0, 0.25, 0.0, teak, 0.03));
  sb.push(box(shrine, 1.36, 0.38, 0.34, 0, 0.69, -0.03, clay(C.teakD, { r: 0.55 }), 0.03));
  sb.push(box(shrine, 1.58, 0.07, 0.48, 0, 0.915, 0.02, clay(0x7c4d2c, { r: 0.5 }), 0.02));
  for (const x of [-0.7, 0.7]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 16), clay(C.brass, { r: 0.4, m: 0.45 })); p.position.set(x, 1.7, -0.05); p.castShadow = true; shrine.add(p); sb.push(p); }
  { const arch = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.035, 10, 40, Math.PI), clay(C.brass, { r: 0.4, m: 0.45 })); arch.position.set(0, 2.45, -0.05); arch.castShadow = true; shrine.add(arch); sb.push(arch); }
  W.shrineParts = sb;
  // red cloth drape
  box(shrine, 1.3, 0.14, 0.02, 0, 0.83, 0.17, clay(C.red, { r: 0.75 }), 0.006, false);
  // deity frame (no text: golden sunburst + lotus relief on saffron)
  const deity = pivotGroup(shrine, -0.33, 1.55, -0.12); W.deity = deity;
  box(deity, 0.5, 0.64, 0.05, 0, 0, 0, clay(0xb8862f, { r: 0.4, m: 0.5 }), 0.015);
  box(deity, 0.42, 0.56, 0.02, 0, 0, 0.03, clay(0xd35a1c, { r: 0.7, e: 0x5a1a04, ei: 0.4 }), 0.006, false);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.15, 40), new THREE.MeshStandardMaterial({ color: 0xffc75a, emissive: 0xffa23a, emissiveIntensity: 0.0, roughness: 0.4, metalness: 0.3 }));
  halo.position.set(0, 0.07, 0.045); deity.add(halo); W.halo = halo;
  { const rays = new THREE.Group(); for (let i = 0; i < 16; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.09, 0.008), halo.material); r.position.set(Math.sin(i / 16 * 6.283) * 0.2, 0.07 + Math.cos(i / 16 * 6.283) * 0.2, 0.045); r.rotation.z = -i / 16 * 6.283; rays.add(r); } deity.add(rays); W.rays = rays; }
  { const lotus = new THREE.Group(); for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), clay(0xf3b7a8, { r: 0.6 })); p.scale.set(0.5, 1, 0.3); const a = (i - 3) * 0.32; p.position.set(Math.sin(a) * 0.08, -0.17 + Math.cos(a) * 0.04, 0.05); p.rotation.z = -a; lotus.add(p); } deity.add(lotus); }
  // Cotton portrait frame (texture baked from the C++ cotton mesh at init)
  const photo = pivotGroup(shrine, 0.3, 1.55, -0.12); W.photo = photo;
  box(photo, 0.46, 0.6, 0.05, 0, 0, 0, clay(0x3a2416, { r: 0.45, m: 0.2 }), 0.015);
  box(photo, 0.42, 0.56, 0.02, 0, 0, 0.02, clay(0xb8862f, { r: 0.38, m: 0.55 }), 0.006, false);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0.0 }));
  pic.position.z = 0.035; photo.add(pic); W.pic = pic;
  // marigold garland draped over the photo (instanced beads along a catenary)
  { const n = 46, geo = new THREE.IcosahedronGeometry(0.028, 1); const gm = new THREE.InstancedMesh(geo, clay(0xffffff, { r: 0.75, bump: 2 }), n);
    const col = new THREE.Color(), m4 = new THREE.Matrix4(); const pts = [];
    for (let i = 0; i < n; i++) { const u = i / (n - 1), x = lerp(-0.24, 0.24, u), y = 0.3 - 0.52 * Math.sin(u * Math.PI) ** 1.4; pts.push([x, y]);
      m4.makeTranslation(x, y, 0.075); gm.setMatrixAt(i, m4); gm.setColorAt(i, col.set(i % 5 === 2 ? 0xfff3d6 : i % 2 ? C.marigold : 0xe0661a)); }
    gm.castShadow = true; photo.add(gm); W.garland = gm; W.garlandPts = pts; }
  // brass kalash with coconut + mango leaves, bell, flowers on the shelf
  { const k = pivotGroup(shrine, -0.6, 0.95, 0.06); W.kalash = k;
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), clay(C.brass, { r: 0.32, m: 0.6 })); pot.scale.y = 0.9; pot.position.y = 0.09; pot.castShadow = true; k.add(pot);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.06, 20), pot.material); neck.position.y = 0.19; k.add(neck);
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 6), clay(C.leaf, { r: 0.6 })); l.scale.set(0.3, 0.06, 1); const a = i / 6 * 6.283; l.position.set(Math.sin(a) * 0.07, 0.23, Math.cos(a) * 0.07); l.rotation.y = a; l.rotation.x = 0.5; k.add(l); }
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 12), clay(0x8a5a30, { r: 0.75, bump: 2 })); coco.scale.y = 1.15; coco.position.y = 0.3; coco.castShadow = true; k.add(coco); }
  // diyas (clay lamps) with flame + point light; first one is the lamp the woman lights
  W.diyas = [];
  for (const [x, z] of [[-0.2, 0.17], [0.05, 0.19], [0.55, 0.14]]) {
    const g = pivotGroup(shrine, x, 0.95, z);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.045, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), clay(0xa65a32, { r: 0.7, side: THREE.DoubleSide }));
    cup.scale.y = 0.6; cup.position.y = 0.03; cup.rotation.x = Math.PI; cup.castShadow = true; g.add(cup);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.72, 0.32).multiplyScalar(4) })); fl.scale.y = 2.3; fl.position.y = 0.075; g.add(fl);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 }));
    glow.scale.set(0.22, 0.22, 1); glow.position.y = 0.08; glow.visible = false; g.add(glow);
    const pl = new THREE.PointLight(0xff9a40, 0, 2.6, 1.6); pl.position.y = 0.12; g.add(pl);
    W.diyas.push({ g, fl, glow, pl });
  }
  // floor props: woven mat, water pot, brass plate with flowers
  box(house, 1.1, 0.012, 0.7, -0.15, 0.046, -0.85, clay(0xc9a45e, { r: 0.8, bump: 2.5 }), 0.004, false);
  { const pot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), clay(0xa35634, { r: 0.65 })); pot.position.set(-1.55, 0.2, -1.5); pot.castShadow = true; house.add(pot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 20), pot.material); rim.rotation.x = Math.PI / 2; rim.position.set(-1.55, 0.36, -1.5); house.add(rim); }
  { const plate = pivotGroup(house, 0.95, 0.04, -1.25); W.plate = plate;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.02, 32), clay(C.brass, { r: 0.3, m: 0.6 })); p.castShadow = true; plate.add(p);
    const R = rng(5); for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.022, 1), clay(i % 3 ? C.marigold : 0xd8262e, { r: 0.8 })); const a = R() * 6.28, r = R() * 0.11; f.position.set(Math.sin(a) * r, 0.025, Math.cos(a) * r); plate.add(f); } }

  // ===== courtyard: tulasi kota, kolam, palm, paddy strip =====
  const yard = pivotGroup(root, 0, 0, 0); W.yard = yard;
  { const tk = pivotGroup(yard, -0.62, 0, 1.3); W.tulasi = tk;
    box(tk, 0.34, 0.5, 0.34, 0, 0.25, 0, clay(0xe9dcc4, { r: 0.65 }), 0.04);
    box(tk, 0.4, 0.06, 0.4, 0, 0.53, 0, clay(0xb24a2a, { r: 0.6 }), 0.02);
    box(tk, 0.1, 0.12, 0.012, 0, 0.3, 0.172, clay(0xc0392b), 0.004, false);
    const R = rng(8); for (let i = 0; i < 26; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), clay(i % 2 ? C.leaf : C.leafD, { r: 0.65 })); l.scale.set(1, 0.55, 1);
      const a = R() * 6.28, r = R() * 0.13, h = 0.6 + R() * 0.3; l.position.set(Math.sin(a) * r, h, Math.cos(a) * r); l.castShadow = true; tk.add(l); } }
  { // kolam: dot grid + loops in rice-flour white (flat, no text)
    const kg = pivotGroup(yard, 0.4, 0.005, 1.38); W.kolam = kg; const mat = new THREE.MeshBasicMaterial({ color: 0xf2ece0 });
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.014, 10), mat); d.rotation.x = -Math.PI / 2; d.position.set(i * 0.13, 0.001, j * 0.13); kg.add(d); }
    for (let i = -2; i < 2; i++) for (let j = -1; j < 1; j++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.087, 4, 1), mat); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 4; r.position.set(i * 0.13 + 0.065, 0.002, j * 0.13 + 0.065); kg.add(r); } }
  { // coconut palm at the front-right corner
    const palm = pivotGroup(yard, -1.6, 0, 1.5); W.palm = palm;
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.08, 1.2, 0.02), new THREE.Vector3(-0.05, 2.4, 0.1), new THREE.Vector3(-0.22, 3.3, 0.18)]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.075, 12), clay(C.trunk, { r: 0.7, bump: 3 })); trunk.castShadow = true; palm.add(trunk);
    for (let i = 0; i < 16; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 16), clay(0x5e4430)); const p = curve.getPoint(i / 16); ring.position.copy(p); ring.rotation.x = Math.PI / 2; palm.add(ring); }
    const crown = pivotGroup(palm, -0.22, 3.3, 0.18); W.crown = crown; W.fronds = [];
    for (let i = 0; i < 9; i++) {
      const fr = new THREE.Group(); fr.rotation.y = i / 9 * 6.283 + 0.3; crown.add(fr);
      const len = 1.15 + (i % 3) * 0.12; const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(len * 0.5, 0.16, len, 0); shape.quadraticCurveTo(len * 0.5, -0.16, 0, 0);
      const g = new THREE.ShapeGeometry(shape, 10); const pos = g.attributes.position;
      for (let v = 0; v < pos.count; v++) { const x = pos.getX(v), w = pos.getY(v), u = x / len; pos.setXYZ(v, x, -0.55 * u * u + 0.15 * u - Math.abs(w) * 0.25, w); }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, clay(i % 2 ? C.leaf : 0x5f8a3a, { r: 0.6, side: THREE.DoubleSide })); m.castShadow = true; fr.add(m); W.fronds.push(fr);
    }
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), clay(0x6f8a2e, { r: 0.55 })); c.position.set(Math.sin(i * 1.6) * 0.1, -0.08, Math.cos(i * 1.6) * 0.1); crown.add(c); }
  }
  { // paddy strip along the right edge (instanced blades)
    const n = 360, geo = new THREE.ConeGeometry(0.008, 0.26, 3); geo.translate(0, 0.13, 0);
    const pm = new THREE.InstancedMesh(geo, clay(0xffffff, { r: 0.6, nobump: true }), n); const R = rng(77), m4 = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion();
    W.paddy = { mesh: pm, base: [] };
    for (let i = 0; i < n; i++) { const x = 1.2 + R() * 0.7, z = 0.95 + R() * 0.12 + (i % 2) * 0.0, sc = 0.7 + R() * 0.6; const px = x, pz = z + (R() - 0.5) * 0.1;
      W.paddy.base.push([px, pz, sc, R() * 6.28, (R() - 0.5) * 0.3]); col.set(0x7fae3e).offsetHSL((R() - .5) * 0.04, 0, (R() - .5) * 0.12); pm.setColorAt(i, col); }
    pm.castShadow = false; pm.receiveShadow = true; yard.add(pm); W.paddyTmp = { m4, q };
  }

  // ===== lights: warm key spot (shadows), cool fill, rim; volumetric accents =====
  const key = new THREE.SpotLight(0xffd2a0, 0, 0, 0.42, 0.5, 0); key.position.set(3.6, 6.4, 4.2); key.target.position.set(0.1, 0.8, -1.0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.02; key.shadow.radius = 4; key.shadow.camera.near = 2; key.shadow.camera.far = 16;
  scene.add(key, key.target); W.key = key;
  const fill = new THREE.DirectionalLight(0x8fb0ff, 0.0); fill.position.set(-5, 2.5, 3); scene.add(fill); W.fill = fill;
  const rim = new THREE.DirectionalLight(0xffe2c0, 0.0); rim.position.set(-2.5, 4.5, -6); scene.add(rim); W.rim = rim;
  const rim2 = new THREE.DirectionalLight(0x7fc4ff, 0.0); rim2.position.set(5, 3.5, -5); scene.add(rim2); W.rim2 = rim2;
  const amb = new THREE.HemisphereLight(0xffe8d0, 0x2a1a14, 0.0); scene.add(amb); W.amb = amb;
  const winLight = new THREE.SpotLight(0xffc888, 0, 7, 0.38, 0.6, 1.2); winLight.position.set(-4.2, 3.0, -0.85); winLight.target.position.set(-0.6, 0.0, -0.6);
  winLight.castShadow = true; winLight.shadow.mapSize.set(1024, 1024); winLight.shadow.bias = -0.0003; scene.add(winLight, winLight.target); W.winLight = winLight;
  const sh = shaft(3.6, 0.32, 0.9, 0xffc47a, 0.16); sh.position.set(-2.1, 1.45, -0.85); sh.rotation.z = Math.PI / 2 + 0.62; root.add(sh); W.shaft = sh;
  const spotCone = shaft(7.2, 0.15, 2.0, 0xffdcb0, 0.05); spotCone.position.copy(key.position); spotCone.lookAt(key.target.position); spotCone.rotateX(-Math.PI / 2); scene.add(spotCone); W.spotCone = spotCone;
  // dust motes in the light
  { const n = 260, geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), R = rng(41); for (let i = 0; i < n; i++) { p[i * 3] = -1.9 + R() * 3.6; p[i * 3 + 1] = 0.2 + R() * 2.4; p[i * 3 + 2] = -1.8 + R() * 2.6; }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); W.dustBase = p.slice();
    const dust = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.012, color: 0xffe0b0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, map: glowTex(), sizeAttenuation: true }));
    root.add(dust); W.dust = dust; }
  // soft contact shadow under the floating block
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(7, 8), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0x000000, transparent: true, opacity: 0.0, depthWrite: false }));
    s.rotation.x = -Math.PI / 2; s.position.set(0, -2.2, 0.4); scene.add(s); W.underGlow = s; }
  return W;
}

let _glow;
function glowTex() {
  if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (_glow = new THREE.CanvasTexture(c));
}

// per-frame ambient motion (deterministic in t)
export function updateWorld(W, t) {
  W.void.material.uniforms.uTime.value = t;
  W.waterMat.uniforms.uTime.value = t;
  W.shaft.material.uniforms.uTime.value = t; W.spotCone.material.uniforms.uTime.value = t;
  if (W.boat) { W.boat.position.y = -0.16 + 0.012 * Math.sin(t * 1.8); W.boat.rotation.z = 0.04 * Math.sin(t * 1.3); W.boat.rotation.x = 0.03 * Math.sin(t * 1.7 + 1); W.boat.position.x = 0.9 - 0.06 * t; }
  W.fronds.forEach((f, i) => { f.rotation.z = 0.05 * Math.sin(t * 1.1 + i * 0.9) + 0.03 * vnoise(t * 0.7, i); });
  W.crown.rotation.y = 0.03 * Math.sin(t * 0.5);
  const P = W.paddy, { m4, q } = W.paddyTmp, e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  P.base.forEach(([x, z, sc, ph, lean], i) => { e.set(lean + 0.12 * Math.sin(t * 1.6 + x * 3 + ph * 0.2), ph, 0.1 * Math.sin(t * 1.3 + z * 4 + ph)); q.setFromEuler(e); p.set(x, 0, z); s.set(1, sc, 1); m4.compose(p, q, s); P.mesh.setMatrixAt(i, m4); });
  P.mesh.instanceMatrix.needsUpdate = true;
  const pos = W.dust.geometry.attributes.position, b = W.dustBase;
  for (let i = 0; i < pos.count; i++) { pos.setXYZ(i, b[i * 3] + 0.05 * Math.sin(t * 0.4 + i), b[i * 3 + 1] + ((t * 0.04 + i * 0.13) % 0.3) - 0.15, b[i * 3 + 2] + 0.05 * Math.cos(t * 0.33 + i * 1.7)); }
  pos.needsUpdate = true;
}
