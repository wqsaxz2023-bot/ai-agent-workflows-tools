#!/bin/bash
set -euo pipefail
ROOT='$HOME/Documents/Codex/抖音工作流'
export PATH="$ROOT/runtime/venv/bin:$HOME/Desktop/川科特视频剪辑/runtime/mac/bin:$PATH"
export DOUYIN_INGEST_HOME="$ROOT/data"
export PLAYWRIGHT_BROWSERS_PATH="$ROOT/runtime/playwright"
export HF_HOME="$ROOT/runtime/huggingface"
cd "$ROOT"
"$ROOT/bin/douyin-doctor" --profile agent || true
printf "\n按回车关闭..."
IFS= read -r DONE_INPUT
