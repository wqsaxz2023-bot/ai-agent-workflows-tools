#!/usr/bin/env python3
"""Generate v6 TTS lines, trim, time-fit."""
import subprocess, os, json, wave, numpy as np

FF = "/Applications/ChatCut.app/Contents/Resources/app.asar.unpacked/node_modules/ffmpeg-ffprobe-static/ffmpeg"
W = "$HOME/Documents/deepseek-harness/default-workspace/work"
OUT = f"{W}/tts"
os.makedirs(OUT, exist_ok=True)

VOICE = {
    "wife": ("zh-CN-XiaoyiNeural", "-40Hz", "+2%"),
    "husband": ("zh-CN-YunxiNeural", "-12Hz", "+2%"),
    "mil": ("zh-CN-XiaoxiaoNeural", "-50Hz", "-10%"),
}

LINES = [
    # id, speaker, start, target_dur, subtitle text
    ("L01", "wife",    2.55, 0.80, "……第五双。"),
    ("L02", "wife",    8.60, 2.00, "说了多少次袜子别乱扔！"),
    ("L03", "wife",   12.40, 1.90, "五双了，等我给你搓呢？"),
    ("L04", "wife",   14.30, 2.60, "内裤不能混着洗，得手洗！"),
    ("L05", "wife",   17.20, 1.40, "我也上了一天班！"),
    ("L06", "husband",19.00, 1.60, "谁不是上了一天班？"),
    ("L07", "husband",21.40, 1.90, "我刚坐下，你就叨叨！"),
    ("L08", "wife",   31.00, 1.60, "妈？您怎么来了？"),
    ("L09", "mil",    32.90, 2.10, "看妈给你们买啥了！"),
    ("L10", "mil",    36.55, 1.20, "哎哟，沉。"),
    ("L11", "mil",    39.20, 1.30, "又是你吧？"),
    ("L12", "mil",    41.10, 1.70, "从小就乱扔！"),
    ("L13", "mil",    46.90, 1.80, "上回就瞅见了！"),
    ("L14", "mil",    49.90, 2.20, "这个专洗内裤袜子，"),
    ("L15", "mil",    52.20, 1.40, "九十五度高温，"),
    ("L16", "mil",    53.70, 1.50, "还能烘干！"),
    ("L17", "mil",    59.00, 4.00, "放阳台，管子一接就能用。你手巧，你装。"),
    ("L18", "husband",64.00, 1.00, "……我装。"),
    ("L19", "wife",   80.20, 2.00, "那以后袜子归你。"),
    ("L20", "husband",83.25, 0.80, "归我。"),
    ("L21", "husband",84.60, 1.20, "你歇着去。"),
    ("L22", "mil",    87.90, 1.40, "这才像话。"),
]

def run(cmd, check=True):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if check and r.returncode:
        print(" ".join(cmd)); print(r.stderr[-1500:]); raise SystemExit(1)
    return r

def wav_dur(p):
    w = wave.open(p); d = w.getnframes() / w.getframerate(); w.close(); return d

meta = []
for lid, spk, start, target, text in LINES:
    v, pitch, rate = VOICE[spk]
    mp3 = f"{OUT}/{lid}.mp3"
    raw = f"{OUT}/{lid}_raw.wav"
    fin = f"{OUT}/{lid}.wav"
    run([f"{W}/venv/bin/edge-tts", "--voice", v, f"--pitch={pitch}", f"--rate={rate}",
         "--text", text, "--write-media", mp3])
    run([FF, "-v", "error", "-y", "-i", mp3, "-ac", "1", "-ar", "48000", raw])
    # trim silence
    run([FF, "-v", "error", "-y", "-i", raw, "-af",
         "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse,"
         "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse",
         fin])
    d = wav_dur(fin)
    tempo = 1.0
    if d > target * 1.02:
        tempo = min(1.30, d / target)
        tmp = f"{OUT}/{lid}_f.wav"
        run([FF, "-v", "error", "-y", "-i", fin, "-af", f"atempo={tempo:.4f}", "-ac", "1", "-ar", "48000", tmp])
        os.replace(tmp, fin)
        d = wav_dur(fin)
    meta.append({"id": lid, "speaker": spk, "start": start, "target": target,
                 "text": text, "dur": round(d, 3), "tempo": round(tempo, 3)})
    print(f"{lid} {spk:7s} start={start:6.2f} target={target:4.1f} dur={d:5.2f} tempo={tempo:.2f} {text}")

json.dump(meta, open(f"{W}/tts_meta.json", "w"), ensure_ascii=False, indent=1)
