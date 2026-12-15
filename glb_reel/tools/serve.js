// Shared headless Chrome (D3D11 GPU) launcher that serves glb_reel/ at http://film.local/
const path = require('path');
const fs = require('fs');
const NM = path.resolve(__dirname, '../../human3d_film/node_modules');
const puppeteer = require(path.join(NM, 'puppeteer-core'));
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream',
  '.fbx': 'application/octet-stream', '.bin': 'application/octet-stream', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
};

async function open(entry, W = 1080, H = 1920, query = '') {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
      '--no-sandbox', `--window-size=${W},${H}`, '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
    defaultViewport: { width: W, height: H, deviceScaleFactor: 1 }, protocolTimeout: 900000,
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
    const f = path.join(ROOT, p);
    if (!fs.existsSync(f)) { console.error('404', p); return req.respond({ status: 404, body: '' }); }
    req.respond({ status: 200, contentType: MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.goto(`http://film.local/${entry}?w=${W}&h=${H}${query ? '&' + query : ''}`);
  return { browser, page };
}
module.exports = { open, ROOT, NM };
