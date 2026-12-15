import {camAt} from '../src/engine/camera/camera';
const fr = process.argv.slice(2).map(Number);
for (const f of fr) { const c = camAt(f / 30); console.log(f, c.key, c.p.toArray().map((v) => v.toFixed(2)).join(','), 'fov', c.fov.toFixed(1)); }
