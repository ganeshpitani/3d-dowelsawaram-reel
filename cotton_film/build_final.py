import os, sys, time, subprocess

W, H, FPS, THREADS = 720, 1280, 24, 8
SHOTS = [
    ("01_pooja",         0,    244),
    ("02_famine",        244,  199),
    ("03_wasted_river",  443,  190),
    ("04_cotton_survey", 633,  131),
    ("05_sand_problem",  764,  134),
    ("06_kallanai",      898,  200),
    ("07_construction",  1098, 184),
    ("08_opposition",    1282, 104),
    ("09_anicut_open",   1386, 142),
    ("10_rice_bowl",     1528, 265),
    ("11_museum_dora",   1793, 199),
    ("12_final_meal",    1992, 119),
]

os.makedirs("cotton_film/clips", exist_ok=True)
t0 = time.time()
concat_lines = []

for name, first, count in SHOTS:
    clip = f"cotton_film/clips/{name}.mp4"
    concat_lines.append(f"file 'clips/{name}.mp4'\n")
    if os.path.exists(clip) and os.path.getsize(clip) > 50_000:
        print(f"[SKIP] {name} already rendered", flush=True)
        continue
    st = time.time()
    print(f"[RENDER] {name} (frames {first}..{first+count-1}, {count}f)...", flush=True)
    render_cmd = ["cotton_film/render.exe", "--stdout", str(first), str(count), str(W), str(H), str(THREADS)]
    ff_cmd = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "pipe:0",
        "-c:v", "libx264", "-preset", "medium", "-crf", "16",
        "-pix_fmt", "yuv420p",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
        clip
    ]
    p_ren = subprocess.Popen(render_cmd, stdout=subprocess.PIPE)
    p_ff = subprocess.Popen(ff_cmd, stdin=p_ren.stdout)
    p_ren.stdout.close()
    rc_ff = p_ff.wait()
    rc_ren = p_ren.wait()
    if rc_ren != 0 or rc_ff != 0:
        print(f"ERROR rendering {name}: ren={rc_ren} ff={rc_ff}", file=sys.stderr)
        sys.exit(1)
    dt = time.time() - st
    print(f"[DONE] {name} in {dt:.1f}s ({count/dt:.2f} fps)", flush=True)

concat_path = "cotton_film/concat.txt"
with open(concat_path, "w") as fp:
    fp.writelines(concat_lines)

print("[MUX] Assembling cotton_dora_final.mp4 with final audio mix...", flush=True)
mux_cmd = [
    "ffmpeg", "-y", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", concat_path,
    "-i", "cotton_film/final_mix.wav",
    "-map", "0:v:0", "-map", "1:a:0",
    "-c:v", "copy",
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
    "-movflags", "+faststart",
    "-shortest",
    "cotton_dora_final.mp4"
]
subprocess.run(mux_cmd, check=True)
print(f"[SUCCESS] cotton_dora_final.mp4 ready in {time.time()-t0:.1f}s!", flush=True)
