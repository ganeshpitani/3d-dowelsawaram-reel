const fs = require('fs'); const path = require('path');
const { open, ROOT } = require('./serve');
(async () => {
  const flip = process.argv[2] === 'flip';
  fs.writeFileSync(path.join(ROOT, 'convert.html'), '<!DOCTYPE html><html><body><script src="/dist/convert.js"></script></body></html>');
  const { browser, page } = await open('convert.html', 512, 512);
  await page.waitForFunction('window.convReady === true');
  const r = await page.evaluate(`window.runConvert(${flip})`);
  fs.writeFileSync(path.join(ROOT, 'assets/cotton.glb'), Buffer.from(r.b64, 'base64'));
  fs.writeFileSync(path.join(ROOT, 'assets/cotton_report.json'), JSON.stringify(r.report, null, 1));
  console.log(JSON.stringify({ ...r.report, boneNames: r.report.boneNames.length }, null, 1));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
