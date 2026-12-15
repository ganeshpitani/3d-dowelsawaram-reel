// Word-level kinetic captions, burned in. Frame-exact: a word appears AND becomes the highlighted word on
// frame round(onset*30); it stays highlighted until the next word's onset frame. Safe zone x 68..918, y 1070..1150.
import { WORDS, fr, FPS } from './timeline.js';
import { springC } from './lib.js';

const ZONE = { x0: 68, x1: 918, y0: 1070, y1: 1150 };
// chunk words: <=3 words, <=20 chars, break after comma / sentence end, never across a phrase
export const CHUNKS = (() => {
  const out = []; let cur = [];
  const flush = () => { if (cur.length) out.push(cur); cur = []; };
  for (let i = 0; i < WORDS.length; i++) {
    const w = WORDS[i], nx = WORDS[i + 1];
    cur.push(w);
    const chars = cur.reduce((a, x) => a + x.text.length + 1, 0);
    const brk = !nx || nx.phrase !== w.phrase || /[,.?!…"]$/.test(w.text) || cur.length >= 3 ||
      chars + (nx ? nx.text.length : 0) > 20;
    if (brk) flush();
  }
  return out.map((ws, k) => {
    const f0 = fr(ws[0].start);
    const nextF = out[k + 1] ? fr(out[k + 1][0].start) : 1e9;
    const lastEnd = fr(ws[ws.length - 1].end + 0.35);
    return { k, words: ws.map(w => ({ ...w, f: fr(w.start) })), f0, f1: Math.min(nextF, lastEnd) };
  });
})();

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const clean = s => s.replace(/"/g, '');

// returns {chunk, active} for QA
export function captionState(f) {
  const c = CHUNKS.find(c => f >= c.f0 && f < c.f1);
  if (!c) return { chunk: -1, active: -1 };
  let a = -1;
  for (const w of c.words) if (f >= w.f) a = w.i;
  return { chunk: c.k, active: a };
}

export function drawCaptions(ctx, W, H, f) {
  const c = CHUNKS.find(c => f >= c.f0 && f < c.f1);
  if (!c) return;
  const sx = W / 1080, sy = H / 1920;
  const zx0 = ZONE.x0 * sx, zx1 = ZONE.x1 * sx, zy0 = ZONE.y0 * sy, zy1 = ZONE.y1 * sy;
  const cx = (zx0 + zx1) / 2, cy = (zy0 + zy1) / 2;
  const maxW = (zx1 - zx0) / 1.07;           // leave room for spring overshoot
  const pillH = (zy1 - zy0) / 1.07;
  let fs = Math.round(52 * sy);
  const font = s => `900 ${s}px "Segoe UI Black", "Arial Black", "Segoe UI", sans-serif`;
  ctx.save();
  const padX = 26 * sx, gapW = 16 * sx;
  let widths;
  for (;;) {
    ctx.font = font(fs);
    widths = c.words.map(w => ctx.measureText(clean(w.text)).width);
    const tot = widths.reduce((a, b) => a + b, 0) + gapW * (widths.length - 1) + padX * 2;
    if (tot <= maxW || fs <= 8) break;
    fs -= 1;
  }
  ctx.font = font(fs);
  const total = widths.reduce((a, b) => a + b, 0) + gapW * (widths.length - 1);
  // chunk entrance: spring pop on its first frame (full opacity on the onset frame itself)
  const lt = (f - c.f0) / FPS;
  const s = 0.9 + 0.1 * springC(lt / 0.35 + (1 / FPS) / 0.35);
  ctx.translate(cx, cy); ctx.scale(s, s);
  // pill
  let shown = 0, acc = 0;
  c.words.forEach((w, j) => { if (f >= w.f) shown = acc + widths[j]; acc += widths[j] + gapW; });
  const pw = shown + padX * 2;
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18 * sx;
  rr(ctx, -total / 2 - padX, -pillH / 2, pw, pillH, pillH / 2.4);
  ctx.fillStyle = 'rgba(3, 10, 20, 0.86)'; ctx.fill();
  ctx.shadowBlur = 0; ctx.lineWidth = 2.5 * sx; ctx.strokeStyle = 'rgba(57, 215, 255, 0.75)'; ctx.stroke();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  let x = -total / 2;
  const { active } = captionState(f);
  c.words.forEach((w, j) => {
    const ww = widths[j], mx = x + ww / 2;
    x += ww + gapW;
    if (f < w.f) return;                      // not spoken yet -> not shown (appears on its onset frame)
    const isA = w.i === active;
    ctx.save(); ctx.translate(mx, 0);
    if (isA) {
      const u = (f - w.f) / FPS;
      const ps = 1 + 0.10 * (1 - springC(u / 0.3 + (1 / FPS) / 0.3)) ;
      ctx.scale(ps, ps);
      rr(ctx, -ww / 2 - 9 * sx, -fs * 0.6, ww + 18 * sx, fs * 1.2, 12 * sx);
      ctx.fillStyle = '#FFD84A'; ctx.fill();
      ctx.fillStyle = '#05080D';
      ctx.fillText(clean(w.text), 0, fs * 0.04);
    } else {
      ctx.lineWidth = 6 * sx; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(clean(w.text), 0, fs * 0.04);
      ctx.fillStyle = w.key ? '#5FE3FF' : '#FFFFFF';
      ctx.fillText(clean(w.text), 0, fs * 0.04);
    }
    ctx.restore();
  });
  ctx.restore();
}
