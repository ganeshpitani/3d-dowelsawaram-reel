import {camAt, setupAt} from '../src/engine/camera/camera';
import {stage} from '../src/engine/core/staging';
import {shotAt} from '../src/engine/core/clock';
for (const f of process.argv.slice(2).map(Number)) { const c = camAt(f / 30), st = stage(f), s = setupAt(f / 30);
  console.log(f, shotAt(f).name, c.key, 'cam', c.p.toArray().map((v) => v.toFixed(2)).join(','), st.people.map((p) => p.who + '@' + p.p.map((v) => v.toFixed(2)).join(',')).join(' '), 't0', s.t0.toFixed(3)); }
