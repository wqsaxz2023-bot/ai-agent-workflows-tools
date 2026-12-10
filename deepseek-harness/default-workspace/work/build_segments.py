#!/usr/bin/env python3
"""Render v6 segments (silent audio) and concat body."""
import subprocess, os, json, sys

FF = "/Applications/ChatCut.app/Contents/Resources/app.asar.unpacked/node_modules/ffmpeg-ffprobe-static/ffmpeg"
FP = "/Applications/ChatCut.app/Contents/Resources/app.asar.unpacked/node_modules/ffmpeg-ffprobe-static/ffprobe"
ROOT = "$HOME/Documents/ClaudeCodeProjects/五双袜子_小洗衣机广告"
CLIPS = f"{ROOT}/06_视频片段"
POST = f"{ROOT}/07_后期"
W = "$HOME/Documents/deepseek-harness/default-workspace/work"
TMP = f"{W}/tmp_v6"
os.makedirs(TMP, exist_ok=True)

VF_AI = "scale=1080:1920:flags=lanczos,unsharp=5:5:0.6:5:5:0.0,eq=saturation=1.03"
VF_REAL = "eq=saturation=1.05:gamma=0.98,colorbalance=rs=0.04:gs=0.01:bs=-0.04:rm=0.03:bm=-0.03"

SEG = [
    # name, src, in, out, kind
    ("C01a_1", f"{POST}/stills/C01a_1.mp4", 0, 0.5, "still"),
    ("C01a_2", f"{POST}/stills/C01a_2.mp4", 0, 0.5, "still"),
    ("C01a_3", f"{POST}/stills/C01a_3.mp4", 0, 0.5, "still"),
    ("C01a_4", f"{POST}/stills/C01a_4.mp4", 0, 0.5, "still"),
    ("C01b", f"{CLIPS}/C01b/C01b_v1.mp4", 3.3, 5.0, "ai"),
    ("C02", f"{POST}/stills/C02.mp4", 0, 1.2, "still"),
    ("C03", f"{CLIPS}/C03/C03_v1.mp4", 0, 1.9, "ai"),
    ("C04", f"{CLIPS}/C04/C04_v1.mp4", 0, 7.4, "ai"),
    ("C05", f"{CLIPS}/C05/C05_v1.mp4", 0.5, 5.0, "ai"),
    ("C07", f"{CLIPS}/C07/C07_v1.mp4", 0.3, 5.0, "ai"),
    ("C08", f"{POST}/stills/C08.mp4", 1.0, 2.2, "still"),
    ("C08b", f"{CLIPS}/C08b/C08b_v1.mp4", 0.6, 4.3, "ai"),
    ("C09a", f"{CLIPS}/C09a/C09a_v1.mp4", 2.6, 5.0, "ai"),
    ("C10n", f"{CLIPS}/C10/C10_v2.mp4", 0, 5.0, "ai"),
    ("C11", f"{CLIPS}/C11/C11_v1.mp4", 1.8, 5.0, "ai"),
    ("C12", f"{CLIPS}/C12/C12_v1.mp4", 1.0, 5.0, "ai"),
    ("C12b", f"{POST}/stills/C12b.mp4", 0, 0.9, "still"),
    ("C13", f"{CLIPS}/C13/C13_v1.mp4", 2.0, 4.6, "ai"),
    ("C14a", f"{CLIPS}/C14/C14_v2.mp4", 0.0, 3.4, "ai"),
    ("R1", f"{POST}/real/R1n.mp4", 0, 2.3, "real"),
    ("C14b", f"{CLIPS}/C14/C14_v2.mp4", 5.7, 7.2, "ai"),
    ("R2", f"{POST}/real/R2.mp4", 0.2, 2.4, "real"),
    ("C14c", f"{CLIPS}/C14/C14_v2.mp4", 9.4, 10.0, "ai"),
    ("C16", f"{CLIPS}/C16/C16_v1.mp4", 2.5, 5.0, "ai"),
    ("C17", f"{CLIPS}/C17/C17_v1.mp4", 0.6, 5.0, "ai"),
    ("C18", f"{CLIPS}/C18/C18_v1.mp4", 1.0, 3.6, "ai"),
    ("C18b", f"{CLIPS}/C18b/C18b_v1.mp4", 0.2, 3.9, "ai"),
    ("C19", f"{POST}/stills/C19.mp4", 0.5, 2.17, "still"),
    ("R0", f"{POST}/real/R0.mp4", 0, 1.2, "real"),
    ("R3", f"{POST}/real/R3.mp4", 0.8, 4.3, "real"),
    ("R5", f"{POST}/real/R5.mp4", 2.4, 5.4, "real"),
    ("C21", f"{CLIPS}/C21/C21_v1.mp4", 1.6, 4.8, "ai"),
    ("C22v2", f"{CLIPS}/C22v2/C22v2_v1.mp4", 0.2, 4.0, "ai"),
    ("C21t", f"{CLIPS}/C21/C21_v1.mp4", 6.0, 7.8, "ai"),
    ("C23", f"{CLIPS}/C23vo/C23vo_v1.mp4", 0.5, 3.2, "ai"),
    ("R6", f"{POST}/real/R6b.mp4", 0, 2.12, "real"),
]

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(" ".join(cmd)); print(r.stderr[-2500:]); sys.exit(1)

segs, t = [], 0.0
for i, (name, src, a, b, kind) in enumerate(SEG):
    dur = b - a
    out = f"{TMP}/{i:02d}_{name}.mp4"
    if not (os.path.exists(out) and os.path.getsize(out) > 0):
        vf = VF_AI if kind == "ai" else ("scale=1080:1920:flags=lanczos" if kind == "still" else VF_REAL)
        cmd = [FF, "-v", "error", "-y", "-ss", str(a), "-t", str(dur), "-i", src,
               "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
               "-filter_complex", f"[0:v]{vf},fps=24,format=yuv420p[v]",
               "-map", "[v]", "-map", "1:a", "-t", f"{dur:.3f}",
               "-c:v", "libx264", "-crf", "16", "-preset", "veryfast",
               "-c:a", "aac", "-b:a", "192k", out + ".part.mp4"]
        run(cmd)
        os.replace(out + ".part.mp4", out)
    segs.append(out)
    print(f"{t:6.2f}-{t+dur:6.2f} {name}")
    t += dur

with open(f"{TMP}/list.txt", "w") as f:
    for s in segs:
        f.write(f"file '{s}'\n")
run([FF, "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{TMP}/list.txt", "-c", "copy", f"{TMP}/body.mp4"])
print("total", round(t, 3))
json.dump([{"name": n, "src": s, "in": a, "out": b, "dur": b - a} for (n, s, a, b, k) in SEG],
          open(f"{W}/edl_v6.json", "w"), ensure_ascii=False, indent=1)
