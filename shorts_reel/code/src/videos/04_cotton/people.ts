// @ts-nocheck
// Painted 2D paper cut-out people from the diorama-reel skill (template/src/people.js), used unchanged.
// Godavari people: painted 2D paper cut-outs (soft gouache shading, thin warm edge, white paper border) that stand in
// the realistic 3D world, turn to the camera and cast real shadows.
//   drawPerson(g, look, st)  draws into a 512 x 1024 box, feet at y 1000
//   new Person(look, { height })  .set(st) .face(cam) .at(x,y,z)
// look = { skin, hair: 'short'|'bun'|'grey'|'cap'|'net'|'turban', shirt, sleeve, lower: 'lungi'|'dhoti'|'pants'|'saree',
//          lowerCol, lowerCol2, check, towel, mustache, coat, gloves, border, sareeCol, sareeBorder, capCol }
// st   = { mood: neutral|happy|laugh|shock|sad|worried|proud|angry, look:[dx,dy], blink, talk, tears, sweat,
//          armL/armR: [shoulder°, elbow°] (0 = hanging, + = out/up), walk (phase, radians) | null, lean°, bob, holdL/holdR }
import * as THREE from 'three';

const R = Math.PI / 180;
const EDGE = 'rgba(52,30,18,0.85)';
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
const dir = (a, s) => [s * Math.sin(a * R), Math.cos(a * R)];

const INK = '#24160E';
/** 2D cartoon cel paint: flat base, one hard shadow crescent (light from top-left), bold ink outline */
function paint(g, path, col, { edge = 2.5, shadow = true, k2 = 0.78, sx = -15, sy = -7 } = {}) {
  g.fillStyle = col; g.fill(path);
  if (shadow) { g.save(); g.clip(path); g.fillStyle = shade(col, k2); g.fill(path); g.translate(sx, sy); g.fillStyle = col; g.fill(path); g.translate(-sx * 0.4, -sy * 0.4 + 2); g.restore(); }
  if (edge) { g.strokeStyle = INK; g.lineWidth = Math.max(4.5, edge * 2); g.stroke(path); }
}
function checks(g, path, a, b, size = 26, x0 = 0, y0 = 0, w = 512, h = 1024) {
  g.save(); g.clip(path); g.globalAlpha = 0.55; g.fillStyle = b;
  for (let x = x0; x < x0 + w; x += size * 2) g.fillRect(x, y0, size * 0.75, h);
  for (let y = y0; y < y0 + h; y += size * 2) g.fillRect(x0, y, w, size * 0.75);
  g.globalAlpha = 0.35; g.fillStyle = a;
  for (let x = x0 + size; x < x0 + w; x += size * 2) g.fillRect(x, y0, 3, h);
  g.restore();
}

export function drawPerson(g, look = {}, st = {}) {
  const L = { skin: '#8A5A3C', hair: 'short', hairCol: '#1C1410', shirt: '#F3EFE6', sleeve: 'half', lower: 'lungi', lowerCol: '#3E5C9A', lowerCol2: '#E8E2D4', ...look };
  const S = { mood: 'neutral', look: [0, 0], blink: 0, talk: 0, armL: [6, 8], armR: [6, 8], lean: 0, bob: 0, ...st };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.translate(256, 1000); g.rotate((S.lean || 0) * R); g.translate(-256, -1000);
  const walk = S.walk != null, ph = S.walk || 0, by = (S.bob || 0) + (walk ? -Math.abs(Math.sin(ph)) * 10 : 0);
  g.translate(0, by);
  const cx = 256, sh = 252, waist = 480, hip = 560;
  const skin = L.skin;

  // ---------- legs / feet ----------
  const foot = (x, y, s) => { const p = new Path2D(); p.ellipse(x + s * 8, y - 8, 30, 13, 0, 0, Math.PI * 2); paint(g, p, shade(skin, 0.8), { edge: 2 });
    if (L.lower !== 'saree') { g.strokeStyle = '#3A2418'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 20 + s * 8, y - 2); g.lineTo(x + 36 + s * 8, y - 2); g.stroke(); } };
  const swing = (s) => (walk ? Math.sin(ph + (s > 0 ? Math.PI : 0)) : 0);
  if (L.lower === 'pants') {
    for (const s of [-1, 1]) {
      const a = swing(s) * 18, kx = cx + s * 36 + Math.sin(a * R) * 190, ky = hip + 200, fx = kx + Math.sin(a * R * 0.6) * 200, fy = 996 - Math.max(0, -Math.cos(ph + (s > 0 ? Math.PI : 0))) * (walk ? 26 : 0);
      const p = new Path2D(); p.moveTo(cx + s * 4, hip - 10); p.lineTo(cx + s * 70, hip - 10); p.lineTo(kx + s * 30, ky); p.lineTo(fx + s * 26, fy - 22); p.lineTo(fx - s * 26, fy - 22); p.lineTo(kx - s * 26, ky); p.closePath();
      paint(g, p, L.lowerCol, { edge: 2.5 }); const f = new Path2D(); f.ellipse(fx + s * 10, fy - 10, 36, 16, 0, 0, Math.PI * 2); paint(g, f, '#2B2522', { edge: 2 });
    }
  } else {
    for (const s of [-1, 1]) { const a = swing(s); const x = cx + s * 34 + a * 40, lift = walk ? Math.max(0, -Math.cos(ph + (s > 0 ? Math.PI : 0))) * 24 : 0;
      const p = new Path2D(); p.roundRect(x - 15, 900 - lift, 30, 96, 12); paint(g, p, skin, { edge: 2 }); foot(x, 1000 - lift, s); }
  }

  // ---------- lower garment ----------
  const sway = walk ? Math.sin(ph) * 10 : 0;
  if (L.lower === 'lungi' || L.lower === 'dhoti') {
    const p = new Path2D(); const hem = L.lower === 'dhoti' ? 925 : 935;
    p.moveTo(cx - 74, waist); p.bezierCurveTo(cx - 92, 640, cx - 96 + sway, 820, cx - 104 + sway, hem);
    p.quadraticCurveTo(cx, hem + 16, cx + 104 + sway, hem); p.bezierCurveTo(cx + 96 + sway, 820, cx + 92, 640, cx + 74, waist); p.closePath();
    paint(g, p, L.lowerCol, { edge: 2.5 });
    if (L.check) checks(g, p, shade(L.lowerCol, 0.6), L.lowerCol2, 22, 0, waist);
    g.save(); g.clip(p); g.strokeStyle = shade(L.lowerCol, 0.7); g.lineWidth = 3; g.globalAlpha = 0.6;
    for (const fx of [-40, 8, 50]) { g.beginPath(); g.moveTo(cx + fx, waist + 30); g.quadraticCurveTo(cx + fx + 12, 720, cx + fx + sway * 0.6, hem); g.stroke(); }
    if (L.border) { g.globalAlpha = 1; g.fillStyle = L.border; g.fillRect(0, hem - 24, 512, 14); }
    g.restore();
    g.fillStyle = shade(L.lowerCol, 0.75); g.fillRect(cx - 74, waist - 6, 148, 16);
  }
  if (L.lower === 'saree') {
    const p = new Path2D(); p.moveTo(cx - 70, waist - 10); p.bezierCurveTo(cx - 90, 660, cx - 104 + sway, 850, cx - 112 + sway, 992);
    p.quadraticCurveTo(cx, 1004, cx + 112 + sway, 992); p.bezierCurveTo(cx + 104 + sway, 850, cx + 90, 660, cx + 70, waist - 10); p.closePath();
    paint(g, p, L.sareeCol || '#D9692E', { edge: 2.5 });
    g.save(); g.clip(p); g.fillStyle = L.sareeBorder || '#2E7A4A'; g.fillRect(0, 960, 512, 40);
    g.strokeStyle = shade(L.sareeCol || '#D9692E', 0.72); g.lineWidth = 4; g.globalAlpha = 0.7;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(cx - 30 + i * 12, waist + 40); g.lineTo(cx - 40 + i * 16 + sway, 990); g.stroke(); }
    g.restore();
  }

  // ---------- torso ----------
  const torso = new Path2D();
  torso.moveTo(cx - 30, sh - 22); torso.quadraticCurveTo(cx - 84, sh - 14, cx - 88, sh + 26);
  torso.bezierCurveTo(cx - 90, 360, cx - 76, 430, cx - 74, waist + 8); torso.lineTo(cx + 74, waist + 8);
  torso.bezierCurveTo(cx + 76, 430, cx + 90, 360, cx + 88, sh + 26); torso.quadraticCurveTo(cx + 84, sh - 14, cx + 30, sh - 22); torso.closePath();
  const top = L.coat || (L.lower === 'saree' ? (L.blouse || '#7A2448') : L.shirt);
  if (L.coat) { // long white coat down to the knees
    const c = new Path2D(); c.moveTo(cx - 30, sh - 22); c.quadraticCurveTo(cx - 86, sh - 14, cx - 90, sh + 26); c.bezierCurveTo(cx - 94, 450, cx - 100, 640, cx - 104, 760);
    c.lineTo(cx + 104, 760); c.bezierCurveTo(cx + 100, 640, cx + 94, 450, cx + 90, sh + 26); c.quadraticCurveTo(cx + 86, sh - 14, cx + 30, sh - 22); c.closePath();
    paint(g, c, L.coat, { edge: 2.5, k2: 0.82 }); g.strokeStyle = 'rgba(120,130,140,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, sh); g.lineTo(cx, 760); g.stroke();
    g.fillStyle = '#9AA6B2'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(cx + 10, 320 + i * 90, 5, 0, 7); g.fill(); }
  } else {
    paint(g, torso, top, { edge: 2.5 });
    if (L.shirtCheck) checks(g, torso, shade(top, 0.7), L.shirtCheck, 18, 0, sh - 30, 512, 300);
    if (L.lower !== 'saree' && !L.banian) { g.strokeStyle = shade(top, 0.62); g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 34, sh - 20); g.lineTo(cx, sh + 34); g.lineTo(cx + 34, sh - 20); g.stroke();
      g.beginPath(); g.moveTo(cx, sh + 34); g.lineTo(cx, waist); g.stroke(); g.fillStyle = shade(top, 0.6); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(cx + 6, sh + 70 + i * 60, 4, 0, 7); g.fill(); }
      const pk = new Path2D(); pk.rect(cx - 66, sh + 50, 40, 44); g.strokeStyle = shade(top, 0.62); g.lineWidth = 2.5; g.stroke(pk); }
    if (L.banian) { g.fillStyle = skin; g.beginPath(); g.moveTo(cx - 40, sh - 22); g.quadraticCurveTo(cx, sh + 40, cx + 40, sh - 22); g.fill(); }
  }
  if (L.lower === 'saree') { // pallu: diagonal drape over the left shoulder
    const p = new Path2D(); p.moveTo(cx - 70, sh - 18); p.lineTo(cx - 20, sh - 24); p.bezierCurveTo(cx + 30, 380, cx + 70, waist, cx + 86, waist + 40);
    p.lineTo(cx - 30, waist + 30); p.bezierCurveTo(cx - 70, 420, cx - 90, 330, cx - 70, sh - 18); p.closePath();
    paint(g, p, L.sareeCol || '#D9692E', { edge: 2 }); g.save(); g.clip(p); g.strokeStyle = L.sareeBorder || '#2E7A4A'; g.lineWidth = 16; g.beginPath(); g.moveTo(cx - 20, sh - 24); g.bezierCurveTo(cx + 30, 380, cx + 70, waist, cx + 92, waist + 40); g.stroke(); g.restore();
  }
  if (L.towel) { // kanduva over the right shoulder
    const p = new Path2D(); p.moveTo(cx + 26, sh - 26); p.quadraticCurveTo(cx + 80, sh - 30, cx + 96, sh + 4); p.lineTo(cx + 88, sh + 190); p.lineTo(cx + 50, sh + 196); p.lineTo(cx + 48, sh + 10); p.quadraticCurveTo(cx + 40, sh - 6, cx + 26, sh - 10); p.closePath();
    paint(g, p, L.towel, { edge: 2 }); checks(g, p, '#fff', '#F4E9D8', 12, cx + 20, sh - 40, 100, 260);
    g.fillStyle = '#F4E9D8'; for (let i = 0; i < 6; i++) g.fillRect(cx + 52 + i * 6, sh + 194, 3, 14);
  }

  // ---------- arms ----------
  const hands = {};
  const arm = (s, [a1, a2], hold) => {
    const sx = cx + s * 72, sy = sh + 12, [ux, uy] = dir(a1, s), ex = sx + ux * 142, ey = sy + uy * 142, [fx, fy] = dir(a1 + a2, s), hx = ex + fx * 128, hy = ey + fy * 128;
    const kx = 2 * ex - (sx + hx) / 2, ky = 2 * ey - (sy + hy) / 2;                       // curve passes through the elbow
    const q = (t) => [(1 - t) ** 2 * sx + 2 * (1 - t) * t * kx + t * t * hx, (1 - t) ** 2 * sy + 2 * (1 - t) * t * ky + t * t * hy];
    const tube = (t0, t1, w, col) => { const n = 12; g.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = q(t0 + (t1 - t0) * (i / n)); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = w + 10; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
      g.strokeStyle = shade(col, 0.8); g.lineWidth = w * 0.35; g.save(); g.translate(s * w * 0.22, 2); g.stroke(); g.restore(); };
    const sleeveCol = L.coat || top, long = L.coat || L.sleeve === 'long';
    tube(0, 1, 28, long ? sleeveCol : skin);
    if (long) tube(0.86, 1, 26, L.gloves && L.coat ? L.gloves : skin);
    else if (!L.banian) tube(0, 0.34, 46, sleeveCol);
    // mitten hand with a thumb
    const hc = L.gloves || skin, ang = Math.atan2(fy, fx) - Math.PI / 2;
    g.save(); g.translate(hx, hy); g.rotate(ang);
    const th = new Path2D(); th.ellipse(-s * 16, 6, 9, 15, s * 0.6, 0, Math.PI * 2); paint(g, th, hc, { edge: 2, shadow: false });
    const pm = new Path2D(); pm.ellipse(0, 12, 19, 22, 0, 0, Math.PI * 2); paint(g, pm, hc, { edge: 2 });
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, 24); g.lineTo(-6, 31); g.moveTo(5, 24); g.lineTo(5, 31); g.stroke();
    g.restore();
    hands[s] = { x: hx + fx * 12, y: hy + fy * 12, a: (a1 + a2) * s };
    if (hold) { g.save(); hold(g, hx + fx * 12, hy + fy * 12, (a1 + a2) * s); g.restore(); }
  };
  arm(-1, S.armL, S.holdL); arm(1, S.armR, S.holdR);

  // ---------- neck + head ----------
  const hx = cx, hy = 132;
  g.save(); g.translate(cx, 230); g.rotate((S.tilt || 0) * R); g.translate(-cx, -230);
  const neck = new Path2D(); neck.roundRect(cx - 22, 186, 44, 70, 14); paint(g, neck, shade(skin, 0.86), { edge: 0 });
  if (L.coat && L.mask) { g.fillStyle = '#8FC4E8'; g.beginPath(); g.roundRect(cx - 40, 214, 80, 34, 10); g.fill(); }
  const ear = (s) => { const p = new Path2D(); p.ellipse(hx + s * 64, hy + 6, 13, 22, 0, 0, Math.PI * 2); paint(g, p, skin, { edge: 2 }); };
  ear(-1); ear(1);
  const head = new Path2D(); head.moveTo(hx, hy - 88); head.bezierCurveTo(hx + 72, hy - 88, hx + 70, hy + 20, hx + 52, hy + 58);
  head.quadraticCurveTo(hx, hy + 104, hx - 52, hy + 58); head.bezierCurveTo(hx - 70, hy + 20, hx - 72, hy - 88, hx, hy - 88); head.closePath();
  paint(g, head, skin, { lightX: hx - 60, darkX: hx + 70, top: hy - 60, bot: hy + 80, edge: 2.5, k1: 1.08, k2: 0.8 });
  g.fillStyle = 'rgba(200,80,60,0.18)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * 34, hy + 38, 16, 10, 0, 0, 7); g.fill(); }

  // hair / headwear
  const hc = L.hair === 'grey' ? '#A9A49C' : L.hairCol;
  if (L.hair === 'short' || L.hair === 'grey' || L.hair === 'bun') {
    // FIX v2: full hair mass covering the crown (old shape stopped below the head top -> bald "skullcap" look)
    const fem = L.hair === 'bun', side = fem ? hy + 22 : hy - 2, line = fem ? hy - 50 : hy - 46;
    if (fem) { // bun at the back of the head, drawn first so it sits behind the crown, with a jasmine (malle) string
      const b = new Path2D(); b.ellipse(hx + 46, hy - 92, 36, 32, 0.3, 0, Math.PI * 2); paint(g, b, hc, { edge: 2, k2: 0.7 });
      g.fillStyle = '#FBF8F0'; g.strokeStyle = INK; g.lineWidth = 2;
      for (let i = 0; i < 7; i++) { const a = -0.6 + i * 0.38; g.beginPath(); g.arc(hx + 46 + Math.cos(a) * 38, hy - 92 + Math.sin(a) * 34, 6.5, 0, 7); g.fill(); g.stroke(); }
    }
    const p = new Path2D(); p.moveTo(hx - 69, side);
    p.bezierCurveTo(hx - 84, hy - 70, hx - 60, hy - 112, hx, hy - 113); p.bezierCurveTo(hx + 60, hy - 112, hx + 84, hy - 70, hx + 69, side);
    p.bezierCurveTo(hx + 60, hy - 14, hx + 58, line + 6, hx + 34, line - 2);
    if (fem) { p.quadraticCurveTo(hx + 12, line - 6, hx, line - 16); p.quadraticCurveTo(hx - 12, line - 6, hx - 34, line - 2); }
    else { p.quadraticCurveTo(hx + 4, line - 10, hx - 34, line - 2); }
    p.bezierCurveTo(hx - 58, line + 6, hx - 60, hy - 14, hx - 69, side); p.closePath();
    paint(g, p, hc, { edge: 2, k2: 0.72 });
    g.save(); g.clip(p); g.strokeStyle = L.hair === 'grey' ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.16)'; g.lineWidth = 5;
    for (const dx of [-30, -8, 16]) { g.beginPath(); g.moveTo(hx + dx, hy - 104); g.quadraticCurveTo(hx + dx - 18, hy - 80, hx + dx - 26, line); g.stroke(); } g.restore();
    if (fem) { g.strokeStyle = '#C0392B'; g.lineWidth = 4; g.beginPath(); g.moveTo(hx, hy - 108); g.lineTo(hx, line - 16); g.stroke();
      g.fillStyle = '#C0392B'; g.beginPath(); g.arc(hx, hy - 30, 5.5, 0, 7); g.fill(); }   // sindoor + bottu
  }
  if (L.hair === 'turban') { const p = new Path2D(); p.ellipse(hx, hy - 62, 74, 40, 0, Math.PI, 0); p.lineTo(hx + 70, hy - 44); p.quadraticCurveTo(hx, hy - 30, hx - 70, hy - 44); p.closePath(); paint(g, p, L.capCol || '#F1ECE2', { edge: 2 });
    g.strokeStyle = 'rgba(120,110,90,0.5)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(hx, hy - 50 - i * 14, 70 - i * 6, 18, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); } }
  if (L.hair === 'net') { const p = new Path2D(); p.ellipse(hx, hy - 46, 78, 54, 0, Math.PI * 0.96, Math.PI * 2.04); p.closePath(); paint(g, p, '#F4F6F8', { edge: 2, k2: 0.86 }); g.strokeStyle = 'rgba(150,160,170,0.5)'; g.lineWidth = 2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(hx + i * 20, hy - 98); g.lineTo(hx + i * 22, hy - 34); g.stroke(); } }
  if (L.hair === 'cap') { const p = new Path2D(); p.ellipse(hx, hy - 52, 70, 46, 0, Math.PI, 0); p.closePath(); paint(g, p, L.capCol || '#B23A3A', { edge: 2 }); const v = new Path2D(); v.ellipse(hx - 34, hy - 52, 62, 12, -0.08, 0, Math.PI * 2); paint(g, v, shade(L.capCol || '#B23A3A', 0.8), { edge: 2 }); }

  // face
  const M = S.mood, [lx, ly] = S.look;
  const browA = { neutral: 0, happy: -4, laugh: -8, shock: -14, sad: 16, worried: 18, proud: -6, angry: -18 }[M] || 0;
  const browY = { shock: -14, worried: -6, sad: -4, laugh: -6 }[M] || 0;
  const open = S.blink > 0.5 ? 0.08 : ({ shock: 1.35, laugh: 0.45, happy: 0.8, sad: 0.75, proud: 0.7, angry: 0.8 }[M] || 1);
  for (const s of [-1, 1]) {
    const ex = hx + s * 26, ey = hy + 4;
    g.save(); g.beginPath(); g.ellipse(ex, ey, 14, 9 * open, 0, 0, Math.PI * 2); g.fillStyle = '#F7F1E8'; g.fill(); g.clip();
    g.fillStyle = '#2A1A10'; g.beginPath(); g.arc(ex + lx * 5, ey + ly * 4, 7.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + lx * 5 + 2.5, ey + ly * 4 - 2.5, 2.2, 0, 7); g.fill(); g.restore();
    g.strokeStyle = INK; g.lineWidth = 4.5; g.beginPath(); g.ellipse(ex, ey, 14, 9 * open, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.strokeStyle = hc === '#B9B4AC' ? '#8E877D' : '#1C1410'; g.lineWidth = 6.5; g.beginPath();
    const a = browA * R * s; g.moveTo(ex - s * 16 + 0, ey - 20 + browY + Math.sin(a) * 10); g.lineTo(ex + s * 16, ey - 20 + browY - Math.sin(a) * 10); g.stroke();
  }
  g.strokeStyle = shade(skin, 0.62); g.lineWidth = 3.5; g.beginPath(); g.moveTo(hx + 2, hy + 10); g.quadraticCurveTo(hx + 10, hy + 32, hx - 4, hy + 36); g.stroke();
  // mouth
  const my = hy + 60, talk = S.talk || 0;
  g.fillStyle = '#4A1C18'; g.strokeStyle = '#4A1C18'; g.lineWidth = 4;
  if (M === 'laugh' || M === 'shock' || talk > 0.15) {
    const w = M === 'shock' ? 13 : M === 'laugh' ? 26 : 15, h = M === 'shock' ? 16 : M === 'laugh' ? 16 + talk * 6 : 4 + talk * 11;
    g.beginPath(); if (M === 'laugh') { g.moveTo(hx - w, my - 4); g.quadraticCurveTo(hx, my - 2, hx + w, my - 4); g.quadraticCurveTo(hx, my + h * 1.8, hx - w, my - 4); } else g.ellipse(hx, my, w, h, 0, 0, Math.PI * 2);
    g.fill(); if (M === 'laugh') { g.fillStyle = '#F4EEE6'; g.fillRect(hx - w * 0.7, my - 4, w * 1.4, 6); }
  } else {
    const c = { happy: 9, proud: 7, neutral: 1, sad: -8, worried: -4, angry: -5 }[M] ?? 1;
    g.beginPath(); g.moveTo(hx - 16, my - c * 0.3); g.quadraticCurveTo(hx, my + c, hx + 16, my - c * 0.3);
    if (M === 'worried') { g.moveTo(hx - 16, my); g.bezierCurveTo(hx - 6, my - 5, hx + 6, my + 5, hx + 16, my); }
    g.stroke();
  }
  if (L.mustache) { const p = new Path2D(); p.moveTo(hx - 28, my - 6); p.quadraticCurveTo(hx - 14, my - 22, hx, my - 14); p.quadraticCurveTo(hx + 14, my - 22, hx + 28, my - 6); p.quadraticCurveTo(hx + 12, my - 10, hx, my - 8); p.quadraticCurveTo(hx - 12, my - 10, hx - 28, my - 6); g.fillStyle = L.hair === 'grey' ? '#C9C3BA' : '#1C1410'; g.fill(p); }
  if (S.tears) { g.fillStyle = 'rgba(150,210,255,0.9)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * 30, hy + 24 + (S.tears * 30) % 30, 4, 7, 0, 0, 7); g.fill(); } }
  if (S.sweat) { g.fillStyle = 'rgba(170,220,255,0.95)'; g.beginPath(); g.ellipse(hx + 58, hy - 30, 6, 10, 0.3, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
  g.restore();
  g.restore();
  return hands;
}

// ---------- props held in hands (drawn in 2D, in hand coords) ----------
export const HOLD = {
  torch: (g, x, y, a) => { g.translate(x, y); g.rotate((-a + 90) * R); g.fillStyle = '#2E3238'; g.fillRect(-12, -14, 70, 28); g.fillStyle = '#C9CED6'; g.fillRect(56, -20, 22, 40); g.fillStyle = '#FFF6C8'; g.fillRect(76, -16, 6, 32); },
  tray: (g, x, y) => { g.translate(x, y - 10); g.strokeStyle = '#3A3A3A'; g.lineWidth = 4; g.fillStyle = 'rgba(40,40,40,0.35)'; g.beginPath(); g.ellipse(70, -10, 90, 22, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#E9B48A'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(20 + i * 16, -14 + (i % 2) * 6, 9, 5, 0.4, 0, 7); g.fill(); } },
  basket: (g, x, y) => { g.translate(x - 60, y - 30); g.fillStyle = '#B07A3E'; g.strokeStyle = '#5A3A1A'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(130, 0); g.lineTo(112, 80); g.lineTo(18, 80); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#E8C3A8'; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(18 + i * 14, -4 - (i % 3) * 5, 12, 7, 0.5, 0, 7); g.fill(); } },
  fork: (g, x, y, a) => { g.translate(x, y); g.rotate((-a + 180) * R); g.fillStyle = '#C9CED6'; g.fillRect(-4, -100, 8, 100); g.fillRect(-14, -120, 28, 24);
    g.fillStyle = '#F07A3C'; g.beginPath(); g.ellipse(0, -140, 26, 16, 0.6, 0, 7); g.fill(); },
  money: (g, x, y) => { g.translate(x, y - 20); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#B6A3D9' : '#C9B6E8'; g.strokeStyle = '#5A4A7A'; g.lineWidth = 2; g.beginPath(); g.roundRect(-50 + i * 8, -30 - i * 10, 110, 52, 4); g.fill(); g.stroke(); } },
  box: (g, x, y) => { g.translate(x - 70, y - 70); g.fillStyle = '#E9E4D8'; g.strokeStyle = '#6A6458'; g.lineWidth = 3; g.fillRect(0, 0, 150, 90); g.strokeRect(0, 0, 150, 90); g.fillStyle = '#1F5FA8'; g.fillRect(0, 30, 150, 26); g.fillStyle = '#fff'; g.font = '900 18px Inter'; g.fillText('SHRIMP', 38, 50); },
};

// ---------- the 3D cut-out ----------
let blob = null;
function blobTex() { if (blob) return blob; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(20,14,10,0.7)'); gr.addColorStop(1, 'rgba(20,14,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (blob = new THREE.CanvasTexture(c)); }

const PADX = 128, PADY = 110, CW = 768, CH = 1200;
let SEED = 0;
export class Person {
  constructor(look = {}, { height = 1.7, res = 1.4 } = {}) {
    this.look = look; this.res = res; this.seed = (SEED++) * 1.7;
    this.canvas = document.createElement('canvas'); this.canvas.width = CW * res; this.canvas.height = CH * res; this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const H = height / 0.94, PW = H * CW / 1024, PH = H * CH / 1024, feet = (PADY + 1000) / CH;
    const geo = new THREE.PlaneGeometry(PW, PH); geo.translate(0, PH / 2 - PH * (1 - feet), 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, toneMapped: false });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5 });
    const Wd = H / 2;
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(Wd * 0.8, Wd * 0.3), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.6 }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.012;
    this.group = new THREE.Group(); this.pivot = new THREE.Group(); this.pivot.add(this.mesh); this.group.add(this.pivot, this.blob);
    this.st = {}; this.key = ''; this.draw();
  }
  /** store the acted state; the frame is drawn in face() with idle motion layered on top */
  set(st = {}) { this.st = st; return this; }
  draw() {
    const T = (typeof window !== 'undefined' && window.__T) || 0, sd = this.seed, b = this.st, st = { ...b };
    if (b.walk == null) {
      const sway = Math.sin(T * 1.7 + sd);
      st.armL = [(b.armL?.[0] ?? 6) + sway * 3.5, (b.armL?.[1] ?? 8) + Math.sin(T * 2.3 + sd) * 4];
      st.armR = [(b.armR?.[0] ?? 6) - sway * 3.5, (b.armR?.[1] ?? 8) + Math.sin(T * 2.1 + sd + 1) * 4];
      st.lean = (b.lean || 0) + Math.sin(T * 0.9 + sd) * 1.2;
    }
    st.bob = (b.bob || 0) + Math.sin(T * 2.2 + sd) * 3;
    st.tilt = (b.tilt || 0) + Math.sin(T * 1.3 + sd) * 2.8 + (b.talk ? Math.sin(T * 6.5) * 1.6 : 0) + (b.mood === 'laugh' ? Math.sin(T * 9) * 3 : 0);
    const key = JSON.stringify(st, (k, v) => (typeof v === 'function' ? v.name || String(v).length : typeof v === 'number' ? Math.round(v * 20) / 20 : v));
    if (key === this.key) return this; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.scale(this.res, this.res); g.translate(PADX, PADY); drawPerson(g, this.look, st);
    this.tex.needsUpdate = true; return this;
  }
  face(cam) { this.draw(); const p = new THREE.Vector3(); this.group.getWorldPosition(p); this.pivot.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - this.group.rotation.y; return this; }
  at(x, y, z) { this.group.position.set(x, y, z); return this; }
  show(v) { this.group.visible = v; return this; }
  scale(s) { this.group.scale.setScalar(Math.max(0.001, s)); return this; }
}
