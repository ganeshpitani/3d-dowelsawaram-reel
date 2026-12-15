const path = require('path');
const esbuild = require(path.resolve(__dirname, '../human3d_film/node_modules/esbuild'));

esbuild.build({
  entryPoints: [path.join(__dirname, 'src/main.jsx')],
  bundle: true,
  outfile: path.join(__dirname, 'dist/bundle.js'),
  format: 'iife',
  jsx: 'automatic',
  loader: { '.js': 'jsx' },
  nodePaths: [path.resolve(__dirname, '../human3d_film/node_modules')],
  define: { 'process.env.NODE_ENV': '"production"' },
  minifySyntax: true,
  logLevel: 'info',
}).catch(() => process.exit(1));
