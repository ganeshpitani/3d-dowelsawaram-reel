// Audio master clock. Every visual cue is a script word from words.json (forced-aligned to the wav),
// snapped to frame_index = round(onset_sec * 30). Cues fire ON that frame (see popInF / go()).
import WORDS from '../words.json';
import ISL from '../islands.json';

export const FPS = 30;
// round half-up: 87.950 s * 30 = 2638.5 -> 2639 frames (covers every audio sample)
export const FRAMES = Math.floor(ISL.duration * FPS + 0.5 + 1e-6);
export const FILM_END = FRAMES / FPS;
export const fr = t => Math.round(t * FPS + 1e-9);
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export const EVENTS = new Map(); // key -> {line, word, occ, frame, onset}
export function W(line, text, occ = 0) {
  const hits = WORDS.filter(w => w.line === line && norm(w.text) === norm(text));
  const w = hits[occ];
  if (!w) throw new Error(`cue word not in script: [${line}] ${text} #${occ}`);
  return w;
}
// absolute cue time, frame-snapped
export function T(line, text, occ = 0) {
  const w = W(line, text, occ);
  const f = fr(w.start);
  const key = `${line}:${text}:${occ}`;
  if (!EVENTS.has(key)) EVENTS.set(key, { key, i: w.i, line, word: w.text, onset: w.start, frame: f });
  return f / FPS;
}
// schedule time for Actor.play so the crossfade's first non-zero frame IS the cue frame
export const go = t => t - 0.999 / FPS;
export { WORDS };
