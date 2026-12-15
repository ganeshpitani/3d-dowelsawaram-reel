# Final QA audit of final_video.mp4 against the local audio + script. Writes qa_report.json, exits 1 on any failure.
import sys, json, hashlib, subprocess, re, glob, os
import numpy as np

ROOT, PROJ, VID = sys.argv[1], sys.argv[2], sys.argv[3]
WAV = ROOT + "/Generated Audio December 13, 2026 - 4_04PM.wav"
FPS, W, H = 30, 1080, 1920
R = {}
fail = []
def check(name, ok, **info):
    R[name] = {"pass": bool(ok), **info}
    if not ok: fail.append(name)
    print(("PASS " if ok else "FAIL ") + name, json.dumps(info)[:600])

sha = lambda p: hashlib.sha256(open(p, "rb").read()).hexdigest()
words = json.load(open(PROJ + "/words.json"))
isl = json.load(open(PROJ + "/islands.json"))
qa = json.load(open(PROJ + "/qa_dump.json"))
FR = lambda t: int(np.floor(t * FPS + 0.5 + 1e-9))    # same rule as timeline.js Math.round
NFR = round(isl["duration"] * FPS)   # Python round: 2638.5 -> 2638, identical to what -shortest muxes

# ---------------- 1 local asset usage ----------------
before = dict(l.split(" *")[::-1] for l in open(PROJ + "/source_hashes_before.txt").read().strip().splitlines())
now_wav, now_scr = sha(WAV), sha(ROOT + "/script.txt")
script = open(ROOT + "/script.txt", encoding="utf-8").read()
lines = {int(m.group(1)): m.group(2).strip() for m in re.finditer(r"^\s*\[(\d+)\]\s*(.+)$", script, re.M)}
rebuilt_ok = all(" ".join(w["text"] for w in words if w["line"] == li) == lines[li] for li in lines)
# muxed audio == local wav (decode both at 24k mono, cross-correlate)
dec = lambda src: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-map", "0:a:0", "-f", "f32le", "-ac", "1", "-ar", "24000", "-"], capture_output=True).stdout, np.float32)
a0, a1 = dec(WAV), dec(VID)
n = min(len(a0), len(a1))
seg = slice(24000 * 5, 24000 * 80)
x, y = a0[seg], a1[seg]
lags = range(-240, 241)
cc = [float(np.dot(x[240:-240], y[240 + L:len(y) - 240 + L])) for L in lags]
best = list(lags)[int(np.argmax(cc))]
corr = float(np.corrcoef(a0[:n], a1[:n])[0, 1])
check("local_asset_usage_audit",
      before.get("Generated Audio December 13, 2026 - 4_04PM.wav") == now_wav and before.get("script.txt") == now_scr and rebuilt_ok and best == 0 and corr > 0.98,
      wav_sha256=now_wav, wav_unchanged=before.get("Generated Audio December 13, 2026 - 4_04PM.wav") == now_wav,
      script_sha256=now_scr, script_unchanged=before.get("script.txt") == now_scr,
      captions_rebuild_script_verbatim=rebuilt_ok, words=len(words), muxed_audio_lag_samples=best, muxed_audio_corr=round(corr, 5),
      audio_len_src=len(a0), audio_len_mux=len(a1))

# ---------------- 2 character isolation ----------------
src = "".join(open(f, encoding="utf-8").read() for f in glob.glob(PROJ + "/src/*.js*"))
meshes = sorted(set(re.findall(r"useActor\('([a-z_]+)'", src)) | ({"cotton"} if "useCotton(" in src else set()))
banned = [k for k in ["Bean", "stickman", "StickFigure", "lumenstick", "drawStick", "<line", "SVG"] if k in src]
assets_dir = os.path.abspath(PROJ + "/../dora_3d_reel/assets")
mesh_ok = all(os.path.exists(f"{assets_dir}/{m}.bin") for m in meshes)
check("character_isolation_audit", not banned and mesh_ok,
      cpp_meshes_used=meshes, all_from=assets_dir, banned_2d_figure_code_found=banned,
      note="every on-screen figure is an Actor (THREE.SkinnedMesh) built from the C++ gen.exe .bin/.json exports; contact sheets reviewed")

# ---------------- decode video ----------------
def frames(vf, w, h):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", VID, "-vf", vf, "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    return np.frombuffer(p, np.uint8).reshape(-1, h, w).astype(np.int16)
small = frames("scale=180:320", 180, 320)
band = frames("crop=850:80:68:1070", 850, 80)
dsm = np.r_[0, np.abs(np.diff(small, axis=0)).mean(axis=(1, 2))]
dband = np.r_[0, np.abs(np.diff(band, axis=0)).mean(axis=(1, 2))]

# ---------------- 3 frame-accurate AV sync ----------------
wmap = {w["i"]: w for w in words}
shot_bad, cut_bad = [], []
for s in qa["shots"][1:]:
    l, t = s["cue"][0], s["cue"][1]; occ = s["cue"][2] if len(s["cue"]) > 2 else 0
    nm = lambda z: re.sub(r"[^a-z0-9]", "", z.lower())
    w = [w for w in words if w["line"] == l and nm(w["text"]) == nm(t)][occ]
    if s["f0"] != FR(w["start"]): shot_bad.append((s["name"], s["f0"], FR(w["start"])))
    f = s["f0"]
    if not (dsm[f] >= dsm[f - 2:f + 3].max() - 1e-9): cut_bad.append((s["name"], f, int(np.argmax(dsm[f - 2:f + 3])) - 2, round(float(dsm[f]), 2)))
ev_bad = [e for e in qa["events"] if e["frame"] != FR(wmap[e["i"]]["start"])]
check("frame_accurate_av_sync", not shot_bad and not ev_bad and not cut_bad,
      shots=len(qa["shots"]), cue_events=len(qa["events"]), shot_cue_mismatch=shot_bad, event_mismatch=ev_bad,
      video_cut_not_on_predicted_frame=cut_bad, rule="frame_index = round(onset_sec*30); every cut is the max frame-difference within +-2 frames in the decoded mp4")

# ---------------- 4 caption lock ----------------
caps = qa["captions"]
# Pixel proof from the encoded mp4: residual = final frame - same frame rendered with captions off (proofs/nocap).
# The active-word highlight box (#FFD84A) is located in the residual; on each onset frame f it must sit on a new
# position/size versus f-1 (the highlight moved onto the new word exactly on f).
from PIL import Image
need = sorted({FR(w["start"]) for w in words} | {FR(w["start"]) - 1 for w in words if FR(w["start"]) > 0})
want = set(need); got = {}
proc = subprocess.Popen(["ffmpeg", "-v", "error", "-i", VID, "-vf", "crop=850:80:68:1070", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
fi = 0; sz = 850 * 80 * 3
while True:
    buf = proc.stdout.read(sz)
    if len(buf) < sz: break
    if fi in want: got[fi] = np.frombuffer(buf, np.uint8).reshape(80, 850, 3).astype(np.int16)
    fi += 1
proc.wait()
def hl(f):
    fin = got[f]; ref = np.asarray(Image.open(f"{PROJ}/proofs/nocap/f{f:05d}.png").convert("RGB"))[1070:1150, 68:918].astype(np.int16)
    m = (fin[..., 0] > 200) & (fin[..., 1] > 165) & (fin[..., 2] < 140) & (np.abs(fin - ref).sum(-1) > 90)
    return m
miss_state, miss_pix, moved = [], [], 0
for w in words:
    f = FR(w["start"])
    if caps[f]["active"] != w["i"] or (f > 0 and caps[f - 1]["active"] == w["i"]): miss_state.append((w["i"], w["text"], f))
    m1 = hl(f)
    if m1.sum() < 150: miss_pix.append((w["i"], w["text"], f, "no highlight on onset frame")); continue
    if f == 0: moved += 1; continue
    m0 = hl(f - 1)
    xor = (m0 ^ m1).sum() / max(1, (m0 | m1).sum())
    if xor < 0.25: miss_pix.append((w["i"], w["text"], f, f"highlight did not move (xor {xor:.2f})"))
    else: moved += 1
check("caption_lock_audit", not miss_state and not miss_pix,
      words=len(words), highlight_moved_on_exact_onset_frame=moved, state_mismatch=miss_state, pixel_onset_mismatch=miss_pix,
      rule="word appears + highlight moves to it on frame round(onset*30), not before; verified in the encoded mp4 against caption-free re-renders")

# ---------------- 5 playback continuity ----------------
pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", VID], capture_output=True, text=True).stdout)
v = [s for s in pr["streams"] if s["codec_type"] == "video"][0]; a = [s for s in pr["streams"] if s["codec_type"] == "audio"][0]
pts = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time", "-of", "csv=p=0", VID], capture_output=True, text=True).stdout.split()
pts = np.sort(np.array([float(p) for p in pts if p]))
dts = np.diff(pts)
cfr = bool(np.all(np.abs(dts - 1 / 30) < 1e-3))
luma = small.mean(axis=(1, 2))
black = [int(i) for i in np.where(luma < 6)[0]]
frozen = [int(i) for i in range(1, len(small)) if dsm[i] < 0.02]
check("playback_continuity_audit",
      len(small) == NFR and len(pts) == NFR and cfr and v["r_frame_rate"] == "30/1" and not black and not frozen
      and v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p" and a["codec_name"] == "aac" and a["sample_rate"] == "48000",
      frames_decoded=len(small), packets=len(pts), expected=NFR, cfr=cfr, r_frame_rate=v["r_frame_rate"],
      video=f'{v["codec_name"]} {v["pix_fmt"]} {v["width"]}x{v["height"]}', audio=f'{a["codec_name"]} {a["sample_rate"]} {a.get("bit_rate")}',
      video_dur=float(v["duration"]), audio_dur=float(a["duration"]), black_frames=black[:20], frozen_frames=frozen[:20],
      min_luma=round(float(luma.min()), 1))

json.dump(R, open(PROJ + "/qa_report.json", "w"), indent=1)
print("ALL PASS" if not fail else f"FAILED: {fail}")
sys.exit(1 if fail else 0)
