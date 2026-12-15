# Force-aligns the EXISTING script.txt against the EXISTING wav (read-only, never modified).
# 1) 10 ms RMS envelope -> speech islands   2) faster-whisper word timestamps (script as prompt)
# 3) difflib alignment script-words <-> whisper-words   4) interpolate unmatched by syllables
# 5) snap every onset out of silence onto the island onset, quantise to 30 fps frames.
# Output: words.json  [{i,text,start,end,frame,line,key}], islands.json, phrases.json
import sys, re, json, wave, difflib, hashlib
import numpy as np

ROOT = sys.argv[1]            # folder holding script.txt + wav
OUT = sys.argv[2]
WAV = ROOT + "/Generated Audio December 13, 2026 - 4_04PM.wav"
FPS = 30

# ---------- script ----------
lines = []
for ln in open(ROOT + "/script.txt", encoding="utf-8"):
    m = re.match(r"\s*\[(\d+)\]\s*(.+)", ln)
    if m: lines.append((int(m.group(1)), m.group(2).strip()))
words = []
for li, txt in lines:
    for w in txt.split():
        words.append({"text": w, "line": li})
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())

# ---------- audio ----------
with wave.open(WAV) as wf:
    sr = wf.getframerate(); n = wf.getnframes(); ch = wf.getnchannels(); sw = wf.getsampwidth()
    raw = wf.readframes(n)
x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
if ch > 1: x = x.reshape(-1, ch).mean(1)
dur = n / sr
hop = sr // 100
rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2) + 1e-12) for i in range(0, len(x) - hop, hop)])
db = 20 * np.log10(rms)
thr = max(db.max() - 40, -50)
voiced = db > thr
# islands with 150 ms gap closing, min 60 ms
isl = []; i = 0
while i < len(voiced):
    if voiced[i]:
        j = i
        while j < len(voiced) and voiced[j]: j += 1
        isl.append([i / 100, j / 100]); i = j
    else: i += 1
merged = []
for a, b in isl:
    if merged and a - merged[-1][1] < 0.15: merged[-1][1] = b
    else: merged.append([a, b])
islands = [m for m in merged if m[1] - m[0] >= 0.06]

# ---------- whisper ----------
from faster_whisper import WhisperModel
model = WhisperModel("medium", device="cpu", compute_type="int8")
prompt = " ".join(t for _, t in lines)
import subprocess
pcm = subprocess.run(["ffmpeg","-v","error","-i",WAV,"-f","f32le","-ac","1","-ar","16000","-"],capture_output=True).stdout
aud16 = np.frombuffer(pcm, dtype=np.float32)
segs, _ = model.transcribe(aud16, language="en", word_timestamps=True, initial_prompt=prompt[:800],
                           vad_filter=False, beam_size=5, condition_on_previous_text=False)
ww = []
for s in segs:
    for w in s.words:
        ww.append({"text": w.word.strip(), "start": w.start, "end": w.end})
print("whisper words", len(ww), file=sys.stderr)

A = [norm(w["text"]) for w in words]; B = [norm(w["text"]) for w in ww]
# char-level fuzzy match per word using SequenceMatcher on token lists, then fuzzy within replace blocks
sm = difflib.SequenceMatcher(None, A, B, autojunk=False)
match = [None] * len(A)
for tag, a0, a1, b0, b1 in sm.get_opcodes():
    if tag == "equal":
        for k in range(a1 - a0): match[a0 + k] = b0 + k
    elif tag == "replace":
        for ia in range(a0, a1):
            best, bj = 0.0, None
            for jb in range(b0, b1):
                r = difflib.SequenceMatcher(None, A[ia], B[jb]).ratio()
                if r > best: best, bj = r, jb
            if best >= 0.6 and (ia == a0 or match[ia - 1] is None or bj > match[ia - 1]):
                match[ia] = bj
matched = sum(m is not None for m in match)
print("matched", matched, "/", len(A), file=sys.stderr)

def syl(w):
    c = norm(w)
    if c.isdigit(): return 3 if len(c) >= 4 else 2
    return max(1, len(re.findall(r"[aeiouy]+", c)))

starts = [ww[m]["start"] if m is not None else None for m in match]
ends = [ww[m]["end"] if m is not None else None for m in match]
# interpolate gaps by syllables between known anchors
k = 0
while k < len(starts):
    if starts[k] is None:
        j = k
        while j < len(starts) and starts[j] is None: j += 1
        t0 = ends[k - 1] if k > 0 else 0.0
        t1 = starts[j] if j < len(starts) else dur
        sy = [syl(words[q]["text"]) for q in range(k, j)]
        tot = sum(sy); acc = 0
        for q in range(k, j):
            starts[q] = t0 + (t1 - t0) * acc / tot
            acc += sy[q - k]
            ends[q] = t0 + (t1 - t0) * acc / tot
        k = j
    else: k += 1
# enforce monotonic
for q in range(1, len(starts)):
    starts[q] = max(starts[q], starts[q - 1] + 0.04)

def in_island(t):
    for a, b in islands:
        if a - 0.02 <= t <= b: return True
    return False
def next_onset(t):
    for a, b in islands:
        if a >= t - 0.02: return a
    return t
def prev_onset(t):
    best = None
    for a, b in islands:
        if a <= t + 0.02: best = a
    return best
# snap: start in silence -> next island onset; a start within 120 ms after an onset whose previous word
# ended before that onset -> the onset itself (first word of every speech island lands exactly on it)
snapped = 0
for q in range(len(starts)):
    s = starts[q]
    if not in_island(s):
        starts[q] = next_onset(s); snapped += 1
    po = prev_onset(starts[q])
    if po is not None and 0 < starts[q] - po < 0.12 and (q == 0 or starts[q - 1] < po - 0.02):
        starts[q] = po; snapped += 1
for q in range(1, len(starts)):
    starts[q] = max(starts[q], starts[q - 1] + 0.04)
for q in range(len(starts)):
    nxt = starts[q + 1] if q + 1 < len(starts) else dur
    e = ends[q] if ends[q] else nxt
    # end: clip to island end containing start, not past next start
    for a, b in islands:
        if a - 0.02 <= starts[q] <= b: e = min(max(e, starts[q] + 0.08), b); break
    ends[q] = min(e, nxt)
    if ends[q] <= starts[q]: ends[q] = min(nxt, starts[q] + 0.08)

KEYS = {"cotton", "arthur", "godavari", "dowleswaram", "anicut", "1833", "1847", "1852", "kallanai",
        "karikala", "isuka", "10", "lakh", "rice", "bowl", "dokkala", "karuvu", "dora", "british",
        "britisher", "survey", "waste", "2000", "museum", "canals", "pachani", "kastam", "samudram", "annam"}
out = []
for q, w in enumerate(words):
    out.append({"i": q, "text": w["text"], "line": w["line"], "start": round(starts[q], 3), "end": round(ends[q], 3),
                "frame": int(round(starts[q] * FPS)), "matched": match[q] is not None,
                "key": norm(w["text"]) in KEYS})
json.dump(out, open(OUT + "/words.json", "w"), indent=1)
json.dump({"duration": dur, "sr": sr, "frames": int(round(dur * FPS)), "thr_db": float(thr), "islands": islands,
           "wav_sha256": hashlib.sha256(open(WAV, "rb").read()).hexdigest(),
           "script_sha256": hashlib.sha256(open(ROOT + "/script.txt", "rb").read()).hexdigest()},
          open(OUT + "/islands.json", "w"), indent=1)
json.dump(ww, open(OUT + "/whisper_raw.json", "w"), indent=1)
print(f"dur {dur:.3f}s frames {int(round(dur*FPS))} islands {len(islands)} words {len(out)} snapped {snapped}", file=sys.stderr)
