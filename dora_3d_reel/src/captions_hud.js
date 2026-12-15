// Crisp on-screen caption compositor synced frame-by-frame to captions.json.
// Draws a high-contrast rounded cinema pill in the lower-third safe zone with word-level active highlight.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawCaptionHUD(ctx, W, H, captions, t) {
  if (!captions || !captions.length) return;
  let active = null;
  for (let i = 0; i < captions.length; i++) {
    const c = captions[i];
    if (t >= c.start - 0.04 && t <= c.end + 0.04) { active = c; break; }
  }
  if (!active) return;

  // Smooth entrance & exit fade/pop
  const enter = Math.min(1, Math.max(0, (t - (active.start - 0.04)) / 0.14));
  const exit = Math.min(1, Math.max(0, ((active.end + 0.04) - t) / 0.12));
  const alpha = enter * exit;
  if (alpha <= 0.01) return;
  const popScale = 0.94 + 0.06 * (1 - Math.pow(1 - enter, 3));

  const scale = W / 1080;
  const fontSize = Math.round(52 * scale);
  const fontSpec = `900 ${fontSize}px "Segoe UI Black", "Segoe UI", Arial, sans-serif`;
  ctx.save();
  ctx.font = fontSpec;
  ctx.textBaseline = 'middle';

  // Lay out words across 1 or 2 balanced lines within 82% title-safe width
  const maxLineW = W * 0.80;
  const spaceW = ctx.measureText(' ').width * 1.55;
  const measured = active.words.map(w => ({
    ...w,
    disp: w.text,
    width: ctx.measureText(w.text).width
  }));

  const lines = [[]];
  let curW = 0;
  for (const w of measured) {
    const addW = (lines[lines.length - 1].length ? spaceW : 0) + w.width;
    if (curW + addW > maxLineW && lines[lines.length - 1].length > 0 && lines.length < 2) {
      lines.push([w]);
      curW = w.width;
    } else {
      lines[lines.length - 1].push(w);
      curW += addW;
    }
  }

  const lineWidths = lines.map(ln => ln.reduce((acc, w, idx) => acc + w.width + (idx ? spaceW : 0), 0));
  const blockW = Math.max(...lineWidths);
  const lineH = fontSize * 1.28;
  const blockH = lines.length * lineH;
  const padX = 34 * scale, padY = 20 * scale;
  const centerY = H * 0.805; // Clean lower-third title-safe zone!

  ctx.globalAlpha = alpha;
  ctx.translate(W / 2, centerY);
  ctx.scale(popScale, popScale);

  // Frosted dark cinema pill with subtle warm golden rim
  const pillW = blockW + padX * 2;
  const pillH = blockH + padY * 2;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 22 * scale;
  ctx.shadowOffsetY = 6 * scale;
  roundRect(ctx, -pillW / 2, -pillH / 2, pillW, pillH, 24 * scale);
  ctx.fillStyle = 'rgba(14, 11, 9, 0.78)';
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2.2 * scale;
  ctx.strokeStyle = 'rgba(244, 198, 88, 0.36)';
  ctx.stroke();

  // Render each word with crisp dark stroke + word-timed active highlight
  lines.forEach((ln, li) => {
    const lw = lineWidths[li];
    let x = -lw / 2;
    const y = -blockH / 2 + (li + 0.5) * lineH;
    for (let wi = 0; wi < ln.length; wi++) {
      const w = ln[wi];
      const isSpoken = t >= w.start - 0.03 && t < w.end + 0.08;
      const wasSpoken = t >= w.end + 0.08;

      ctx.save();
      const cx = x + w.width / 2;
      ctx.translate(cx, y);
      if (isSpoken) {
        const u = Math.min(1, Math.max(0, (t - (w.start - 0.03)) / 0.12));
        const ws = 1 + 0.07 * Math.sin(u * Math.PI * 0.5);
        ctx.scale(ws, ws);
        // Soft highlight pill under active spoken word
        roundRect(ctx, -w.width / 2 - 8 * scale, -fontSize * 0.54, w.width + 16 * scale, fontSize * 1.08, 12 * scale);
        ctx.fillStyle = 'rgba(245, 192, 66, 0.20)';
        ctx.fill();
      }

      ctx.font = fontSpec;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7 * scale;
      ctx.strokeStyle = 'rgba(8, 6, 4, 0.92)';
      ctx.strokeText(w.disp, 0, 0);

      if (isSpoken) {
        ctx.fillStyle = '#FFD54F';
      } else if (w.key) {
        ctx.fillStyle = wasSpoken ? '#F5D580' : '#FFE49C';
      } else {
        ctx.fillStyle = wasSpoken ? '#FFFFFF' : 'rgba(245, 240, 232, 0.86)';
      }
      ctx.fillText(w.disp, 0, 0);
      ctx.restore();

      x += w.width + spaceW;
    }
  });

  ctx.restore();
}
