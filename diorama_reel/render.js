// node render.js --frames 0,90,200 proofs/x   |   node render.js 0 300 out.mp4   (env QA=qa.json, Q="nocap")
const path = require('path'); const fs = require('fs'); const { spawn } = require('child_process');
const { open } = require('./tools/serve');
const a = process.argv.slice(2), fi = a.indexOf('--frames');
let frames = [], out, png = fi >= 0;
if (png) { frames = a[fi + 1].split(',').map(Number); out = a[fi + 2] || 'proofs'; }
else { const s = +a[0], n = +a[1]; for (let f = s; f < s + n; f++) frames.push(f); out = a[2]; }
(async () => {
  const { browser, page } = await open('index.html', 1080, 1920, process.env.Q || '');
  await page.waitForFunction('window.filmReady === true', { timeout: 300000 });
  console.error('[info]', JSON.stringify(await page.evaluate('window.filmInfo()')));
  let ff = null;
  if (!png) ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', 'pipe:0',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  else fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i], buf = Buffer.from(await page.evaluate(`window.renderFrame(${f}, ${png ? 1 : 0})`), 'base64');
    if (png) fs.writeFileSync(path.join(out, `f${String(f).padStart(4, '0')}.png`), buf);
    else if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 30 === 0 || png) console.error(`frame ${f} ${i + 1}/${frames.length} ${((i + 1) / ((Date.now() - t0) / 1000)).toFixed(2)} fps`);
  }
  if (ff) { ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  if (process.env.QA) fs.writeFileSync(process.env.QA, JSON.stringify(await page.evaluate('window.qaDump()')));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
