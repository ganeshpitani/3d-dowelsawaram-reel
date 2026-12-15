// Film root: R3F canvas (frameloop never) driven frame-by-frame by the audio master clock; 2D caption compositor.
import React, { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useThree, flushSync } from '@react-three/fiber';
import * as THREE from 'three';
import { clock } from './clock.js';
import { preloadCharacters } from './chars.js';
import { SHOTS } from './shots.jsx';
import { Post } from './post.jsx';
import { drawCaptions, captionState, CHUNKS } from './captions.js';
import { FRAMES, EVENTS, WORDS } from './timeline.js';

const q = new URLSearchParams(location.search);
const W = +q.get('w') || 1080, H = +q.get('h') || 1920;
const NO_CAP = q.get('nocap') === '1';

let current = -1;
const subs = new Set();
const store = { get: () => current, set: v => { current = v; subs.forEach(f => f()); }, sub: f => { subs.add(f); return () => subs.delete(f); } };
const shotAt = f => { for (let i = SHOTS.length - 1; i >= 0; i--) if (f >= SHOTS[i].f0) return i; return 0; };

function Bridge() { const { advance, gl } = useThree(); window.__advance = advance; window.__gl = gl; return null; }
function Film() { const i = useSyncExternalStore(store.sub, store.get); if (i < 0) return null; const S = SHOTS[i]; return <S.Comp key={S.name} shot={S} />; }

function App() {
  return (
    <div style={{ width: W, height: H }}>
      <Canvas frameloop="never" dpr={1} shadows={{ type: THREE.PCFSoftShadowMap }}
        gl={{ preserveDrawingBuffer: true, antialias: false, powerPreference: 'high-performance', stencil: false }}
        camera={{ fov: 36, near: 0.05, far: 400, position: [0, 1.5, 5] }}
        onCreated={({ gl }) => { gl.toneMapping = THREE.NoToneMapping; gl.outputColorSpace = THREE.SRGBColorSpace; }}>
        <Bridge /><Film /><Post />
      </Canvas>
    </div>
  );
}

const comp = document.createElement('canvas'); comp.width = W; comp.height = H;
const ctx = comp.getContext('2d', { alpha: false });

window.renderFrame = async (f, png) => {
  const i = shotAt(f);
  if (i !== store.get()) { flushSync(() => store.set(i)); await new Promise(r => setTimeout(r, 0)); }
  const S = SHOTS[i];
  clock.frame = f; clock.t = f / 30; clock.local = (f - S.f0) / 30; clock.shot = S;
  window.__advance(performance.now());
  ctx.drawImage(window.__gl.domElement, 0, 0, W, H);
  if (!NO_CAP) drawCaptions(ctx, W, H, f);
  return comp.toDataURL(png ? 'image/png' : 'image/jpeg', 0.95).split(',')[1];
};
window.filmInfo = () => ({ W, H, frames: FRAMES, shots: SHOTS.map(s => [s.name, s.f0, s.f1]), chunks: CHUNKS.length });
window.qaDump = () => ({
  frames: FRAMES,
  shots: SHOTS.map(s => ({ name: s.name, f0: s.f0, f1: s.f1, cue: s.cue })),
  events: [...EVENTS.values()],
  captions: Array.from({ length: FRAMES }, (_, f) => captionState(f)),
  words: WORDS.map(w => ({ i: w.i, text: w.text, start: w.start })),
});

(async () => {
  await preloadCharacters(['cotton', 'woman', 'farmer', 'officer', 'child', 'worker', 'famine', 'worker_lo', 'famine_lo', 'horse']);
  createRoot(document.getElementById('root')).render(<App />);
  await new Promise(r => { const k = () => window.__advance ? r() : setTimeout(k, 20); k(); });
  window.filmReady = true;
})().catch(e => console.error('BOOT ' + e.stack));
