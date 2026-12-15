// 2-second rule checker: lists every visual beat (camera move start / cut, prop pop-in, act or expression change, car start) and the longest gap.
import {stage} from '../src/engine/core/staging';
import {TOTAL, shotAt} from '../src/engine/core/clock';
import {TAKES} from '@story/takes';
import {CUTS} from '../src/engine/camera/camera';
const ev: [number, string][] = [];
for (const t of TAKES) t.keys.forEach((k, j) => { if (j) ev.push([k.at - (k.lead ?? 0.15), `cam ${t.name}${j} ${k.move ?? 'arc'}`]); });
CUTS.forEach((c) => ev.push([c, 'cut']));
let prev: any = null;
for (let f = 0; f < TOTAL; f++) {
  const st = stage(f), sig = {
    acts: st.people.map((p) => p.who + ':' + p.act + '/' + p.expr).join(' '),
    boards: st.props.boards.filter((b) => b.k > 0.05).map((b) => b.id + (b.cal ?? '')).join(' '),
    cans: JSON.stringify(Object.entries(st.props).filter(([k]) => k !== 'boards').map(([k, v]) => [k, Array.isArray(v) ? (v as any[]).map((x) => typeof x === 'number' ? Math.round(x * 2) : (x.k > 0.05)) : typeof v === 'number' ? Math.round(v * 2) : v])), door: false,
    cars: st.cars.map((c) => c.p[0].toFixed(0)).join(','), shot: shotAt(f).name};
  if (prev && prev.shot === sig.shot) {
    if (sig.acts !== prev.acts) ev.push([f / 30, 'act ' + sig.acts.split(' ').filter((x: string) => !prev.acts.includes(x)).join(' ')]);
    if (sig.boards !== prev.boards) ev.push([f / 30, 'board ' + sig.boards.split(' ').filter((x: string) => !prev.boards.split(' ').includes(x)).join(' ')]);
    if (sig.cans !== prev.cans || sig.door !== prev.door) ev.push([f / 30, 'prop']);
    if (sig.cars !== prev.cars && !(prev as any).carsMoving) { ev.push([f / 30, 'car moves']); (sig as any).carsMoving = true; } else if (sig.cars !== prev.cars) (sig as any).carsMoving = true;
  }
  prev = sig;
}
ev.sort((a, b) => a[0] - b[0]);
const T = [0, ...ev.map((e) => e[0]), TOTAL / 30]; let worst: [number, number, number] = [0, 0, 0];
for (let i = 1; i < T.length; i++) { const g = T[i] - T[i - 1]; if (g > worst[0]) worst = [g, T[i - 1], T[i]]; if (g > 2.0) console.log(`GAP ${g.toFixed(2)} s  ${T[i - 1].toFixed(2)} -> ${T[i].toFixed(2)}  (${shotAt(T[i - 1] * 30).name})`); }
if (process.argv.includes('--list')) for (const e of ev) console.log(e[0].toFixed(2), e[1]);
console.log(`${ev.length} beats in ${(TOTAL / 30).toFixed(1)} s; longest gap ${worst[0].toFixed(2)} s (${worst[1].toFixed(2)}-${worst[2].toFixed(2)})`);
