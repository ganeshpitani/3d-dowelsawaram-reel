// Godavari riverbank environment: 3 depth layers (foreground foliage + shrine / midground bank, river, anicut /
// background far-bank palm line + hills + sky), chunked instanced LOD foliage, one key + one fill light, FogExp2.
import * as THREE from 'three';
import { rng, popIn, vnoise, clamp, smooth } from './lib.js';
import * as T from './tex.js';
import { ChunkedInstances, palmGeos, bushGeo, grassGeo, cutoutMat, addWind, bakeImpostor, wind } from './foliage.js';

export const WATER_Y = -0.55;

function bankY(x, z) { // near bank: flat around the subject, drops into the river at z -5..-10
  const n = vnoise(x * 0.18, 1) * 0.12 + vnoise(z * 0.21 + 9, 2) * 0.1;
  const flat = smooth(clamp((Math.hypot(x, z) - 2.5) / 6));
  const drop = smooth(clamp((-z - 4.5) / 5.5));
  return n * flat - drop * 1.25;
}
function farY(x, z) { // far bank rises from the water at z -64..-70
  const rise = smooth(clamp((-z - 64) / 6));
  return -1.0 + rise * 1.4 + (vnoise(x * 0.05, 4) * 0.5 + 0.3) * rise;
}

function heightPlane(w, d, sx, sz, cx, cz, fy, mat) {
  const g = new THREE.PlaneGeometry(w, d, sx, sz); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, fy(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}

export function buildWorld(renderer, scene, hdr) {
  const W = { scene };
  // ---- layer 3: IBL + sky + fog ----
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = hdr; scene.environmentIntensity = 0.55; scene.environmentRotation.set(0, 2.2, 0);
  const fogCol = new THREE.Color(0xc9b494);
  scene.fog = new THREE.FogExp2(fogCol.getHex(), 0.010);
  W.skyU = { uHdr: { value: hdr }, uFog: { value: fogCol.clone() }, uInt: { value: 0.9 }, uRot: { value: 2.2 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: W.skyU,
    vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); gl_Position.z = gl_Position.w; }',
    fragmentShader: `uniform sampler2D uHdr; uniform vec3 uFog; uniform float uInt, uRot; varying vec3 vW;
      void main(){ vec3 d = normalize(vW - cameraPosition);
        float c = cos(uRot), s = sin(uRot); vec3 r = vec3(c*d.x + s*d.z, d.y, -s*d.x + c*d.z);
        vec2 uv = vec2(atan(r.z, r.x) * 0.1591549 + 0.5, asin(clamp(r.y, -1., 1.)) * 0.3183099 + 0.5);
        vec3 col = texture2D(uHdr, uv).rgb * uInt;
        col = mix(col, col * vec3(1.18, 0.98, 0.82), 0.6);               // golden-hour warm grade
        float hz = pow(1.0 - clamp(d.y * 3.2, 0.0, 1.0), 2.6);          // blend horizon into fog
        gl_FragColor = vec4(mix(col, uFog * 1.05, hz), 1.); }`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

  // ---- lights: ONE shadowed key (warm, low sun from screen-left/back) + ONE soft dim fill ----
  const key = new THREE.DirectionalLight(0xffd2a1, 3.1);
  key.position.set(-5.5, 5.2, -2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.025;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 25 });
  scene.add(key, key.target);
  const fill = new THREE.HemisphereLight(0xbcd2ee, 0x6b5638, 0.55);
  scene.add(fill); W.key = key; W.fill = fill;

  // ---- ground + water ----
  const sand = T.sandTex(); sand.repeat.set(18, 9);
  const groundMat = new THREE.MeshStandardMaterial({ map: sand, roughness: 0.95, metalness: 0 });
  scene.add(heightPlane(260, 70, 260, 70, 0, 22, bankY, groundMat));       // near bank z -13..57
  const sand2 = T.sandTex(); sand2.repeat.set(40, 20);
  scene.add(heightPlane(800, 260, 200, 80, 0, -192, farY, new THREE.MeshStandardMaterial({ map: sand2, color: 0x9a9a78, roughness: 1 })));
  const wn = T.waterNormalTex(); wn.repeat.set(36, 18);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 120, 1, 1), new THREE.MeshStandardMaterial({
    color: 0x34452f, roughness: 0.07, metalness: 0.0, normalMap: wn, normalScale: new THREE.Vector2(0.32, 0.32), envMapIntensity: 1.15 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, WATER_Y, -50); water.receiveShadow = true; scene.add(water);
  W.wn = wn;

  // ---- anicut weir (midground leading line from near bank to far bank) + foam ----
  const st = T.stoneTex(); st.repeat.set(30, 1);
  const a0 = new THREE.Vector3(5.5, 0, -7.5), a1 = new THREE.Vector3(34, 0, -68);
  const len = a0.distanceTo(a1), ang = Math.atan2(a1.x - a0.x, a1.z - a0.z);
  const weir = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, len), new THREE.MeshStandardMaterial({ map: st, roughness: 0.9 }));
  weir.position.set((a0.x + a1.x) / 2, WATER_Y - 0.12, (a0.z + a1.z) / 2); weir.rotation.y = ang; weir.castShadow = weir.receiveShadow = true;
  scene.add(weir);
  const ft = T.foamTex(); ft.repeat.set(1, 40);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, len, 1, 1), new THREE.MeshStandardMaterial({
    map: ft, transparent: true, opacity: 0.85, depthWrite: false, roughness: 0.6, color: 0xf4f0e6 }));
  foam.rotation.set(-Math.PI / 2 + 0.35, 0, 0); const fw = new THREE.Group(); fw.add(foam); foam.position.set(-2.1, -0.08, 0);
  fw.position.copy(weir.position).add(new THREE.Vector3(0, 0.26, 0)); fw.rotation.y = ang; scene.add(fw);
  W.foamTex = ft;

  // ---- background hills (far depth layer, fogged) ----
  const hg = new THREE.PlaneGeometry(1800, 260, 180, 26); hg.rotateX(-Math.PI / 2); hg.translate(0, 0, -470);
  const hp = hg.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i), z = hp.getZ(i), k = clamp((-z - 360) / 60);
    hp.setY(i, k * (38 + vnoise(x * 0.012, 7) * 26 + vnoise(x * 0.05, 8) * 8) - 2);
  }
  hg.computeVertexNormals();
  scene.add(new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: 0x55603f, roughness: 1, flatShading: true })));

  // ---- chunked foliage ----
  const frondMat = addWind(cutoutMat(T.frondTex(), { roughness: 0.75 }), 0.018, 9);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b5a46, roughness: 0.95 });
  const near = palmGeos('near'), far = palmGeos('far');
  const imp = bakeImpostor(renderer, [{ geo: near.trunk, mat: trunkMat }, { geo: near.fronds, mat: frondMat }], 12.5, 9.5);
  const r = rng(99), palms = [];
  const keepOut = (x, z) => Math.hypot(x - 0.3, z + 0.5) < 6 || (Math.abs(x - 5 - (-z - 7) * 0.47) < 3.2 && z < -5);
  for (let i = 0; i < 70; i++) { // near bank, behind / beside the subject
    const x = (r() - .5) * 120, z = -2.5 - r() * 7.5;
    if (!keepOut(x, z)) palms.push({ x, y: bankY(x, z), z, s: 0.8 + r() * 0.45, ry: r() * 6.28 });
  }
  for (let i = 0; i < 900; i++) { // far bank tree line
    const x = (r() - .5) * 700, z = -72 - Math.pow(r(), 1.6) * 160;
    palms.push({ x, y: farY(x, z), z, s: 0.8 + r() * 0.5, ry: r() * 6.28 });
  }
  W.palms = new ChunkedInstances(scene, palms, [
    { maxDist: 40, parts: [{ geo: near.trunk, mat: trunkMat, shadow: true }, { geo: near.fronds, mat: frondMat, shadow: true }] },
    { maxDist: 130, parts: [{ geo: far.trunk, mat: trunkMat }, { geo: far.fronds, mat: frondMat }] },
    { maxDist: 1e9, billboard: true, parts: [imp] },
  ]);
  W.counts = { palms: palms.length };

  const bushMat = addWind(cutoutMat(T.leafTex(3, 92)), 0.03, 1.2);
  const bushes = [];
  for (let i = 0; i < 160; i++) {
    const x = (r() - .5) * 90, z = -1.5 - r() * 6;
    if (Math.hypot(x - 0.3, z + 0.5) < 2.4) continue;
    // midground shrubs near the subject reveal (pop in) in a left->right wave during beat 2
    const nearSubj = Math.abs(x) < 14;
    bushes.push({ x, y: bankY(x, z) - 0.1, z, s: 0.6 + r() * 0.7, ry: r() * 6.28, reveal: nearSubj ? 2.75 + (x + 14) / 28 * 1.6 + r() * 0.2 : undefined });
  }
  for (let i = 0; i < 500; i++) { const x = (r() - .5) * 500, z = -70 - r() * 60; bushes.push({ x, y: farY(x, z) - 0.1, z, s: 0.9 + r() * 0.8, ry: r() * 6.28 }); }
  const bNear = bushGeo('near'), bFar = bushGeo('far');
  const bImp = { geo: (() => { const g = new THREE.CircleGeometry(0.8, 6); g.translate(0, 0.8, 0); return g; })(), mat: bushMat };
  W.bushes = new ChunkedInstances(scene, bushes, [
    { maxDist: 45, parts: [{ geo: bNear, mat: bushMat, shadow: true }] }, { maxDist: 150, parts: [{ geo: bFar, mat: bushMat }] },
    { maxDist: 1e9, billboard: true, parts: [bImp] }]);

  const grassMat = addWind(cutoutMat(T.grassTex(), { roughness: 0.9 }), 0.06, 0.55);
  const tufts = [];
  for (let i = 0; i < 700; i++) {
    const a = r() * 6.28, d = 1.0 + Math.pow(r(), 0.7) * 22, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.7;
    if (z < -6) continue; tufts.push({ x, y: bankY(x, z), z, s: 0.5 + r() * 0.8, ry: r() * 6.28 });
  }
  W.grass = new ChunkedInstances(scene, tufts, [{ maxDist: 60, parts: [{ geo: grassGeo(), mat: grassMat }] }, { maxDist: 1e9, parts: [{ geo: grassGeo(), mat: grassMat }] }]);

  // ---- foreground layer: tall reeds / marigold shrub close to lens (bokeh-blurred) ----
  const fg = new THREE.Group(); scene.add(fg);
  const reedMat = addWind(cutoutMat(T.grassTex(), { roughness: 0.9 }), 0.05, 1.1);
  const reed = grassGeo(); reed.scale(1.0, 1.25, 1.0);
  [[-1.05, 1.25, 0.8], [-1.9, 0.2, 1.0], [2.4, 0.9, 0.8]].forEach(([x, z, s]) => {
    const m = new THREE.Mesh(reed, reedMat); m.position.set(x, bankY(x, z), z); m.scale.setScalar(s); m.rotation.y = x; fg.add(m);
  });
  W.fg = fg;

  W.shrine = buildShrine(scene, st);
  W.birds = buildBirds(scene);
  W.dust = buildDust(scene);
  return W;
}

// riverside shrine (pooja place): stone pedestal, framed photo (filled later), marigold garland, 3 clay diyas
function buildShrine(scene, stoneMap) {
  const g = new THREE.Group(); g.position.set(0.95, 0, -0.75); g.rotation.y = -0.35; scene.add(g);
  const sm = new THREE.MeshStandardMaterial({ map: stoneMap, roughness: 0.85, color: 0xd8cfc0 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.6), sm); base.position.y = 0.08;
  const ped = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.78, 0.44), sm); ped.position.y = 0.55;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.07, 0.52), sm); cap.position.y = 0.975;
  [base, ped, cap].forEach(m => { m.castShadow = m.receiveShadow = true; g.add(m); });
  // kumkum / turmeric stripes
  const tilak = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.5), new THREE.MeshStandardMaterial({ color: 0xc2261b, roughness: 0.7 }));
  tilak.position.set(0, 0.55, 0.222); g.add(tilak);
  // framed photo (appears on "photo")
  const photo = new THREE.Group(); photo.position.set(0, 1.01, -0.05); g.add(photo);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.035), new THREE.MeshStandardMaterial({ color: 0x4a2a14, roughness: 0.45, metalness: 0.1 }));
  frame.position.y = 0.25; frame.rotation.x = -0.12; frame.castShadow = true; photo.add(frame);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), new THREE.MeshStandardMaterial({ roughness: 0.4, color: 0xffffff }));
  pic.position.set(0, 0, 0.019); frame.add(pic);
  // marigold garland (instanced flowers along a catenary around the frame)
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.028, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 46);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  for (let i = 0; i < 46; i++) {
    const u = i / 45, x = (u - 0.5) * 0.44, y = 0.5 - 0.42 * (1 - Math.pow(2 * u - 1, 2)) * 0.9;
    m4.makeTranslation(x, y - 0.03, 0.04); flowers.setMatrixAt(i, m4);
    flowers.setColorAt(i, col.setHex(i % 3 === 0 ? 0xffc21a : 0xff7a0a));
  }
  frame.add(flowers);
  // diyas
  const clay = new THREE.MeshStandardMaterial({ color: 0x9c4a22, roughness: 0.8 });
  const bowl = new THREE.LatheGeometry([[0, 0], [0.035, 0.002], [0.05, 0.018], [0.055, 0.03], [0.05, 0.032], [0.02, 0.02]].map(p => new THREE.Vector2(p[0], p[1])), 18);
  const flameGeo = new THREE.LatheGeometry([[0, 0], [0.011, 0.012], [0.009, 0.03], [0, 0.05]].map(p => new THREE.Vector2(p[0], p[1])), 10);
  const diyas = [];
  [[-0.24, 0.16, 0.26], [0, 0.16, 0.3], [0.24, 0.16, 0.26]].forEach(([x, y, z], i) => {
    const d = new THREE.Group(); d.position.set(x, y, z); g.add(d);
    const b = new THREE.Mesh(bowl, clay); b.castShadow = true; d.add(b);
    const fl = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 3.4, 0.9), fog: false }));
    fl.position.set(0.035, 0.028, 0); d.add(fl);
    diyas.push({ g: d, fl, i });
  });
  return { g, photo, pic, frame, diyas };
}

function buildBirds(scene) {
  const n = 9, wingG = new THREE.BufferGeometry();
  wingG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.18, 0, 0, -0.12, 0.9, 0, -0.05], 3)); wingG.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({ color: 0x2a2520, side: THREE.DoubleSide });
  const L = new THREE.InstancedMesh(wingG, mat, n), R = new THREE.InstancedMesh(wingG, mat, n);
  L.frustumCulled = R.frustumCulled = false; scene.add(L, R);
  const r = rng(5), off = Array.from({ length: n }, (_, i) => ({ x: (r() - .5) * 10 - i * 1.4, y: (r() - .5) * 4, z: (r() - .5) * 8, p: r() * 6 }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  return {
    update(t) {
      // flock crosses the background from screen-left to right starting at the "jillallo" beat
      const k = t - 0.5;
      off.forEach((o, i) => {
        p.set(-70 + k * 9.5 + o.x, 17 + o.y + Math.sin(k * 0.7 + o.p) * 0.8, -48 + o.z);
        const flap = Math.sin(t * 11 + o.p) * 0.75;
        for (const [M, sg] of [[L, 1], [R, -1]]) {
          e.set(0, sg > 0 ? 0 : Math.PI, flap * sg * (sg > 0 ? 1 : -1)); q.setFromEuler(e); s.setScalar(1.6);
          M.setMatrixAt(i, m.compose(p, q, s));
        }
      });
      L.instanceMatrix.needsUpdate = R.instanceMatrix.needsUpdate = true;
    },
  };
}

function buildDust(scene) {
  const n = 260, r = rng(8), pos = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) base.push([(r() - .5) * 7, r() * 2.6, -3 + r() * 5.5, r() * 6.28]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(2.2, 1.7, 1.1), size: 0.012, transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
  pts.frustumCulled = false; scene.add(pts);
  return { update(t) {
    base.forEach((b, i) => { pos[i * 3] = b[0] + Math.sin(t * 0.3 + b[3]) * 0.25 + t * 0.05; pos[i * 3 + 1] = b[1] + Math.sin(t * 0.5 + b[3] * 2) * 0.12; pos[i * 3 + 2] = b[2] + Math.cos(t * 0.27 + b[3]) * 0.2; });
    g.attributes.position.needsUpdate = true; } };
}

export function updateWorld(W, t) {
  wind.value = t;
  W.wn.offset.set(t * 0.012, t * 0.004);
  W.foamTex.offset.set(0, -t * 0.35);
  W.birds.update(t); W.dust.update(t);
}
