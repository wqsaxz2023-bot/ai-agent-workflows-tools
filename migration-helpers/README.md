# ChatGPT / Codex → Claude 迁移说明

迁移日期：2026-10-21。数据来源是本机 ChatGPT/Codex 桌面版的数据目录 `~/.codex`。原始文件全部保留未改；只有 Codex 三个定时任务的状态被改为暂停，原文件已备份。

## 1. 聊天记录

| 内容 | 位置 |
|---|---|
| 91 个线程的 Markdown 转换稿（用户消息、助手回复、工具调用摘要） | `聊天记录/YYYY-MM/` |
| 按项目和工作目录分组的索引 | `聊天记录索引.md` |
| 机器可读清单 | `threads.json` |
| 转换脚本，可重复运行 | `scripts/convert_codex_history.mjs` |

- 本机一共有 762 个会话文件，其中 669 个是 Codex 自动生成的安全审查子会话，没有对话内容，已跳过。
- 另有 438 个线程本机只存了标题，没有正文。它们在 ChatGPT 云端，标题已列在索引末尾。要拿到完整正文：ChatGPT → 设置 → 数据控制 → 导出数据，收到邮件后把 zip 解压，把 `conversations.json` 交给 Claude 继续转换。
- 推理过程在原始文件中是加密的，无法转换；工具输出原文保留在 `~/.codex/sessions` 原文件里。

重新转换（Codex 有新会话后）：

```bash
node ~/Documents/ClaudeCodeProjects/ChatGPT迁移/scripts/convert_codex_history.mjs
```

## 2. 项目

| ChatGPT/Codex 项目 | 位置 | Claude 里怎么用 |
|---|---|---|
| ChatGPT 项目「电商平台系统」 | `~/.codex/.chatgpt-projects/g-p-6abbc1ec16648191b6004abc36d397ad/platform`（Netlify + Supabase） | 在 Claude Code 里打开该文件夹；相关 7 个线程见索引 |
| ChatGPT 项目「github开发」 | `~/.codex/.chatgpt-projects/g-p-6aca032683b88191973880c77dabc29f` | 只有一份插件安装报告；相关 3 个线程见索引 |
| 外海客户获客系统 | `~/Desktop/外海客户获客系统` | 已新增 `CLAUDE.md`，内容是引用原有 `AGENTS.md`，Claude Code 打开该目录即沿用同一套约定 |
| 其他 Codex 临时工作目录 | `~/Documents/Codex/日期/…` | 按日期列在索引中 |

## 3. 记忆

Codex 的记忆在 `~/.codex/memories`（`memory_summary.md`、`MEMORY.md`）。没有复制到这里。

导入 claude.ai 记忆，请用 Claude 自带的导入入口：Settings → Capabilities → “Import memory from other AI providers”。

## 4. 定时任务

Codex 原有 10 个任务，其中 3 个在运行。按你的选择，这 3 个已在 Claude 中新建，Codex 中的对应任务已改为暂停；其余 7 个已暂停的任务没有迁移。

| Claude 定时任务 | 时间（北京时间） | 说明 |
|---|---|---|
| 每日 GitHub 仓库推荐 | 每天 10:00 | 结果存到 `~/Documents/ClaudeCodeProjects/每日GitHub推荐/`；`已推荐仓库.md` 已预置 Codex 推荐线程里出现过的 29 个仓库，用于去重 |
| 海外获客与广告每日优化 | 每天 15:15 | 在 `~/Desktop/外海客户获客系统` 按 `ops/daily-acquisition.md` 执行 |
| 玩具官网 SEO 十日优化 | 每月 8、18、28 日 11:00 | 沿用以 2026-10-08 为起点的十日节奏；ChatGPT 网页版的晨报、周报会话 Claude 读不到，会记为“缺失/待核验” |

注意：

- 这几个任务只在 Claude 桌面应用开着时运行。应用关着的时候到点，会在下次打开时补跑。
- 云端会稍微错开几分钟再执行，例如 10:00 的任务可能在 10:09 才开始。
- 建议在侧边栏 Scheduled 里打开每个任务，先点一次 “Run now”。这样能提前批准它要用的工具，以后定时运行时不会停下来等你确认。也可以在那里设置运行目录和权限模式。
- 每个任务的原始提示词和全部 10 个 Codex 任务的内容见 `定时任务/`；暂停前的原文件备份在 `定时任务/codex-backup-20261021/`。要恢复 Codex 运行，把备份拷回 `~/.codex/automations/<id>/automation.toml` 即可。
- ChatGPT 网页版自己的定时任务（例如“每日业务重点简报”“儿童电动乘骑玩具出口周报”）不在本机，没有迁移。把它们的提示词贴给 Claude 就能建成同样的任务。

## 5. 插件与连接器

| Codex 里用的 | Claude 里的对应 | 状态 |
|---|---|---|
| Gmail、Google Calendar、Google Drive | small-business 插件自带 | 已连接 |
| computer-use、browser、chrome、code-review、visualize、文档/表格/PDF/PPT、taste-skill、claude-mem、REA | Claude 自带或已安装 | 已可用 |
| codex-auto-clip-workflow、douyin-content-ingest、douyin-script-rewriter、find-skills 技能 | `~/.claude/skills` 已有 | 已可用 |
| ChatCut 桌面 MCP、context-mode MCP、仓颉 cangjie 技能、每日 GitHub 推荐技能、技能安装技能 | 运行 `scripts/connect_claude_tools.sh` 接入 | 待你运行 |
| GitHub、Supabase、Netlify、Notion、Slack、Cloudflare | Anthropic 官方插件目录 | 待你安装并登录授权 |
| chatcut-image-gen-codex 技能、node_repl | Codex 专用 | 不迁移（ChatCut MCP 已覆盖剪辑和出图） |

```bash
zsh ~/Documents/ClaudeCodeProjects/ChatGPT迁移/scripts/connect_claude_tools.sh
```

脚本会先备份 `~/.claude.json`，只新增、不覆盖。

## 6. GitHub

本机没有安装 `gh` 命令行，也没有找到属于你自己账号的本地仓库；只有第三方的 OpenMontage 克隆。要让 Claude 读写你的 GitHub 仓库，需要先安装官方 GitHub 插件并用你的账号授权。授权后，Claude 就能列出、搜索、管理你的仓库。每日 GitHub 仓库推荐已经作为定时任务迁移。
