// React Three Fiber film root + deterministic 2D Caption HUD compositor.
import React, { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useThree, flushSync } from '@react-three/fiber';
import * as THREE from 'three';
import { clock } from './clock.js';
import { preloadCharacters } from './chars.js';
import { SHOTS, FILM_END } from './shots/index.jsx';
import { Post } from './post.jsx';
import { initFonts } from './props.jsx';
import { drawCaptionHUD } from './captions_hud.js';

const q = new URLSearchParams(location.search);
const W = +q.get('w') || 1080, H = +q.get('h') || 1920;
const ONLY = q.get('shot');
const NO_CAP = q.get('nocap') === '1' || ONLY === 'viewer';

let current = -1;
const subs = new Set();
const store = {
  get: () => current,
  set: v => { current = v; subs.forEach(f => f()); },
  sub: f => { subs.add(f); return () => subs.delete(f); }
};

const shotList = ONLY ? SHOTS.filter(s => s.name === ONLY) : SHOTS.filter(s => s.name !== 'viewer');
function shotIndexAt(t) {
  for (let i = 0; i < shotList.length; i++) {
    if (t >= shotList[i].start && t < shotList[i].end) return i;
  }
  return t < shotList[0].start ? 0 : shotList.length - 1;
}

function Bridge() {
  const { advance, gl } = useThree();
  window.__advance = advance;
  window.__gl = gl;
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
      <Canvas
        frameloop="never"
        dpr={1}
        shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ preserveDrawingBuffer: true, antialias: false, powerPreference: 'high-performance', stencil: false }}
        camera={{ fov: 36, near: 0.05, far: 800, position: [0, 1.5, 5] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NoToneMapping;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <Bridge />
        <Film />
        <Post />
      </Canvas>
    </div>
  );
}

let captionsData = [];
const compCanvas = document.createElement('canvas');
compCanvas.width = W;
compCanvas.height = H;
const compCtx = compCanvas.getContext('2d', { alpha: false });

window.renderFrame = async (f, png) => {
  const t = f / clock.fps;
  clock.frame = f;
  clock.t = t;
  const i = shotIndexAt(t);
  if (i !== store.get()) {
    flushSync(() => store.set(i));
    await new Promise(r => setTimeout(r, 0));
  }
  const S = shotList[i];
  clock.local = t - S.start;
  clock.shot = S;
  window.__advance(performance.now());
  const glCanvas = window.__gl.domElement;
  compCtx.drawImage(glCanvas, 0, 0, W, H);
  if (!NO_CAP) {
    drawCaptionHUD(compCtx, W, H, captionsData, t);
  }
  return compCanvas.toDataURL(png ? 'image/png' : 'image/jpeg', 0.95).split(',')[1];
};

window.filmInfo = () => ({
  W, H,
  shots: shotList.map(s => [s.name, s.start, s.end]),
  captions: captionsData.length,
  end: FILM_END
});

(async () => {
  const allChars = ['cotton', 'woman', 'farmer', 'officer', 'child', 'worker', 'famine', 'worker_lo', 'famine_lo', 'farmer_lo', 'woman_lo', 'horse'];
  const chars = allChars.filter(n => !q.get('chars') || q.get('chars').split(',').includes(n));
  const [caps] = await Promise.all([
    fetch('/captions.json').then(r => r.ok ? r.json() : []).catch(() => []),
    initFonts(),
    preloadCharacters(chars)
  ]);
  captionsData = caps;
  createRoot(document.getElementById('root')).render(<App />);
  await new Promise(r => { const k = () => window.__advance ? r() : setTimeout(k, 20); k(); });
  window.filmReady = true;
})().catch(e => { console.error('BOOT ' + e.stack); });
