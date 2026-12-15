// Word-level frame-exact captions. Word i appears and becomes highlighted on frame round(start*30) and stays
// highlighted until the next word's onset frame. Safe zone: x centre 495 (x 72..918, margin right 162), y 1070..1150.
import WORDS_ALL from './words.json';
import { spring } from './lib.js';

export const FPS = 30;
export const fr = s => Math.round(s * FPS);
export const ZONE = { x0: 72, x1: 918, y0: 1070, y1: 1150 };
export const WORDS = WORDS_ALL.map((w, i) => ({ ...w, i, f: fr(w.start) }));

export const CHUNKS = (() => {
  const out = []; let cur = [];
  for (let i = 0; i < WORDS.length; i++) {
    const w = WORDS[i], nx = WORDS[i + 1]; cur.push(w);
    const chars = cur.reduce((a, x) => a + x.text.length + 1, 0);
    if (!nx || nx.phrase !== w.phrase || /[,.?!…"]$/.test(w.text) || cur.length >= 3 || chars + (nx ? nx.text.length : 0) > 20) { out.push(cur); cur = []; }
  }
  return out.map((ws, k) => {
    const nextF = out[k + 1] ? out[k + 1][0].f : 1e9;
    return { k, words: ws, f0: ws[0].f, f1: Math.min(nextF, fr(ws[ws.length - 1].end + 0.35)) };
  });
})();

export function captionState(f) {
  const c = CHUNKS.find(c => f >= c.f0 && f < c.f1); if (!c) return { chunk: -1, active: -1, text: '' };
  let a = -1; for (const w of c.words) if (f >= w.f) a = w.i;
  return { chunk: c.k, active: a, text: WORDS[a] ? WORDS[a].text : '' };
}

function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

export function drawCaptions(g, W, H, f) {
  const c = CHUNKS.find(c => f >= c.f0 && f < c.f1); if (!c) return null;
  const sx = W / 1080, sy = H / 1920, cx = (ZONE.x0 + ZONE.x1) / 2 * sx, cy = (ZONE.y0 + ZONE.y1) / 2 * sy;
  const maxW = (ZONE.x1 - ZONE.x0) * sx / 1.08, pillH = (ZONE.y1 - ZONE.y0) * sy / 1.08;
  let fs = Math.round(50 * sy); const font = s => `900 ${s}px "Segoe UI Black", "Arial Black", sans-serif`;
  const padX = 26 * sx, gap = 16 * sx; let widths;
  for (;;) { g.font = font(fs); widths = c.words.map(w => g.measureText(w.text.replace(/"/g, '')).width);
    if (widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1) + padX * 2 <= maxW || fs < 10) break; fs--; }
  const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
  const { active } = captionState(f);
  g.save(); const s = 0.92 + 0.08 * spring((f - c.f0 + 1) / FPS / 0.35); g.translate(cx, cy); g.scale(s, s);
  let shown = 0, acc = 0; c.words.forEach((w, j) => { if (f >= w.f) shown = acc + widths[j]; acc += widths[j] + gap; });
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18 * sx; rr(g, -total / 2 - padX, -pillH / 2, shown + padX * 2, pillH, pillH / 2.4);
  g.fillStyle = 'rgba(16,10,4,.80)'; g.fill(); g.shadowBlur = 0; g.lineWidth = 2.5 * sx; g.strokeStyle = 'rgba(255,190,90,.75)'; g.stroke();
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round';
  let x = -total / 2;
  c.words.forEach((w, j) => {
    const ww = widths[j], mx = x + ww / 2; x += ww + gap; if (f < w.f) return;
    const t = w.text.replace(/"/g, ''); g.save(); g.translate(mx, 0);
    if (w.i === active) {
      const ps = 1 + 0.1 * (1 - spring((f - w.f + 1) / FPS / 0.3)); g.scale(ps, ps);
      rr(g, -ww / 2 - 9 * sx, -fs * 0.6, ww + 18 * sx, fs * 1.2, 12 * sx); g.fillStyle = '#FFC93C'; g.fill();
      g.fillStyle = '#140c04'; g.fillText(t, 0, fs * 0.04);
    } else {
      g.lineWidth = 6 * sx; g.strokeStyle = 'rgba(0,0,0,.9)'; g.strokeText(t, 0, fs * 0.04);
      g.fillStyle = w.key ? '#FFB14A' : '#FFFFFF'; g.fillText(t, 0, fs * 0.04);
    }
    g.restore();
  });
  g.restore();
  return { x0: cx - (total / 2 + padX) * 1.08, x1: cx + (total / 2 + padX) * 1.08, y0: cy - pillH / 2 * 1.08, y1: cy + pillH / 2 * 1.08 };
}
