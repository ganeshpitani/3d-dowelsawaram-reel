// Deterministic headless Chrome + D3D11 GPU frame printer & proof renderer.
// Usage:
//   node render.js --frames 0,1,30,75 proofs/chars [--w 1080 --h 1920] [--q "shot=viewer"]
//   node render.js <first> <count> <out.mp4|dir> [--png] [--w 1080 --h 1920]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const puppeteer = require(path.resolve(__dirname, '../human3d_film/node_modules/puppeteer-core'));
const ASSETS = path.resolve(__dirname, '../dora_3d_reel/assets'); // existing C++ character exports (read-only)

const args = process.argv.slice(2);
const gi = (k, d) => { const i = args.indexOf(k); return i >= 0 ? parseInt(args[i + 1], 10) : d; };
const gs = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };

const W = gi('--w', 1080), H = gi('--h', 1920), FPS = 30;
const queryExtra = gs('--q', process.env.Q || '');
const frameListStr = gs('--frames', '');
const png = args.includes('--png') || Boolean(frameListStr);

let framesToRender = [];
let out = 'out.mp4';
if (frameListStr) {
  framesToRender = frameListStr.split(',').map(x => parseInt(x.trim(), 10));
  const idx = args.indexOf('--frames');
  out = args[idx + 2] || 'proofs';
} else {
  const first = parseInt(args[0] || '0', 10);
  const count = parseInt(args[1] || '1', 10);
  out = args[2] || 'out.mp4';
  for (let f = first; f < first + count; f++) framesToRender.push(f);
}

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = __dirname;
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.bin': 'application/octet-stream'
};

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
      '--no-sandbox', `--window-size=${W},${H}`,
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding'
    ],
    defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
    protocolTimeout: 600000,
  });
  const page = await browser.newPage();
  page.on('console', m => console.error('[page]', m.text()));
  page.on('pageerror', e => { console.error('[pageerror]', e.message); process.exit(2); });
  await page.setRequestInterception(true);
  page.on('request', req => {
    const u = new URL(req.url());
    if (u.hostname !== 'film.local') return req.abort();
    const p = decodeURIComponent(u.pathname);
    if (p === '/favicon.ico') return req.respond({ status: 204, body: '' });
    const f = p.startsWith('/assets/') ? path.join(ASSETS, p.slice(8)) : path.join(ROOT, p);
    if (!fs.existsSync(f)) {
      console.error('404', p);
      return req.respond({ status: 404, body: '' });
    }
    req.respond({
      status: 200,
      contentType: MIME[path.extname(f)] || 'application/octet-stream',
      body: fs.readFileSync(f)
    });
  });

  const url = `http://film.local/index.html?w=${W}&h=${H}${queryExtra ? '&' + queryExtra : ''}`;
  await page.goto(url);
  await page.waitForFunction('window.filmReady === true', { timeout: 180000 });
  const info = await page.evaluate('window.filmInfo()');
  console.error('[info]', JSON.stringify(info));

  let ff = null;
  if (!png) {
    ff = spawn('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS),
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', out
    ], { stdio: ['pipe', 'inherit', 'inherit'] });
  } else {
    fs.mkdirSync(out, { recursive: true });
  }

  const t0 = Date.now();
  for (let idx = 0; idx < framesToRender.length; idx++) {
    const f = framesToRender[idx];
    const b64 = await page.evaluate(`window.renderFrame(${f}, ${png ? 1 : 0})`);
    const buf = Buffer.from(b64, 'base64');
    if (png) {
      fs.writeFileSync(path.join(out, `f${String(f).padStart(5, '0')}.png`), buf);
    } else if (!ff.stdin.write(buf)) {
      await new Promise(r => ff.stdin.once('drain', r));
    }
    if (idx % 30 === 0 || png) {
      const elapsed = Math.max(0.001, (Date.now() - t0) / 1000);
      console.error(`frame ${f} [${idx + 1}/${framesToRender.length}] (${((idx + 1) / elapsed).toFixed(2)} fps)`);
    }
  }
  if (ff) {
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
  }
  if (process.env.QA) fs.writeFileSync(process.env.QA, JSON.stringify(await page.evaluate('window.qaDump()')));
  await browser.close();
  console.error(`done ${framesToRender.length} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
})().catch(e => { console.error(e); process.exit(1); });
