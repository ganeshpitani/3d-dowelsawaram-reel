# per-frame (30 fps) mouth-open envelope from the normalized voice: band-passed RMS -> 0..1, plus onset flags
import subprocess, sys, json, numpy as np
src, out = sys.argv[1], sys.argv[2]
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-af', 'highpass=f=150,lowpass=f=3500', '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, np.float32)
hop = 1600; n = int(np.ceil(len(x) / hop))
env = []
for f in range(n):
    c = f * hop + hop // 2; seg = x[max(0, c - 1200): c + 1200]
    env.append(float(np.sqrt(np.mean(seg ** 2)) + 1e-9))
db = 20 * np.log10(np.array(env)); lo, hi = np.percentile(db, 20), np.percentile(db, 97)
v = np.clip((db - lo) / (hi - lo), 0, 1)
json.dump({'fps': 30, 'mouth': [round(float(a), 3) for a in v]}, open(out, 'w'))
print(n, 'frames', lo, hi)
