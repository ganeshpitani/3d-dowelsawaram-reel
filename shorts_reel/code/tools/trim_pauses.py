# shorten every pause longer than MAX s to MAX s (cut from the middle of the pause, 15 ms crossfade). usage: in.wav out.wav [max]
import sys, subprocess, numpy as np
src, dst = sys.argv[1], sys.argv[2]; MAX = float(sys.argv[3]) if len(sys.argv) > 3 else 0.35
sr = 24000
x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', src, '-f', 's16le', '-ac', '1', '-ar', str(sr), '-']), np.int16).astype(np.float32)
hop = sr // 100; e = np.array([np.sqrt((x[i:i + hop] ** 2).mean()) for i in range(0, len(x) - hop, hop)]); thr = e.max() * 0.02
runs, s = [], None
for i, v in enumerate(e):
    if v < thr and s is None: s = i
    if v >= thr and s is not None: runs.append((s, i)); s = None
keep, pos, cut = [], 0, 0.0; xf = int(0.015 * sr)
for a, b in runs:
    if a == 0: continue
    L = (b - a) / 100
    if L <= MAX: continue
    c0, c1 = int(a * hop + MAX / 2 * sr), int(b * hop - MAX / 2 * sr)   # keep MAX/2 of silence on each side, drop the middle
    keep.append((pos, c0)); pos = c1; cut += L - MAX
keep.append((pos, len(x)))
out = np.concatenate([x[a:b] * np.concatenate([np.linspace(0, 1, min(xf, b - a)), np.ones(max(0, b - a - 2 * xf)), np.linspace(1, 0, min(xf, b - a))])[: b - a] if i else x[a:b] for i, (a, b) in enumerate(keep)])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', dst], input=out.astype(np.int16).tobytes(), check=True)
print(f'{len(x) / sr:.2f}s -> {len(out) / sr:.2f}s, cut {cut:.2f}s in {len(keep) - 1} pauses')
