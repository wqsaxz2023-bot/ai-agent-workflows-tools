#!/bin/zsh
# 重建 AI记录库：重新转换 ChatGPT/Codex 与 Claude 会话、更新关键点自动部分、重建 context-mode 全文检索库。
# 原始记录只读；检索库放在本目录 .context-mode/，每次整体重建，避免重复片段。
set -eu
ROOT=${0:A:h:h}
DOCS=${ROOT:h}
CM=$HOME/.local/bin/context-mode
export CONTEXT_MODE_PLATFORM=claude-code
export CONTEXT_MODE_DIR=$ROOT/.context-mode

echo "1/4 转换 ChatGPT/Codex 会话"
node "$DOCS/ChatGPT迁移/scripts/convert_codex_history.mjs" | tail -1
echo "2/4 转换 Claude Code 会话"
node "$ROOT/scripts/convert_claude_history.mjs"
echo "3/4 更新关键点"
node --no-warnings "$ROOT/scripts/build_keypoints.mjs"

echo "4/4 重建检索库"
rm -rf "$CONTEXT_MODE_DIR"
mkdir -p "$CONTEXT_MODE_DIR"
idx() { "$CM" index "$1" --project "$ROOT" --source "$2" --ext .md --max-files 500 --max-depth 4 --no-gitignore | tail -2; }
idx "$ROOT/关键点" key-points
idx "$DOCS/ChatGPT迁移/聊天记录" chatgpt-history
idx "$ROOT/Claude聊天记录" claude-history
idx "$HOME/.codex/memories/rollout_summaries" codex-summaries
echo "完成。检索：zsh $ROOT/scripts/search.sh 关键词"
