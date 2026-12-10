#!/bin/zsh
# 把 Codex 里用过、Claude Code 还没有的本机工具接进 Claude Code（用户范围）。
# 只新增，不覆盖：已存在的同名 MCP/技能会跳过。先备份 ~/.claude.json。
set -u

backup=~/.claude.json.bak-chatgpt-migration-$(date +%Y%m%d-%H%M%S)
cp -p ~/.claude.json "$backup" && echo "已备份 ~/.claude.json -> $backup"

existing=$(claude mcp list 2>/dev/null)

# ChatCut 桌面剪辑 MCP（ChatCut 官方支持 claude_code 客户端）
if ! print -r -- "$existing" | grep -q '^chatcut_desktop'; then
  claude mcp add --scope user chatcut_desktop -e CHATCUT_MCP_CLIENT=claude_code \
    -- "$HOME/Library/Application Support/ChatCut/chatcut-mcp"
fi

# context-mode：大输出压缩与检索 MCP（只接 MCP，不装 hooks）
if ! print -r -- "$existing" | grep -q '^context-mode'; then
  claude mcp add --scope user context-mode -e CONTEXT_MODE_PLATFORM=claude-code \
    -- /usr/local/bin/node "$HOME/.local/lib/node_modules/context-mode/cli.bundle.mjs"
fi

# 技能：仓颉、每日 GitHub 推荐、技能安装流程（来自 Codex），以及 AI记录库查询
mkdir -p ~/.claude/skills
for src in ~/.codex/skills/cangjie \
           ~/.codex/memories/skills/daily-github-recommendations \
           ~/.codex/memories/skills/codex-skill-installation \
           ~/Documents/ClaudeCodeProjects/AI记录库/skill/ai-records; do
  name=${src:t}
  if [[ -e ~/.claude/skills/$name ]]; then
    echo "跳过已存在的技能 $name"
  else
    cp -R "$src" ~/.claude/skills/$name && echo "已复制技能 $name"
  fi
done

echo; claude mcp list
