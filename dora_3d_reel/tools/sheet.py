# Assembles a crisp contact sheet from a directory of proof PNGs using ffmpeg tile filter.
import os, sys, glob, subprocess

d = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(d, "sheet.png")
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
files = sorted(glob.glob(os.path.join(d, "f*.png")))
if not files:
    print("No f*.png files in", d); sys.exit(1)
rows = (len(files) + cols - 1) // cols
cmd = ["ffmpeg", "-y", "-loglevel", "error"]
for f in files:
    cmd += ["-i", f]
inputs = "".join(f"[{i}:v]scale=320:-1[v{i}];" for i in range(len(files)))
pads = len(files)
while pads < cols * rows:
    inputs += f"color=c=black:s=320x568:d=1[v{pads}];"
    pads += 1
stack = "".join(f"[v{i}]" for i in range(pads)) + f"xstack=inputs={pads}:layout="
layout = []
for r in range(rows):
    for c in range(cols):
        x = "0" if c == 0 else "+".join(["w0"] * c)
        y = "0" if r == 0 else "+".join(["h0"] * r)
        layout.append(f"{x}_{y}")
fc = inputs + stack + "|".join(layout) + "[out]"
cmd += ["-filter_complex", fc, "-map", "[out]", "-frames:v", "1", out]
subprocess.run(cmd, check=True)
print(f"Wrote {out} ({len(files)} frames, {cols}x{rows})")
