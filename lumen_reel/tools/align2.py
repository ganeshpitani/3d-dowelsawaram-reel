# Per-phrase forced alignment of the EXISTING script.txt against the EXISTING wav.
# Each script phrase is bound to its measured speech island(s); faster-whisper is run on just that window
# with the exact phrase as prompt (stops it translating Tanglish to English); its words are mapped back to the
# script words; unmatched words are placed by syllable weight between matched anchors; the first word of each
# phrase is pinned to the acoustic island onset. Output words.json + phrases.json.
import sys, re, json, wave, difflib, subprocess, hashlib
import numpy as np
from faster_whisper import WhisperModel

ROOT, OUT = sys.argv[1], sys.argv[2]
WAV = ROOT + "/Generated Audio December 13, 2026 - 4_04PM.wav"
FPS = 30
isl = json.load(open(OUT + "/islands.json"))
islands, dur = isl["islands"], isl["duration"]

script = open(ROOT + "/script.txt", encoding="utf-8").read()
lines = {int(m.group(1)): m.group(2).strip() for m in re.finditer(r"^\s*\[(\d+)\]\s*(.+)$", script, re.M)}
# Phrase split = sentence/ellipsis boundaries inside each script line (pure text split, words untouched)
phrases = []
for li in sorted(lines):
    parts = re.split(r"(?<=[.?!])\s+|(?<=\.\.\.)\s+", lines[li])
    for p in parts:
        if p.strip(): phrases.append({"line": li, "text": p.strip()})
# Coarse windows measured at 10 ms from the same file (phrase -> acoustic window), refined to island edges below
COARSE = [(0.00,1.92),(2.41,4.61),(5.07,5.71),(6.43,6.84),(7.40,9.04),(10.20,13.58),(14.14,14.88),(15.59,17.24),
          (18.58,20.37),(21.15,23.25),(23.97,25.46),(26.55,28.08),(29.03,31.24),(31.87,34.41),(35.09,36.54),
          (37.48,38.82),(39.48,42.05),(42.77,44.80),(45.80,46.66),(46.95,49.57),(50.35,52.57),(53.49,55.54),
          (56.11,56.90),(57.83,59.36),(60.25,62.90),(63.71,66.25),(66.90,69.68),(70.61,73.73),(74.76,78.93),
          (79.87,82.19),(83.06,85.09),(85.88,87.83)]
# script phrase split gives some extra splits (commas don't split; ellipsis does) -> merge to match COARSE count
def merge_to(phr, n):
    # [1] is split into "Godavari jillallo chala intlo, oka..." as one sentence, but audio has a pause at the comma
    out = []
    for p in phr:
        if p["text"].startswith("Godavari jillallo chala intlo,"):
            a, b = p["text"].split(", ", 1)
            out += [{"line": p["line"], "text": a + ","}, {"line": p["line"], "text": b}]
        elif p["text"].startswith("Ade technique tho,"):
            a, b = p["text"].split(", ", 1)
            out += [{"line": p["line"], "text": a + ","}, {"line": p["line"], "text": b}]
        elif p["text"].startswith("Kani problem enti ante"):
            out.append(p)
        else:
            out.append(p)
    return out
phrases = merge_to(phrases, len(COARSE))
# merge [6] first two sentence pieces if needed
assert len(phrases) == len(COARSE), (len(phrases), [p["text"] for p in phrases])

def refine(a, b):
    ov = [i for i in islands if i[1] > a - 0.05 and i[0] < b + 0.05]
    return (min(i[0] for i in ov), max(i[1] for i in ov)) if ov else (a, b)

pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", WAV, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                     capture_output=True).stdout
aud = np.frombuffer(pcm, dtype=np.float32)
x16 = aud.astype(np.float64)
DB = np.array([20*np.log10(np.sqrt(np.mean(x16[i:i+160]**2))+1e-9) for i in range(0, len(x16)-160, 160)])
PK = DB.max()
model = WhisperModel("medium", device="cpu", compute_type="int8")
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
def syl(w):
    c = norm(w)
    if c.isdigit(): return 3 if len(c) >= 4 else 2
    return max(1, len(re.findall(r"[aeiouy]+", c)))

allw = []; report = []
for k, (p, (ca, cb)) in enumerate(zip(phrases, COARSE)):
    a, b = refine(ca, cb)
    if k > 0: a = max(a, COARSE[k - 1][1] + 0.02)          # island shared with previous phrase -> clip
    if k + 1 < len(COARSE): b = min(b, COARSE[k + 1][0] - 0.02)
    if k > 0 and a > ca: a = ca if ca > COARSE[k - 1][1] else a
    # skip inhaled breaths (~-40 dB, high ZCR): voiced onset = first 10 ms frame within 24 dB of peak
    c = int(a * 100)
    while c < len(DB) and DB[c] < PK - 24 and c / 100 < b - 0.2: c += 1
    a = c / 100
    pad = 0.12
    s0 = max(0, a - pad); s1 = min(dur, b + pad)
    seg = aud[int(s0 * 16000):int(s1 * 16000)]
    seg = np.concatenate([seg, np.zeros(8000, np.float32)])
    sw = p["text"].split()
    res, _ = model.transcribe(seg, language="en", word_timestamps=True, initial_prompt=p["text"],
                              beam_size=5, condition_on_previous_text=False, vad_filter=False,
                              temperature=0.0)
    ww = [{"t": w.word.strip(), "s": s0 + w.start, "e": s0 + w.end} for s in res for w in s.words]
    A = [norm(x) for x in sw]; B = [norm(x["t"]) for x in ww]
    match = [None] * len(A)
    sm = difflib.SequenceMatcher(None, A, B, autojunk=False)
    for tag, a0, a1, b0, b1 in sm.get_opcodes():
        if tag == "equal":
            for q in range(a1 - a0): match[a0 + q] = b0 + q
        elif tag == "replace":
            last = -1
            for ia in range(a0, a1):
                best, bj = 0, None
                for jb in range(max(b0, last + 1), b1):
                    r = difflib.SequenceMatcher(None, A[ia], B[jb]).ratio()
                    if r > best: best, bj = r, jb
                if best >= 0.5: match[ia] = bj; last = bj
    st = [None] * len(sw); en = [None] * len(sw)
    for q, m in enumerate(match):
        if m is not None:
            st[q] = min(max(ww[m]["s"], a), b - 0.05); en[q] = min(max(ww[m]["e"], st[q] + 0.06), b)
    st[0] = a  # first word of the island starts exactly on the acoustic onset
    if en[0] is None or en[0] <= a: en[0] = None
    # interpolate unmatched
    q = 0
    while q < len(sw):
        if st[q] is None:
            j = q
            while j < len(sw) and st[j] is None: j += 1
            t0 = en[q - 1] if en[q - 1] is not None else st[q - 1] + 0.1
            t1 = st[j] if j < len(sw) else b
            if t1 <= t0: t0 = st[q - 1] + (t1 - st[q - 1]) * 0.5
            wts = [syl(sw[r]) for r in range(q, j)]; tot = sum(wts); acc = 0
            for r in range(q, j):
                st[r] = t0 + (t1 - t0) * acc / tot; acc += wts[r - q]; en[r] = t0 + (t1 - t0) * acc / tot
            q = j
        else: q += 1
    for q in range(1, len(sw)):
        c = int(round(st[q] * 100)); lo, hi = max(c - 8, 0), min(c + 9, len(DB))
        win = DB[lo:hi]
        if len(win) > 3:
            v = lo + int(np.argmin(win))
            if DB[max(lo-4,0):min(hi+4,len(DB))].max() - DB[v] >= 4.0:
                # onset = first frame after the valley where energy rises >= 2 dB above valley
                o = v
                while o + 1 < len(DB) and DB[o + 1] < DB[v] + 2.0 and o - v < 6: o += 1
                st[q] = o / 100
    for q in range(1, len(sw)):
        st[q] = max(st[q], st[q - 1] + 0.06)
    for q in range(len(sw)):
        nxt = st[q + 1] if q + 1 < len(sw) else b
        en[q] = nxt if q + 1 < len(sw) else b   # words are contiguous inside the island; last ends at island end
    nm = sum(m is not None for m in match)
    report.append({"k": k, "line": p["line"], "text": p["text"], "start": round(a, 3), "end": round(b, 3),
                   "matched": f"{nm}/{len(sw)}", "heard": " ".join(x["t"] for x in ww)})
    for q, w in enumerate(sw):
        allw.append({"text": w, "line": p["line"], "phrase": k, "start": round(st[q], 3), "end": round(en[q], 3),
                     "matched": match[q] is not None})
    print(f"[{k:2d}] {a:6.2f}-{b:6.2f} {nm}/{len(sw)}  {p['text']}\n      heard: {report[-1]['heard']}", file=sys.stderr)

KEYS = {"cotton", "arthur", "godavari", "dowleswaram", "anicut", "1833", "1847", "1852", "kallanai", "karikala",
        "isuka", "10", "lakh", "rice", "bowl", "dokkala", "karuvu", "dora", "british", "britisher", "survey", "waste",
        "2000", "museum", "canals", "pachani", "kastam", "samudram", "annam"}
for i, w in enumerate(allw):
    w["i"] = i; w["frame"] = int(round(w["start"] * FPS)); w["key"] = norm(w["text"]) in KEYS
# integrity: words concatenated == script lines verbatim
for li in lines:
    assert " ".join(w["text"] for w in allw if w["line"] == li) == lines[li], li
json.dump(allw, open(OUT + "/words.json", "w"), indent=1)
json.dump(report, open(OUT + "/phrases.json", "w"), indent=1)
print("words", len(allw), "matched", sum(w["matched"] for w in allw), file=sys.stderr)
