#!/bin/zsh
# 在 AI记录库 的压缩检索库里搜索。
# 用法：search.sh 关键词… [--source key-points|chatgpt-history|claude-history|codex-summaries] [--limit N]
set -eu
ROOT=${0:A:h:h}
export CONTEXT_MODE_PLATFORM=claude-code
export CONTEXT_MODE_DIR=$ROOT/.context-mode
args=("$@")
[[ " $* " == *" --limit "* ]] || args+=(--limit 5)
exec "$HOME/.local/bin/context-mode" search "${args[@]}" --project "$ROOT"
