// Renders a list of specific frame numbers to PNGs in one Chrome session and builds a contact sheet.
// usage: node proof.js <out_dir> [--w 540 --h 960] <f1> <f2> ...
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const outDir = args[0] || 'proofs';
const gi = (k, d) => { const i = args.indexOf(k); return i >= 0 ? parseInt(args[i + 1]) : d; };
const W = gi('--w', 540), H = gi('--h', 960);
const frames = [];
for (let i = 1; i < args.length; i++) {
  if (args[i] === '--w' || args[i] === '--h') { i++; continue; }
  const n = parseInt(args[i]);
  if (!isNaN(n)) frames.push(n);
}
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = __dirname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream' };

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
      '--no-sandbox', `--window-size=${W},${H}`, '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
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
    const p = decodeURIComponent(u.pathname); if (p.endsWith('.json') && p.startsWith('/assets/clips')) {}
    if (p === '/favicon.ico') return req.respond({ status: 204, body: '' });
    const f = path.join(ROOT, p);
    if (!fs.existsSync(f)) { console.error('404', p); return req.respond({ status: 404, body: '' }); }
    req.respond({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto(`http://film.local/index.html?w=${W}&h=${H}${process.env.Q ? '&' + process.env.Q : ''}`);
  await page.waitForFunction('window.filmReady === true', { timeout: 120000 });
  const info = await page.evaluate('window.filmInfo()');
  console.error('[info]', JSON.stringify(info));
  const t0 = Date.now();
  for (const f of frames) {
    const b64 = await page.evaluate(`window.renderFrame(${f}, 1)`);
    fs.writeFileSync(path.join(outDir, `f${String(f).padStart(5, '0')}.png`), Buffer.from(b64, 'base64'));
    console.error(`rendered f=${f} (t=${(f/30).toFixed(2)}s)`);
  }
  await browser.close();
  console.error(`done ${frames.length} proof frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
})().catch(e => { console.error(e); process.exit(1); });
