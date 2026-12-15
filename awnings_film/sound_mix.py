# Builds the final audio mix: narration WAV (crisp, normalized) + subtle cue-synced foley/ambient bed.
import subprocess, math, numpy as np, wave, os, sys

SR = 48000
NARR = sys.argv[1]
OUT = sys.argv[2]

# Load narration resampled to 48kHz stereo float32
raw = subprocess.run([
    "ffmpeg", "-y", "-loglevel", "error", "-i", NARR,
    "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"
], capture_output=True, check=True).stdout
voice = np.frombuffer(raw, dtype=np.float32).copy()
N = len(voice)
dur = N / SR
t = np.arange(N, dtype=np.float32) / SR

# Normalize voice peak to -1.5 dBFS
v_peak = np.max(np.abs(voice)) + 1e-6
voice = voice * (0.84 / v_peak)

# Smooth speech envelope for ducking the bed (-14 dB under voice)
win = int(SR * 0.08)
env = np.convolve(np.abs(voice), np.ones(win, dtype=np.float32) / win, mode="same")
duck = np.clip(1.0 - np.clip(env * 8.0, 0.0, 1.0) * 0.58, 0.35, 1.0)

rng = np.random.default_rng(54)
noise = rng.standard_normal(N).astype(np.float32)

def lowpass(x, alpha):
    # fast vectorized leaky integrator approximation via FFT
    freqs = np.fft.rfftfreq(len(x), 1.0 / SR)
    X = np.fft.rfft(x)
    H = 1.0 / np.sqrt(1.0 + (freqs / alpha) ** 2)
    return np.fft.irfft(X * H, n=len(x)).astype(np.float32)

def bandpass(x, f1, f2):
    freqs = np.fft.rfftfreq(len(x), 1.0 / SR)
    X = np.fft.rfft(x)
    H = (freqs >= f1) & (freqs <= f2)
    # smooth edges
    W = np.exp(-0.5 * ((np.log2(np.maximum(freqs, 1.0) / math.sqrt(f1 * f2))) / 0.7) ** 2)
    return np.fft.irfft(X * W, n=len(x)).astype(np.float32)

bedL = np.zeros(N, dtype=np.float32)
bedR = np.zeros(N, dtype=np.float32)

def add_seg(sig, t0, t1, gain=0.1, fade=0.35, pan=0.0):
    i0 = max(0, int(t0 * SR)); i1 = min(N, int(t1 * SR))
    if i1 <= i0: return
    L = i1 - i0
    w = np.ones(L, dtype=np.float32)
    f = min(int(fade * SR), L // 2)
    if f > 0:
        r = np.linspace(0, 1, f, dtype=np.float32)
        w[:f] *= r; w[-f:] *= r[::-1]
    s = sig[i0:i1] * w * gain
    bedL[i0:i1] += s * (0.7 - 0.3 * pan)
    bedR[i0:i1] += s * (0.7 + 0.3 * pan)

def add_hit(t0, freq=90.0, decay=0.45, gain=0.28, noise_mix=0.35):
    i0 = int(t0 * SR); L = int(decay * 3.5 * SR)
    if i0 < 0 or i0 >= N: return
    i1 = min(N, i0 + L); L = i1 - i0
    tt = np.arange(L, dtype=np.float32) / SR
    f = freq * np.exp(-tt * 6.0) + freq * 0.45
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) * np.exp(-tt / decay)
    thud = (tone + noise_mix * rng.standard_normal(L).astype(np.float32) * np.exp(-tt / (decay * 0.4))) * gain
    bedL[i0:i1] += thud; bedR[i0:i1] += thud

def add_bell(t0, f0=660.0, dur_s=2.2, gain=0.14):
    i0 = int(t0 * SR); L = int(dur_s * SR)
    if i0 < 0 or i0 >= N: return
    i1 = min(N, i0 + L); L = i1 - i0
    tt = np.arange(L, dtype=np.float32) / SR
    s = (np.sin(2*np.pi*f0*tt) * np.exp(-tt*1.8)
         + 0.45*np.sin(2*np.pi*f0*2.02*tt) * np.exp(-tt*3.2)
         + 0.2*np.sin(2*np.pi*f0*3.01*tt) * np.exp(-tt*4.5)) * gain
    bedL[i0:i1] += s; bedR[i0:i1] += s

water_n = bandpass(noise, 250, 2200)
wind_n = bandpass(noise, 120, 750)
rumble_n = lowpass(noise, 140)

# Warm cinematic tanpura/pad drone (D2 + A2 + D3, subtle, shifts brighter at 1852)
drone_dark = (0.5*np.sin(2*np.pi*73.42*t) + 0.35*np.sin(2*np.pi*110.0*t) + 0.15*np.sin(2*np.pi*146.83*t))
drone_bright = (0.45*np.sin(2*np.pi*73.42*t) + 0.35*np.sin(2*np.pi*110.0*t) + 0.25*np.sin(2*np.pi*146.83*t) + 0.15*np.sin(2*np.pi*185.0*t))

# 0.0-2.34: Wet street awning spill
add_seg(water_n, 0.55, 2.35, gain=0.16, fade=0.25, pan=0.25)
# 2.34-10.0: Pooja room — warm drone + brass temple bell on "Devudi pakkane" (5.08) and "gauravam" (8.24)
add_seg(drone_dark, 2.2, 10.0, gain=0.055, fade=0.6)
add_bell(5.08, 740.0, 2.4, 0.13)
add_bell(8.24, 620.0, 1.8, 0.09)
# 10.21-18.4: 1833 Famine — impact thud on "1833" + dry desert wind
add_hit(10.21, freq=78.0, decay=0.55, gain=0.32, noise_mix=0.4)
add_seg(wind_n, 10.1, 18.4, gain=0.14, fade=0.6)
add_seg(drone_dark, 10.2, 18.4, gain=0.05, fade=0.8)
# 18.51-23.9: Full Godavari river rushing to the sea
add_seg(water_n, 18.4, 23.9, gain=0.22, fade=0.4)
add_seg(rumble_n, 18.4, 23.9, gain=0.12, fade=0.4)
# 23.96-25.9: Single drop on dry cracked earth at 24.68
add_hit(24.68, freq=520.0, decay=0.08, gain=0.22, noise_mix=0.05)
# 26.01-31.6: Cotton riding horse along river — rhythmic hoofbeats stopping at 30.30
for ht in np.arange(26.15, 30.25, 0.27):
    add_hit(ht, freq=140.0, decay=0.06, gain=0.11, noise_mix=0.5)
add_seg(water_n, 26.0, 31.6, gain=0.08, fade=0.5)
# 31.83-37.0: Sand bed underwater rumble + stone block landing at 35.70
add_seg(rumble_n, 31.8, 37.0, gain=0.14, fade=0.4)
add_hit(35.70, freq=88.0, decay=0.35, gain=0.24, noise_mix=0.3)
# 37.11-45.2: Kallanai ancient weir water cascade + harmonic swell
add_seg(water_n, 37.1, 45.2, gain=0.18, fade=0.5)
add_seg(drone_bright, 37.2, 45.2, gain=0.06, fade=0.7)
add_hit(41.55, freq=110.0, decay=0.4, gain=0.2, noise_mix=0.15)
# 45.32-53.0: 1847 Dowleswaram construction — slam on 1847 + rhythmic masonry thuds
add_hit(46.90, freq=82.0, decay=0.48, gain=0.3, noise_mix=0.35)
for bt in np.arange(48.9, 52.5, 0.42):
    add_hit(bt, freq=130.0, decay=0.09, gain=0.12, noise_mix=0.45)
add_seg(water_n, 45.3, 52.9, gain=0.09, fade=0.4)
# 53.05-57.3: Officers council — table slam + metallic coin scatter at "waste" (54.72)
add_hit(54.72, freq=95.0, decay=0.25, gain=0.32, noise_mix=0.45)
for ct in np.arange(54.78, 55.45, 0.07):
    add_bell(ct, 1800.0 + float(rng.integers(0, 900)), 0.14, 0.045)
add_seg(drone_dark, 53.0, 57.3, gain=0.06, fade=0.4)
# 57.44-63.5: 1852 Anicut Ready! Slam + triumphant sluice water roar
add_hit(57.44, freq=75.0, decay=0.55, gain=0.34, noise_mix=0.3)
add_seg(water_n, 60.1, 63.6, gain=0.26, fade=0.35)
add_seg(rumble_n, 60.1, 63.6, gain=0.16, fade=0.35)
add_seg(drone_bright, 57.5, 87.9, gain=0.075, fade=1.2)
# 63.59-74.2: Green transformation, 10 lakh acres, Rice Bowl
add_seg(water_n, 63.6, 70.0, gain=0.11, fade=0.6)
add_hit(67.70, freq=92.0, decay=0.45, gain=0.26, noise_mix=0.2)
add_hit(72.10, freq=104.0, decay=0.45, gain=0.24, noise_mix=0.15)
# 74.34-87.95: Cotton Museum, Cotton Dora statue, final warm meal
add_bell(80.80, 587.3, 2.8, 0.14)
add_bell(86.70, 440.0, 2.5, 0.11)

# Apply ducking to bed, sum with centered narration, soft-clip
mixL = np.tanh(voice + bedL * duck)
mixR = np.tanh(voice + bedR * duck)

pcm = np.stack([mixL, mixR], axis=1)
pcm16 = np.clip(pcm * 32767.0, -32768, 32767).astype(np.int16)
with wave.open(OUT, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(pcm16.tobytes())
print(f"Wrote {OUT} ({dur:.2f}s, 48kHz stereo)")
