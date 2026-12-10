# AI记录库

ChatGPT/Codex 和 Claude 的全部本机记录汇总在这里：先压缩成按项目分类的关键点，再建一个可全文检索的压缩库。2026-10-21 建立。

## 怎么调用

- **在 Claude 里直接问**，例如“查一下记录库里海外获客的发信规则”。安装 `ai-records` 技能后，也可以输入 `/ai-records 关键词`。
- **自己搜**：
  ```bash
  zsh ~/Documents/ClaudeCodeProjects/AI记录库/scripts/search.sh 退货率 支付数量
  ```
  可以加 `--source key-points`、`chatgpt-history`、`claude-history`、`codex-summaries` 只搜某一类来源，用 `--limit 10` 多看几条结果。
- **直接读关键点**：打开 `关键点/` 下对应主题的文件。

## 目录

| 内容 | 位置 |
|---|---|
| 关键点（5 个主题，上半部分是手写要点，下半部分是自动附上的详细经验） | `关键点/` |
| Claude Code 会话归档，共 11 个 | `Claude聊天记录/`，索引是 `Claude聊天记录索引.md` |
| ChatGPT/Codex 会话归档，共 91 个，另有 438 个线程只有标题 | `../ChatGPT迁移/聊天记录/`，索引是 `../ChatGPT迁移/聊天记录索引.md` |
| 全文检索库（context-mode FTS5，约 52MB） | `.context-mode/` |
| 脚本：转换、生成关键点、重建、检索 | `scripts/` |
| Claude 技能 | `skill/ai-records/` |

## 压缩方式

| 层级 | 工具 | 作用 |
|---|---|---|
| 原始记录 | 不改动 | Codex 会话约 2.7GB（`~/.codex/sessions`），Claude 会话约 500MB（`~/.claude/projects`） |
| 对话归档 | 本目录的脚本 | 只保留问答和工具调用摘要；Codex 部分压到 5.4MB，Claude 部分压到约 1MB |
| 全文检索 | context-mode（GitHub mksglu/context-mode） | 把关键点、两边的归档和 52 份 Codex 会话摘要切成片段建索引，查询时只返回相关片段 |
| 关键点 | Codex 记忆、claude-mem（GitHub thedotmack/claude-mem）、Claude 记忆，再加手写要点 | 按项目整理规则、位置、当前状态和待办 |

## 更新

Codex 或 Claude 有新会话后，运行：

```bash
zsh ~/Documents/ClaudeCodeProjects/AI记录库/scripts/rebuild.sh
```

脚本会重新转换两边的会话，更新关键点里自动生成的部分，并重建检索库，大约需要 15 秒。手写要点写在每个关键点文件的自动生成标记之上，重建时会保留。

## 注意

- 记录都是历史快照。部署、预算、数量、状态等信息，使用前要到当前系统重新核对。
- ChatGPT 网页版里的 438 个线程，本机只有标题。拿到 ChatGPT 官方数据导出（`conversations.json`）后，可以补进归档。
- 已扫描所有归档，没有发现 API 密钥或令牌。
