const path = require('path');
const NM = path.resolve(__dirname, '../human3d_film/node_modules');
require(path.join(NM, 'esbuild')).build({
  entryPoints: [path.join(__dirname, 'src/main.jsx')], bundle: true, outfile: path.join(__dirname, 'dist/bundle.js'),
  format: 'iife', jsx: 'automatic', loader: { '.js': 'jsx' }, nodePaths: [NM],
  define: { 'process.env.NODE_ENV': '"production"' }, minifySyntax: true, logLevel: 'warning',
}).catch(() => process.exit(1));
