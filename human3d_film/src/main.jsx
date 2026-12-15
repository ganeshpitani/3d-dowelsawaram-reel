// React Three Fiber film root. Headless capture drives it frame by frame through window.renderFrame.
import React, { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useThree, flushSync } from '@react-three/fiber';
import * as THREE from 'three';
import { clock } from './clock.js';
import { preloadCharacters } from './chars.js';
import { SHOTS, FILM_END } from './shots/index.jsx';
import { Post } from './post.jsx';
import { initFonts } from './props.jsx';

const q = new URLSearchParams(location.search);
const W = +q.get('w') || 1080, H = +q.get('h') || 1920;
const ONLY = q.get('shot');

let current = -1; const subs = new Set();
const store = { get: () => current, set: v => { current = v; subs.forEach(f => f()); }, sub: f => { subs.add(f); return () => subs.delete(f); } };

const shotList = ONLY ? SHOTS.filter(s => s.name === ONLY) : SHOTS;
function shotIndexAt(t) {
  for (let i = 0; i < shotList.length; i++) if (t >= shotList[i].start && t < shotList[i].end) return i;
  return t < shotList[0].start ? 0 : shotList.length - 1;
}

function Bridge() {
  const { advance, gl } = useThree();
  window.__advance = advance; window.__gl = gl;
  return null;
}
function Film() {
  const idx = useSyncExternalStore(store.sub, store.get);
  if (idx < 0) return null;
  const S = shotList[idx];
  return <S.Comp key={S.name} shot={S} />;
}

function App() {
  return (
    <div style={{ width: W, height: H }}>
      <Canvas frameloop="never" dpr={1} shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ preserveDrawingBuffer: true, antialias: false, powerPreference: 'high-performance', stencil: false }}
        camera={{ fov: 35, near: 0.05, far: 600, position: [0, 1.5, 5] }}
        onCreated={({ gl }) => { gl.toneMapping = THREE.NoToneMapping; gl.outputColorSpace = THREE.SRGBColorSpace; }}>
        <Bridge />
        <Film />
        <Post />
      </Canvas>
    </div>
  );
}

window.renderFrame = async (f, png) => {
  const t = f / clock.fps;
  clock.frame = f; clock.t = t;
  const i = shotIndexAt(t);
  if (i !== store.get()) {
    flushSync(() => store.set(i));
    await new Promise(r => setTimeout(r, 0));
  }
  const S = shotList[i];
  clock.local = t - S.start; clock.shot = S;
  window.__advance(performance.now());
  const c = window.__gl.domElement;
  return c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.94).split(',')[1];
};
window.filmInfo = () => ({ W, H, shots: shotList.map(s => [s.name, s.start, s.end]), end: FILM_END });

(async () => {
  await Promise.all([initFonts(), preloadCharacters(['cotton', 'woman', 'farmer', 'officer', 'child', 'worker', 'famine', 'worker_lo', 'famine_lo', 'farmer_lo', 'woman_lo', 'horse'].filter(n => !q.get('chars') || q.get('chars').split(',').includes(n)))]);
  createRoot(document.getElementById('root')).render(<App />);
  await new Promise(r => { const k = () => window.__advance ? r() : setTimeout(k, 20); k(); });
  window.filmReady = true;
})().catch(e => { console.error('BOOT ' + e.stack); });
