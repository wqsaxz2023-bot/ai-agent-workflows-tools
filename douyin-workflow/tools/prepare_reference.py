#!/usr/bin/env python3
"""Local adapter for the upstream instruction-only auto-clip workflow."""
import argparse
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FFMPEG = ROOT / "bin/ffmpeg"
FFPROBE = ROOT / "bin/ffprobe"


def run(args):
    result = subprocess.run([str(x) for x in args], capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr[-3000:])
    return result


def prepare(source, output, threshold):
    source = source.expanduser().resolve(strict=True)
    output = output.expanduser().absolute()
    if not source.is_file():
        raise ValueError("Reference must be a local video file")
    if not 0 < threshold < 1:
        raise ValueError("Scene threshold must be between 0 and 1")
    info = json.loads(run([FFPROBE, "-v", "error", "-show_format", "-show_streams", "-of", "json", source]).stdout)
    duration = float(info["format"]["duration"])
    if duration <= 0 or not any(x["codec_type"] == "video" for x in info["streams"]):
        raise ValueError("Reference must have a nonempty video track")
    output.mkdir(parents=True, exist_ok=False)
    frames = output / "video_clips"
    frames.mkdir()
    detect = run([FFMPEG, "-hide_banner", "-i", source, "-an", "-vf", f"format=rgb24,select='gt(scene,{threshold})',showinfo", "-f", "null", "-"])
    cuts = sorted({round(float(x), 6) for x in re.findall(r"pts_time:([0-9.]+)", detect.stderr) if 0.02 < float(x) < duration - 0.02})
    boundaries = [0.0] + cuts + [duration]
    shots = []
    for index, (start, end) in enumerate(zip(boundaries, boundaries[1:]), 1):
        keyframe = frames / f"shot-{index:02d}.jpg"
        run([FFMPEG, "-v", "error", "-ss", f"{(start+end)/2:.6f}", "-i", source, "-frames:v", "1", keyframe])
        if not keyframe.is_file() or keyframe.stat().st_size == 0:
            raise RuntimeError("Missing key frame")
        shots.append({"shot": index, "start": start, "end": end, "duration": round(end-start, 6), "keyframe": str(keyframe), "asset_status": "missing_asset", "voice_status": "pending_script", "playback_rate": 1.0})
    audio = None
    if any(x["codec_type"] == "audio" for x in info["streams"]):
        audio = output / "reference-audio.wav"
        run([FFMPEG, "-v", "error", "-i", source, "-vn", "-ar", "16000", "-ac", "1", audio])
        if not audio.is_file() or audio.stat().st_size == 0:
            raise RuntimeError("Missing reference audio")
    recipe = {"schema_version": "local-preflight-1.0", "source": str(source), "duration": duration, "scene_threshold": threshold, "detection_colour_space": "rgb24", "audio": str(audio) if audio else None, "shots": shots, "status": "awaiting_visual_review_and_owned_assets", "native_draft_generated": False}
    (output / "recipe.json").write_text(json.dumps(recipe, indent=2, ensure_ascii=False) + "\n")
    (output / "matches.json").write_text(json.dumps({"shots": [{"shot": x["shot"], "status": "missing_asset", "asset": None} for x in shots]}, indent=2) + "\n")
    steps = ["参考已拆解；这不是成片或剪映草稿。", f"镜头数：{len(shots)}", "1. 检查 video_clips 的关键帧，确认切点；渐变转场可能需要人工调整。", "2. 从自己的素材库逐镜头匹配，将选中片段复制到 material/fragmentNN，更新 matches.json；不允许拿参考视频画面充当产品素材。", "3. 从原声或用户文案整理 script.txt，核对真实产品功能和参数。", "4. 使用用户录音、已配置的离线配音或获授权的豆包 TTS；按实际语音时长更新 recipe.json。", "5. 生成预览及字幕，素材不足处明确列出，先供人工审核。", "6. 若需要剪映草稿，先安装/打开剪映专业版，核实其版本和草稿格式；创建全新草稿，校验唯一 ID、绝对素材路径和时长，不改已有草稿索引。", "7. 必须在剪映实际打开并确认素材、配音和字幕可编辑，才可报告草稿可用。", "所有步骤只保存本地，不自动发布。"]
    (output / "下一步.txt").write_text("\n".join(steps) + "\n")
    return recipe


def main():
    parser = argparse.ArgumentParser(description="拆解本地参考，生成 recipe、关键帧和后续剪辑步骤；不修改原视频。")
    parser.add_argument("source", type=Path)
    parser.add_argument("--output", type=Path, required=True, help="必须是尚不存在的新目录")
    parser.add_argument("--scene-threshold", type=float, default=0.3)
    args = parser.parse_args()
    recipe = prepare(args.source, args.output, args.scene_threshold)
    print(json.dumps({"ok": True, "shots": len(recipe["shots"]), "recipe": str(args.output.absolute() / "recipe.json"), "native_draft_generated": False}, ensure_ascii=False))


if __name__ == "__main__":
    main()
