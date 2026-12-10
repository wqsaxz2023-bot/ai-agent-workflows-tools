#!/bin/bash
set -euo pipefail
ROOT='$HOME/Documents/Codex/抖音工作流'
export PATH="$ROOT/runtime/venv/bin:$HOME/Desktop/川科特视频剪辑/runtime/mac/bin:$PATH"
export DOUYIN_INGEST_HOME="$ROOT/data"
export PLAYWRIGHT_BROWSERS_PATH="$ROOT/runtime/playwright"
export HF_HOME="$ROOT/runtime/huggingface"
cd "$ROOT"
printf "粘贴本地视频的完整路径（或拖入视频后去掉外层引号）：\n"
IFS= read -r VIDEO_INPUT
[ -n "$VIDEO_INPUT" ] || exit 0
TASK_OUTPUT="$ROOT/work/$(date +%Y-%m-%d-%H%M%S)-$(uuidgen | cut -c1-8)"
"$ROOT/bin/clip-python" "$ROOT/tools/prepare_reference.py" "$VIDEO_INPUT" --output "$TASK_OUTPUT"
printf "\n拆解完成：%s\n按回车关闭..." "$TASK_OUTPUT"
IFS= read -r DONE_INPUT
