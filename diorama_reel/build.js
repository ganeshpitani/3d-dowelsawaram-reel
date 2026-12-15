const path = require('path');
const NM = path.resolve(__dirname, '../human3d_film/node_modules');
const entries = process.argv.slice(2).length ? process.argv.slice(2) : ['main'];
Promise.all(entries.map(e => require(path.join(NM, 'esbuild')).build({
  entryPoints: [path.join(__dirname, `src/${e}.js`)], bundle: true, outfile: path.join(__dirname, `dist/${e}.js`),
  format: 'iife', nodePaths: [NM], minifySyntax: true, logLevel: 'warning',
}))).catch(() => process.exit(1));
