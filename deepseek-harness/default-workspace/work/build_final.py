#!/usr/bin/env python3
"""Final v6 mix: body + new TTS + SFX + new subtitles + slogan."""
import subprocess, os, json, re
from PIL import Image, ImageDraw, ImageFont

FF = "/Applications/ChatCut.app/Contents/Resources/app.asar.unpacked/node_modules/ffmpeg-ffprobe-static/ffmpeg"
W = "$HOME/Documents/deepseek-harness/default-workspace/work"
POST = "$HOME/Documents/ClaudeCodeProjects/五双袜子_小洗衣机广告/07_后期"
TOTAL = 92.59
FONT = "/System/Library/Fonts/Hiragino Sans GB.ttc"

# (text, start, end)
SUBS = [
    ("……第五双。", 2.50, 3.60, "sub"),
    ("说了多少次袜子别乱扔！", 8.55, 10.70, "sub"),
    ("五双了，等我给你搓呢？", 12.35, 14.25, "sub"),
    ("内裤不能混着洗，得手洗！", 14.25, 16.45, "sub"),
    ("我也上了一天班！", 17.10, 18.55, "sub"),
    ("谁不是上了一天班？", 18.95, 20.70, "sub"),
    ("我刚坐下，你就叨叨！", 21.35, 23.20, "sub"),
    ("妈？您怎么来了？", 30.95, 32.65, "sub"),
    ("看妈给你们买啥了！", 32.85, 35.10, "sub"),
    ("哎哟，沉。", 36.50, 37.85, "sub"),
    ("又是你吧？", 39.15, 40.40, "sub"),
    ("从小就乱扔！", 41.05, 42.75, "sub"),
    ("上回就瞅见了！", 46.85, 48.70, "sub"),
    ("这个专洗内裤袜子，", 49.85, 52.05, "sub"),
    ("九十五度高温，", 52.20, 53.60, "sub"),
    ("还能烘干！", 53.70, 55.70, "sub"),
    ("放阳台，管子一接就能用。你手巧，你装。", 58.95, 63.10, "sub"),
    ("……我装。", 63.95, 65.15, "sub"),
    ("那以后袜子归你。", 80.15, 82.15, "sub"),
    ("归我。", 83.20, 84.10, "sub"),
    ("你歇着去。", 84.55, 85.85, "sub"),
    ("这才像话。", 87.85, 89.40, "sub"),
    # opening numbers
    ("1", 0.00, 0.50, "big"),
    ("2", 0.50, 1.00, "big"),
    ("3", 1.00, 1.50, "big"),
    ("4", 1.50, 2.00, "big"),
    # product labels
    ("内裤袜子  单独洗", 49.95, 51.95, "label"),
    ("95℃高温洗 · 烘干", 53.75, 55.75, "label"),
]

def font(size):
    return ImageFont.truetype(FONT, size, index=2)

def render(text, style, path):
    img = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if style == "big":
        f = font(420); w = d.textlength(text, font=f)
        d.text(((1080 - w) / 2, 620), text, font=f, fill=(255, 255, 255, 235),
               stroke_width=14, stroke_fill=(0, 0, 0, 200))
    elif style == "label":
        f = font(64); w = d.textlength(text, font=f)
        x0 = (1080 - w) / 2
        d.rounded_rectangle([x0 - 40, 300, x0 + w + 40, 410], radius=55, fill=(242, 184, 114, 230))
        d.text((x0, 314), text, font=f, fill=(40, 30, 20, 255))
    else:
        n = len(text)
        sz = 60 if n <= 14 else (53 if n <= 18 else 48)
        f = font(sz); w = d.textlength(text, font=f)
        d.text(((1080 - w) / 2, 1500), text, font=f, fill=(255, 255, 255, 255),
               stroke_width=6, stroke_fill=(0, 0, 0, 235))
    img.save(path)

subpng = []
for j, (text, a, b, style) in enumerate(SUBS):
    p = f"{W}/sub6_{j:02d}.png"
    render(text, style, p)
    subpng.append((p, a, b))

tts = json.load(open(f"{W}/tts_meta.json"))

def mean_vol(path):
    r = subprocess.run([FF, "-hide_banner", "-i", path, "-af", "volumedetect", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = re.search(r"mean_volume: (-?[0-9.]+) dB", r.stderr)
    return float(m.group(1)) if m else -20.0

# Build inputs and filtergraph
inputs = ["-i", f"{W}/tmp_v6/body.mp4"]
fl = []
labels = []

# room tone
inputs += ["-stream_loop", "-1", "-t", f"{TOTAL:.3f}", "-i", f"{POST}/sfx/roomtone.wav"]
fl.append(f"[1:a]atrim=0:{TOTAL:.3f},volume=22dB,aresample=48000,aformat=channel_layouts=stereo[rt]")
labels.append("[rt]")

idx = 2
# TTS
for t in tts:
    p = f"{W}/tts/{t['id']}.wav"
    g = -19.0 - mean_vol(p)
    inputs += ["-i", p]
    ms = int(t["start"] * 1000)
    fl.append(f"[{idx}:a]volume={g:.1f}dB,adelay={ms}|{ms},aformat=channel_layouts=stereo[t{t['id']}]")
    labels.append(f"[t{t['id']}]")
    idx += 1

# SFX: (file, at, gain_db, extra input opts)
SFX = [
    (f"{POST}/sfx/thud.wav", 0.02, -5),
    (f"{POST}/sfx/thud.wav", 0.52, -5),
    (f"{POST}/sfx/thud.wav", 1.02, -5),
    (f"{POST}/sfx/thud.wav", 1.52, -5),
    (f"{POST}/sfx/game.wav", 3.85, -12),
    (f"{POST}/sfx/doorbell.wav", 23.75, -7),
    (f"{POST}/sfx/thud.wav", 36.15, -10),
    (f"{POST}/sfx/thud.wav", 42.90, -9),
    (f"{POST}/sfx/beep.wav", 76.75, -5),
    (f"{POST}/sfx/beep.wav", 90.95, -12),
]
for j, (f, at, g) in enumerate(SFX):
    inputs += ["-i", f]
    ms = int(at * 1000)
    fl.append(f"[{idx}:a]volume={g}dB,adelay={ms}|{ms},aformat=channel_layouts=stereo[fx{j}]")
    labels.append(f"[fx{j}]")
    idx += 1

GAIN = float(os.environ.get("GAIN_DB", "0"))
MIX_ONLY = os.environ.get("MIX_ONLY") == "1"
fl.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:dropout_transition=0,atrim=0:{TOTAL:.3f},loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=-19.2:measured_TP=-4.5:measured_LRA=12.1:linear=true[aout]")

if MIX_ONLY:
    cmd = [FF, "-v", "error", "-y"] + inputs + ["-filter_complex", ";".join(fl),
           "-map", "[aout]", "-t", f"{TOTAL:.3f}", "-c:a", "pcm_s16le", f"{W}/mix_test.wav"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(r.stderr[-3000:]); raise SystemExit(1)
    print("mix ok"); raise SystemExit(0)

# subtitles
prev = "[0:v]"
for j, (p, a, b) in enumerate(subpng):
    inputs += ["-loop", "1", "-t", f"{TOTAL:.3f}", "-i", p]
    fl.append(f"{prev}[{idx}:v]overlay=0:0:enable='between(t,{a:.2f},{b:.2f})'[v{j}]")
    prev = f"[v{j}]"
    idx += 1

# slogan
inputs += ["-loop", "1", "-t", f"{TOTAL:.3f}", "-i", f"{POST}/slogan.png"]
fl.append(f"[{idx}:v]format=rgba,fade=t=in:st=91.45:d=0.6:alpha=1[sl]")
fl.append(f"{prev}[sl]overlay=0:0:enable='gte(t,91.45)',fade=t=out:st={TOTAL-0.6:.2f}:d=0.6,format=yuv420p[vout]")

out = f"{W}/五双袜子_成片_v6.mp4"
cmd = [FF, "-v", "error", "-y"] + inputs + ["-filter_complex", ";".join(fl),
       "-map", "[vout]", "-map", "[aout]", "-t", f"{TOTAL:.3f}",
       "-c:v", "libx264", "-crf", "17", "-preset", "medium",
       "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", out]
r = subprocess.run(cmd, capture_output=True, text=True)
if r.returncode:
    print(r.stderr[-4000:]); raise SystemExit(1)
print("ok", out)
