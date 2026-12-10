#!/bin/bash
set -euo pipefail
ROOT='$HOME/Documents/Codex/抖音工作流'
export PATH="$ROOT/runtime/venv/bin:$HOME/Desktop/川科特视频剪辑/runtime/mac/bin:$PATH"
export DOUYIN_INGEST_HOME="$ROOT/data"
export PLAYWRIGHT_BROWSERS_PATH="$ROOT/runtime/playwright"
export HF_HOME="$ROOT/runtime/huggingface"
cd "$ROOT"
printf "粘贴一个抖音公开视频或主页链接（需要时会弹出扫码登录）：\n"
IFS= read -r REFERENCE_INPUT
[ -n "$REFERENCE_INPUT" ] || exit 0
if "$ROOT/bin/douyin-ingest" "$REFERENCE_INPUT" --json; then
  printf "\n采集完成，结果在工作区 data/output/result.json\n"
else
  printf "\n采集未完成，请查看上面的错误。登录或验证码由你手动处理。\n"
fi
printf "按回车关闭..."
IFS= read -r DONE_INPUT
