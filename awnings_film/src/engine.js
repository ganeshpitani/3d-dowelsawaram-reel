// Sequential-trichrome film engine.
// Each output frame = three full scene exposures at t-d, t, t+d, recombined as R,G,B.
// Plates pick their own shot by time, so near a cut the colour records straddle both shots.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FONT_URL, initKit } from './kit.js';
import { SHOTS, FILM_END } from './shots.js';

const q = new URLSearchParams(location.search);
const W = +q.get('w') || 1080, H = +q.get('h') || 1920;
const FPS = 30;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;      // tone mapping happens in the composite
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const rtOpts = { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.LinearSRGBColorSpace };
const plates = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(W, H, rtOpts));

const comp = new THREE.ShaderMaterial({
  uniforms: {
    tR: { value: plates[0].texture }, tG: { value: plates[1].texture }, tB: { value: plates[2].texture },
    exposure: { value: 1.0 }, seed: { value: 0 }, fade: { value: 1 }, vig: { value: 0.32 },
    grade: { value: new THREE.Vector3(1.04, 1.0, 0.94) }, res: { value: new THREE.Vector2(W, H) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `
    precision highp float; varying vec2 vUv;
    uniform sampler2D tR,tG,tB; uniform float exposure,seed,fade,vig; uniform vec3 grade; uniform vec2 res;
    vec3 aces(vec3 x){ const float a=2.51,b=0.03,c=2.43,d=0.59,e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.,1.); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
    vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-0.055, step(0.0031308,c)); }
    void main(){
      vec3 c = vec3(texture2D(tR,vUv).r, texture2D(tG,vUv).g, texture2D(tB,vUv).b);
      c *= exposure * grade;
      c = aces(c);
      vec2 d = vUv-0.5; d.x *= res.x/res.y;
      c *= 1.0 - vig*smoothstep(0.25, 0.95, length(d)*1.25);
      c = toSRGB(c);
      c += (h(vUv*res)-0.5)*0.035;          // fine film grain
      gl_FragColor = vec4(c*fade, 1.0);
    }`,
  depthTest: false, depthWrite: false,
});
const compScene = new THREE.Scene();
compScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp));
const compCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const built = new Map();
function shotAt(t) {
  for (const s of SHOTS) if (t >= s.start && t < s.end) return s;
  return t < SHOTS[0].start ? SHOTS[0] : SHOTS[SHOTS.length - 1];
}
function ensure(s) {
  if (!built.has(s.name)) {
    const inst = s.build({ W, H, env: envTex, renderer });
    inst.camera.aspect = W / H; inst.camera.updateProjectionMatrix();
    built.set(s.name, inst);
  }
  return built.get(s.name);
}
function gc(t) {
  for (const [name, inst] of built) {
    const s = SHOTS.find(x => x.name === name);
    if (t > s.end + 1.0 || t < s.start - 1.0) {
      inst.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      built.delete(name);
    }
  }
}

// default plate interval 1.24 frames (recipe), widened around cuts, closed at each shot's "register" cues
function spreadAt(t) {
  const s = shotAt(t);
  let d = (s.spread != null ? s.spread : 1.24);
  // cut flare: colour records split hard across the join
  const toCut = Math.min(Math.abs(t - s.start), Math.abs(s.end - t));
  if (s.flare !== false) d += 5.0 * Math.max(0, 1 - toCut / 0.22);
  // registration: plates converge on decisive beats, hold, then spread again
  for (const r of (s.register || [])) {
    const [a, b] = Array.isArray(r) ? r : [r, r + 0.35];
    const k = t < a - 0.18 ? 1 : t < a ? (a - t) / 0.18 : t <= b ? 0 : t < b + 0.3 ? (t - b) / 0.3 : 1;
    d *= k;
  }
  return d / FPS;
}

function renderPlate(tt, target) {
  const s = shotAt(tt);
  const inst = ensure(s);
  inst.update(tt, tt - s.start, s);
  renderer.setRenderTarget(target);
  renderer.render(inst.scene, inst.camera);
  return inst;
}

window.renderFrame = (f, png) => {
  const t = f / FPS;
  const d = spreadAt(t);
  renderPlate(t - d, plates[0]);
  renderPlate(t + d, plates[2]);
  const inst = renderPlate(t, plates[1]);
  comp.uniforms.seed.value = (f * 7.13) % 100;
  comp.uniforms.exposure.value = inst.exposure != null ? inst.exposure : 1.0;
  comp.uniforms.fade.value = Math.min(1, t / 0.5, Math.max(0, (FILM_END - t) / 0.8));
  renderer.setRenderTarget(null);
  renderer.render(compScene, compCam);
  gc(t);
  return canvas.toDataURL(png ? 'image/png' : 'image/jpeg', 0.95).split(',')[1];
};
window.filmInfo = () => ({ W, H, shots: SHOTS.length, end: FILM_END });

(async () => {
  await initKit();
  window.filmReady = true;
})();
