# 玩具与洗衣机业务 Agent / Skills

本项目包含业务 Agent 与 Skills 初版，尚未经实际业务验证；来源路径与状态在每次使用时须重新检查。

## 组成（安装路径相对项目根目录）

- 代理 `.claude/agents/toy-business.md`：玩具资料调查、B2B 产品资料草稿与视频脚本草稿；预加载技能 `toy-product-brief`、`product-video-script`、`product-evidence-check`。
- 代理 `.claude/agents/laundry-business.md`：洗衣机资料与素材核对、视频脚本草稿；预加载技能 `laundry-product-script`、`product-video-script`、`product-evidence-check`。
- 技能 `.claude/skills/toy-product-brief`：玩具产品资料草稿方法与玩具事实约束。
- 技能 `.claude/skills/laundry-product-script`：洗衣机领域约束、素材核对清单、双桶历史脚本的使用范围。
- 技能 `.claude/skills/product-video-script`（新增）：两条业务线共用的视频脚本/分镜、时长核算与补拍清单；兼容现有 `脚本交付模板.md`，不配音、不渲染。
- 技能 `.claude/skills/product-evidence-check`：两条业务线共用的证据分级与来源核查。
- 参考 `references/product-field-guide.md`（新增）：洗衣机 W1–W13、玩具 T1–T13 共 26 个字段组的字段、整理规则、原表冲突与待确认项。

## 字段指南来源

- 源表：`$HOME/Downloads/洗衣机与玩具_Agent字段清单.xlsx`（2026-10-31 核对的历史字段设计；"你的确认"列为空）。
- 源表本身指向两份历史报价表：洗衣机 `26年7月洗衣机价格(1).xlsx`、玩具 `2026.9报价表(1).xlsx`，报价生效日期均待确认。
- 指南不是产品数据库，也不代表当前价格、库存、参数或用户确认结果；不要据此覆盖原表或原始记录。

## 使用方式

在 Claude Code 中打开本项目目录，可按名称要求 Claude 使用 `toy-business` 或 `laundry-business` 代理，或使用对应的 `/toy-product-brief`、`/laundry-product-script`、`/product-video-script`、`/product-evidence-check` 技能。

1. 先用 `product-evidence-check` 标注事实等级（已证实 / 历史·配置依赖 / 待确认 / 推断），字段从 `references/product-field-guide.md` 中只取本次相关的字段组。
2. 再按业务线使用对应技能起草；视频脚本由业务技能定约束、`product-video-script` 出分镜与时长核算。
3. 代理只返回草稿与清单，写文件、汇总与后续处理由主会话负责并交用户审阅；未确认项不进入对外文案、字幕或旁白。

## 工作边界

- 代理只用 Read、Glob、Grep；不启动其他 Agent；只做调查与草稿建议。
- 历史视频或旧状态不能单独说明是否已验收；须查对应交付与验收记录，查不到则标待确认。
- 素材目录只能列出文件；图片和视频内容须经合适的视觉工具或人工审核，未经验证的标待确认。
- OBJ 按资产清单和来源记录核对型号，不读取大型几何文件，不声称视觉已验收。
- 渲染、配音生成、队列、付费调用（含 `create-video` / `video_toolkit`）、发布、客户外联、报价、认证声明、修改网站或生产数据，均须用户之后单独明确授权；本初版及代理均不执行。
- 双桶历史任务 A–E 只是供用户选择的选项；A 含渲染，不自动运行。
- V7g4 生产任务暂停中：不恢复，不触碰锁或停止标记。

## 真实源文件索引（使用时重新检查，状态以当时读取为准）

- 剪辑工作区规则：`$HOME/Desktop/川科特视频剪辑/模板与规则/`（项目规则、脚本生成内容规则、产品信息卡模板、脚本交付模板、成片审核清单）
- 现有视频技能（只读参考）：`$HOME/Desktop/川科特视频剪辑/OpenMontage/.claude/skills/`
- 字段清单源表：`$HOME/Downloads/洗衣机与玩具_Agent字段清单.xlsx`
- 玩具 T-990 历史资料：`$HOME/Desktop/外海客户获客系统/website/tianlai/factory-copy-update/public/resources/t990-specifications.html`
- 玩具素材：`$HOME/Desktop/拖拉机视频`、`$HOME/Desktop/三轮车图片`
- 洗衣机素材：`$HOME/Desktop/川科特视频剪辑/素材库/途特洗衣机`
- 洗衣机项目入口：`$HOME/Documents/ClaudeCodeProjects/川科特_3D_Commercial_Studio/docs/06_当前任务续接索引.md`
- 双桶历史参考脚本：`$HOME/Desktop/川科特视频剪辑/双桶洗衣机_Claude续作说明_2026-10-07.md`；ChatGPT 历史源 `https://chatgpt.com/space/file/libfile_a260d24773008191994588ef17135b77`
