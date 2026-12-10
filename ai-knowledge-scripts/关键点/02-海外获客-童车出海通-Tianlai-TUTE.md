# 海外获客：童车出海通 · Tianlai 玩具 · TUTE 滚筒洗衣机

2026-10-21 整理。下面的数值和部署编号都是快照，使用前要重新核对。

## 位置

- 项目目录：`~/Desktop/外海客户获客系统`（不是 git 仓库）。必读文件是 `AGENTS.md` 和 `ops/daily-acquisition.md`，执行记录存放在 `outputs/`。
- CRM「童车出海通」：https://cool-manatee-523eac.netlify.app，部署在 Netlify 上，数据库是 Supabase 项目 `ebpkmdygljdyvjrvniwv`。
  - 采购商表：`public.buyers`
  - 外联记录表：`tc_private.outreach_leads`、`tc_private.outreach_events`
- Tianlai 官网：https://www.tianlaitoys.com，部署在 Cloudflare Pages，项目名 `tianlai-toys`。源码在 `website/tianlai/factory-copy-update`。
- TUTE 官网：https://www.tutelaundry.com

## 每日闭环目标

- 每天新增 50 家合格采购商。合格的条件：官网核验过、严格去重、主体唯一、有 Logo。候选和历史记录都不算数。
- 存量客户的联系人核验每天至少 15 家，Logo 核验每天至少 20 家。
- 完成量一律按北京时间当天的 `public.buyers.created_at` 实时查询来统计，不看自动任务的运行记录。
- 写入前先运行 `node ops/buyer-preflight.mjs` 做本地去重预检，写入后按 ID 回读核对。

## 铁律

- 童车和 TUTE 完全独立管理：客户池、关键词、预算、结果都分开。
- 开发信：
  - 首封加跟进，每天和任意 24 小时内合计最多 5 封。
  - 只发已批准的具体收件人、正文和附件版本。
  - 客户回复后转人工处理；退订、拒绝或硬退信后立即停止营销。
  - 走定向开发路线，不做群发。
- 产品：
  - 童车首封邮件固定用红色 T-880，以及黑座椅黑轮毂的绿色 T-990。
  - T-120 和拖拉机类的 MOQ 是 200。
  - 参数、MOQ、认证和价格一律不得推测。
- 广告（Google Ads 账户 `6754132903`）：
  - 不暂停整个广告系列，不大幅加预算，不充值。
  - 增长中心的审批只更新内部表 `tc_growth_actions`，不会改动 Google 账户。
- Meta 询盘：必须问到公司、国家、渠道、型号和数量，问到之前一律保持“待资格确认”。
- 官网询盘链路：Supabase `tianlai-web-inquiry` → 私有桥接 `tianlai-inquiry-bridge` → CRM。测试提交标记为 `isTest`，不计入统计。
- 检查命令：
  - 闭环检查：`node ops/website-loop-check.mjs --live`
  - SEO：`npm run build && npm run seo:audit`

## 定时任务（Claude）

- `overseas-acquisition-daily`：每天 15:15 执行每日闭环。
- `tianlai-toys-seo-10day`：每月 8、18、28 日 11:00 做 SEO 检查。首次 30 天深度复盘排在 2026-11-07 及之后。
- Codex 里对应的旧任务已经暂停。

## 最近状态（2026-10-20 至 10-21）

- 项目瘦身已完成：
  - 备份放在 `outputs/quota-optimization/backup/`。
  - 20 个重复的 ChatCut 技能已移到 `~/.codex/skills-disabled-20261020`。
  - 任务提示词从 13,648 字压缩到 719 字。
- 邮件阶段字段 `step` 和实际发送回执对不上，排发前要逐条核对 Gmail 线程。
- 10-21 开工时的基线：新增 0/50。
- 客户 Logo 已入库，但页面上还没有展示功能。
- Google 和 Meta 转化回传的验收还没完成。

<!-- 以下由 scripts/build_keypoints.mjs 自动生成，重建时会覆盖；手写内容请写在这一行之上 -->

> 自动生成于 2026-10-21 19:53（北京时间）。来源：Codex 记忆 `~/.codex/memories`、Claude 记忆、claude-mem 数据库。英文部分是 Codex 原始记忆，保留原文便于检索。

## 最近进展（claude-mem 会话总结）

- **2026-10-21 15:21** 继续10月21日海外获客每日闭环，先核验当日进度并保存可续跑检查点。
  - 完成：完成当日基线回读，在既有工作列表保存新增0/50、缺口50；创建/private/tmp/2026-10-21-daily-checkpoint.md，并通知每日闭环尚未完成。
  - 下一步：沿用同一闭环补齐50家合格新增、15家存量联系人核验及20家存量Logo核验；继续核查实时广告、邮件审批、发送记录与抑制状态。
- **2026-10-20 21:23** 确认已入库的客户Logo是否已在页面显示。
  - 完成：RegnoFantasy Logo已验证并入库；已向用户明确说明页面展示功能尚未补上，也未发布。
  - 下一步：待补充页面Logo渲染功能，验证展示效果后再发布。
- **2026-10-20 20:18** 继续海外获客闭环，核验存量企业具名负责人并保存进度。
  - 完成：保存Lidl原字段及回滚证据至private/tmp/2026-10-20-lidl-contact-backup.json；向public.buyers的platform-20260920-lidl-de追加负责人、企业联系方式及身份限制说明并成功回读。共享工作列表负责人进度更新为7/15；续跑报告保存至outputs/2026-10-20-负责人续跑.md。
  - 下一步：继续补齐其余8家具名负责人、46家合格新增及20家存量Logo；邮件方面继续核查step语义、具体版本授权和其余客户历史，避免重复跟进，并推进广告及转化追踪核验。
- **2026-10-20 19:56** 继续海外获客闭环，核对8家客户实际邮件历史，防止重复跟进。
  - 完成：将8条线程的消息ID、时间和主题保存至项目内private/tmp/2026-10-20-邮件阶段线程回读.json；共享工作列表已登记8线程核验完成、最近跟进已确认及阶段语义阻塞。本轮未发送邮件。
  - 下一步：继续核查step语义、具体版本授权及其余客户历史，再决定是否排发；继续补齐新增46家、具名负责人9家、存量Logo20家，并推进广告与转化追踪核验。
- **2026-10-20 15:14** 继续每日获客闭环，核验邮件队列与历史发送阶段，防止重复营销。
  - 完成：今日发送查询为0；未发送邮件、调整预算或修改权限及RLS。核验检查点已保存至/private/tmp/2026-10-20-1512-邮件队列核验.md，并在既有共享工作列表登记邮件阶段核对任务及step_receipt_mismatch=true。
  - 下一步：先逐一核对Gmail实际线程、发送回执及历史D14版本，确认阶段与抑制状态后再决定排发，不能仅凭step重新发送。继续补齐新增46家、具名负责人9家及存量Logo20家的缺口，并完成广告与转化追踪核验。
- **2026-10-20 14:26** 继续海外获客闭环，核验存量企业负责人并保存进度。
  - 完成：备份JAMB原字段，向现有CRM记录追加Andreas Schild、官方证据、公开商业邮箱及电话，并独立回读确认。更新outputs/2026-10-20-闭环执行记录.md及共享工作状态，今日存量具名负责人由5/15增至6/15。
  - 下一步：继续补齐9家负责人、46家合格新增和20家存量Logo；逐项核查客户回复、抑制及第3/7/14天跟进队列，准备具体邮件审核批次，并继续线上转化追踪及Meta询盘与素材拆分核验。

## Codex 详细经验（按任务组）

### TUTE static-site partner preview and single-asset deployment

scope: Additive Chinese partner-page previews and narrowly bounded TUTE static-site changes, preserving existing English pages and production boundaries.
applies_to: cwd=$HOME/Documents/Codex/2026-10-11/referenced-chatgpt-conversation-this-is-an and $HOME/Desktop/外海客户获客系统/website/tute; reuse_rule=Reuse preview, diff, and deployment verification rules; inspect current hosted source before edits.

### Task 1: Build Chinese partner page preview and replace selected twin-tub image, success

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-10-11T12-39-15-7u4W-tute_partner_page_preview_and_image_update.md (cwd=$HOME/Documents/Codex/2026-10-11/referenced-chatgpt-conversation-this-is-an, rollout_path=$HOME/.codex/sessions/2026/10/11/rollout-2026-10-11T20-39-15-01a12af9-7bb2-7313-b5d7-6145493525a2.jsonl, updated_at=2026-10-12T04:23:27+00:00, thread_id=01a12af9-7bb2-7313-b5d7-6145493525a2, preview validated; later one-file image production update deployed)

#### keywords

- TUTE, tutelaundry.com, partners, preview-only, noindex,nofollow, Enterprise WeChat, dist/assets/dual-horizontal-white-v2.png, one-file diff, version 13

### User preferences

- “做完先给用户预览审核，未经批准不要正式发布” and “不要发送营销短信” -> use local/save-only preview by default; production deploy or SMS requires explicit approval. [Task 1]
- Preserve the English site and original pages: make additive isolated paths and retain structure, assets, URLs, SEO, and behavior. Confirm an attached image’s intended target/scope before any production replacement. [Task 1]

### Reusable knowledge

- TUTE source is `$HOME/Desktop/外海客户获客系统/website/tute`, static output `dist/`, Sites project `appgprj_6aa54c59cfa08191b6f838b2577dbc1a`, live `https://tutelaundry.com`. The preview used `outputs/tute-review/dist/partners/`, with `noindex,nofollow`; 91 originals were unchanged and local link/image/FAQ/desktop/mobile checks passed. [Task 1]
- For a one-asset production change, first obtain latest hosted source, back up the original, assert exactly one changed path by hash/diff, save a new Site version, deploy it, then open the production asset. Version 13 deployed successfully with `dual-horizontal-white-v2.png` at 1254×1254. [Task 1]

### Failures and how to do differently

- Inline Python containing non-ASCII needs an encoding declaration. If a browser tab belongs to another session, create a fresh tab for production verification. [Task 1]

### Overseas customer-growth automation, outreach, advertising, and buyer acquisition

scope: Maintain existing 童车出海通/overseas-customer-growth: verified buyer ingestion, human-approved outreach, low-risk Google Ads investigation, and verified Tianlai SEO releases.
applies_to: cwd=$HOME/Desktop/外海客户获客系统; reuse_rule=Reuse qualification, deduplication, approval, and audit rules; refresh live counts, schedules, budgets, delivery, and unattended status.

### Task 1: Google Ads two high-spend zero-conversion campaigns investigation, partial

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-10-02T00-48-08-a5t7-google_ads_investigation_and_tianlai_seo_deployment.md (cwd=$HOME/Desktop/外海客户获客系统, rollout_path=$HOME/.codex/sessions/2026/10/02/rollout-2026-10-02T08-48-08-01a0fa15-3442-71e1-9a06-15f3941b7a51.jsonl, updated_at=2026-10-20T05:58:53+00:00, thread_id=01a0fa15-3442-71e1-9a06-15f3941b7a51, investigation only; no Google Ads changes were made)

#### keywords

- Google Ads, 6754132903, 24257332273, 24248026755, Brazil, Mexico, search terms, zero conversion, 出价设置受限

### Task 2: Verify buyers and update existing daily-50 automation, success

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-09-29T10-13-13-z55g-verify_buyers_and_update_daily_50_buyer_automation.md (cwd=$HOME/Documents/Codex/2026-09-29/referenced-chatgpt-conversation-this-is-an, rollout_path=$HOME/.codex/sessions/2026/09/29/rollout-2026-09-29T18-13-13-01a0eca7-7986-78e3-9337-4324c07fd1e2.jsonl, updated_at=2026-09-29T13:23:29+00:00, thread_id=01a0eca7-7986-78e3-9337-4324c07fd1e2, live database and active automation updated)

#### keywords

- 童车出海通, public.buyers, ebpkmdygljdyvjrvniwv, PLT-20260929-051, Giaquinto, daily-50-buyers, deduplication, logo_status, automation.toml

### Task 3: Unify daily acquisition, audit actual runs, and prepare approved outreach, partial

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-09-23T15-39-41-T4O7-unified_overseas_acquisition_automation_review.md (cwd=$HOME/Desktop/外海客户获客系统, rollout_path=$HOME/.codex/sessions/2026/09/23/rollout-2026-09-23T23-39-41-01a0ceec-3444-7773-a2da-28d1fae97d3b.jsonl, updated_at=2026-10-12T04:13:44+00:00, thread_id=01a0ceec-3444-7773-a2da-28d1fae97d3b, unified automation, actual daily-run, and outreach audit evidence)

#### keywords

- automation, RRULE:FREQ=WEEKLY, public.buyers, 50 buyers, Gmail SENT, outreach_leads, mail_suppressions, 554 RCPT does not exist, T-990, King Jouet

### Task 4: Integrate morning brief with lead generation and correct Tianlai factory copy, success

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-09-27T09-49-27-SLJJ-morning_brief_lead_gen_and_tianlai_website_copy.md (cwd=$HOME/Desktop/外海客户获客系统, rollout_path=$HOME/.codex/sessions/2026/09/27/rollout-2026-09-27T17-49-27-01a0e244-fe85-7950-8d06-d90dea2c75af.jsonl, updated_at=2026-10-10T04:40:48+00:00, thread_id=01a0e244-fe85-7950-8d06-d90dea2c75af, morning-brief closed loop and live copy verification)

#### keywords

- daily-brief, World of KIDS, Tractor Supply, Google AI Max, Gmail, Supabase, automation, tianlaitoys, PRODUCTION & WAREHOUSING, Factory showcase

### Task 5: Verify today's actual CRM buyer inserts, success

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-09-09T12-12-24-XNQU-daily_buyer_ingestion_meta_followup.md (cwd=$HOME/Desktop/外海客户获客系统, rollout_path=$HOME/.codex/sessions/2026/09/09/rollout-2026-09-09T20-12-24-01a08615-67b2-7580-bb20-7da2fafaad7c.jsonl, updated_at=2026-10-18T14:34:46+00:00, thread_id=01a08615-67b2-7580-bb20-7da2fafaad7c, live database readback; automation run is not insert proof)

#### keywords

- public.buyers, created_at, Asia/Shanghai, daily buyer inserts, count(*) filter, ebpkmdygljdyvjrvniwv

### Task 6: Create daily 50-buyer ingestion automation, partial

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-09-09T12-12-24-XNQU-daily_buyer_ingestion_meta_followup.md (cwd=$HOME/Desktop/外海客户获客系统, rollout_path=$HOME/.codex/sessions/2026/09/09/rollout-2026-09-09T20-12-24-01a08615-67b2-7580-bb20-7da2fafaad7c.jsonl, updated_at=2026-10-18T14:34:46+00:00, thread_id=01a08615-67b2-7580-bb20-7da2fafaad7c, active daily schedule created; actual inserts require a later database readback)

#### keywords

- 童车出海通每日采购商入库, automation_update, destination=thread, RRULE:FREQ=DAILY;BYHOUR=9, daily 50 buyers, deduplication, ride-on toys

### Task 7: Qualify Mazhar Hussain Meta Messenger lead, partial

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-09-09T12-12-24-XNQU-daily_buyer_ingestion_meta_followup.md (cwd=$HOME/Desktop/外海客户获客系统, rollout_path=$HOME/.codex/sessions/2026/09/09/rollout-2026-09-09T20-12-24-01a08615-67b2-7580-bb20-7da2fafaad7c.jsonl, updated_at=2026-10-18T14:34:46+00:00, thread_id=01a08615-67b2-7580-bb20-7da2fafaad7c, reply read back; B2B qualification remains pending)

#### keywords

- Meta Messenger, Mazhar Hussain, 120249145371390097, pending_company_country_channel_model_quantity, qualified_b2b=false, 2 new, 2026-10-18-1520-Mazhar回复回读.json

### Task 8: Tianlai Toys SEO build, Cloudflare Pages production release, and live verification, success

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-10-02T00-48-08-a5t7-google_ads_investigation_and_tianlai_seo_deployment.md (cwd=$HOME/Desktop/外海客户获客系统, rollout_path=$HOME/.codex/sessions/2026/10/02/rollout-2026-10-02T08-48-08-01a0fa15-3442-71e1-9a06-15f3941b7a51.jsonl, updated_at=2026-10-20T05:58:53+00:00, thread_id=01a0fa15-3442-71e1-9a06-15f3941b7a51, original Cloudflare Pages project deployed and live page/API checks passed)

#### keywords

- generate-seo-pages.mjs, seo-audit.mjs, tianlai-toys, Cloudflare Pages, JSON-LD, BreadcrumbList, product-links, sitemap, /api/_healthcheck, /api/admin/inquiries

### Task 9: Targeted Gmail outreach from existing 童车出海通 records, success

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-09-18T01-51-18-COb3-tianlai_targeted_outreach_gmail_review_send.md (cwd=$HOME/Documents/Codex/2026-09-18/gen-j, rollout_path=$HOME/.codex/sessions/2026/09/18/rollout-2026-09-18T09-51-18-01a0b235-ffb6-76e1-b84d-adf76dc34a05.jsonl, updated_at=2026-10-12T04:24:47+00:00, thread_id=01a0b235-ffb6-76e1-b84d-adf76dc34a05, two reviewed five-email batches; bounce suppression and CRM receipts verified)

#### keywords

- 童车出海通, cool-manatee-523eac.netlify.app, automation-4, T-880, Gmail SENT, tc_private.outreach_leads, tc_private.outreach_events, suppression, 554 RCPT

### User preferences

- For high-spend/zero-conversion Google Ads review, the user required “不要暂停整个广告系列”“不做大幅预算增加” -> preserve a low-risk, auditable boundary; tighten B2B intent only after authorized, recorded changes. [Task 1]
- “每天五十家的采购商信息录入” means 50 qualified, website-verified, strictly deduplicated buyers, not candidates, historical rows, brands, or certification marks; update the current automation rather than create a replacement. [Task 2]
- “50家新增采购商是每天必须完成项，不中断，不因其他工作减少” -> count only real, written-and-read-back inserts; provide actual count, A/B/C, shortfall, blockers, and an audit/continuation path rather than merely reporting an enabled task. [Task 3]
- The user requires 童车 and TUTE to be “完全独立管理”; each has separate customer pool, keyword/ad data, budget, and results. Daily first emails plus follow-ups total at most five and each batch needs review; reply means stop and hand off. [Task 3][Task 4]
- “结合每日晨报来优化推广和发送开发信” -> read the newest brief, then check live CRM/ads/email; the brief is research input, not execution authorization. [Task 4]
- “发送” is immediate authorization only for the reviewed version and recipients; never extend it to another batch or historical follow-up. [Task 3]
- “出海通的平台是你做的，查一下以前的记录” -> search prior threads, source, and the existing platform before requesting already-known URLs or product material; do not create a parallel site or task. [Task 9]
- “定向客服开发，不是普通群发邮件” -> each email records customer-site observation, product/business evidence, match rationale, source URL, and open questions; a public contact is not proof of a buyer decision-maker. [Task 9]
- “今天新增的做了吧” -> answer from a real-time `public.buyers.created_at` query, not an automation status record. [Task 5]
- “以后这个计划你来执行” -> proactively perform the daily search, official-site verification, deduplication, classification, insert, and result readback; daily `created_at` truth wins over an automation-run record. [Task 6]
- The user required priority for children’s electric toys, normal US collection, 50 actual daily additions, and the note “农机行业渠道｜儿童拖拉机重点潜客” -> do not fill the quota with ordinary retailers or evidence-poor leads. [Task 6]
- For Meta replies, ask for company, country, sales channel/website, preferred model, and planned quantity; without these fields, retain a pending qualification status and do not quote or assume B2B intent. [Task 7]
- For Tianlai SEO, the user required the existing official site/original project rather than a new site, account, or connection, and required online verification before completion -> confirm the target project/domain, deployment, and production readback separately. [Task 8]

### Reusable knowledge

- Google Ads account `6754132903`: 2026-09-02–10-01 Brazil campaign `24257332273` spent US$73.37 for 117 clicks/0 conversion at US$4/day; Mexico/South America `24248026755` spent US$10.77 for 13 clicks/0 conversion at US$4/day. Read-only investigation found retail-oriented Portuguese search terms alongside B2B words; no negative-keyword, match-type, bid, or budget change was made. [Task 1]
- In Supabase ebpkmdygljdyvjrvniwv, query public.buyers live before insertion. Brands, marks, cropped images, and same-name companies need unique entity evidence. Use Supabase MCP if shell DNS fails, then read back IDs/counts. [Task 2]
- Giaquinto Giocattoli S.r.l. / GiavToys was added as PLT-20260929-051; Scoot & Ride TC-20260909-042 and Super-Toys B20260908-004 already existed. The ORG private-sales copy is not a public duplicate. [Task 2]
- Automation ID is automation, named 海外获客与广告每日优化. Require normalized domain/company/contact dedupe, legal evidence, contact provenance, and logo verification; pending-logo entities do not count toward 50. [Task 2]
- Main automation is `automation`, targeting thread `01a08615-67b2-7580-bb20-7da2fafaad7c`; keep `google-ads`, `tute`, and `automation-4` paused to prevent duplicate insertion, ad edits, or mail. In `ebpkmdygljdyvjrvniwv`, inspect `public.buyers` schema/constraints/current-day data before insert and read results back. [Task 3]
- Budget evidence conflicts by date: one unified-task configuration capped 童车 at US$4/day and TUTE at US$5/day (combined ≤US$9), while 2026-09-27 recorded 童车 US$15/day and TUTE US$5/day. Treat all live budget values as dated snapshots; never increase, recharge, or change regions without current approval. [Task 3][Task 4]
- Google Ads growth-center approval only updates internal `tc_growth_actions`, not the Google account. Build a retain/negative/observe list, then after authorized changes verify Google Ads UI/API/change history plus growth-center writeback/re-sync; do not call this optimization executed from read-only audit or dynamic DOM content. [Task 3]
- Tianlai source is `website/tianlai/factory-copy-update`. `scripts/generate-seo-pages.mjs` adds Organization JSON-LD and five related-product links to each of six product pages without falsely changing sitemap `lastmod`; `scripts/seo-audit.mjs` checks JSON-LD, manufacturer references, BreadcrumbList, product links, and inquiry CTAs. `npm run build && npm run seo:audit` passed. [Task 8]
- The original Cloudflare Pages project is `tianlai-toys` with `tianlaitoys.com`, `www.tianlaitoys.com`, and `tianlai-toys.pages.dev`. Production deployment `81d7e4d4-d4fb-4a44-8507-66d657274394` was read back: six product pages HTTP 200, Organization and five links per page, preserved CTA, matching sitemap/static resource hashes, `/api/_healthcheck` 200, and anonymous `/api/admin/inquiries` 401. [Task 8]
- Before external mail, check reply, opt-out, rejection, bounce, duplicate, and daily/rolling-24-hour cap. `Gmail SENT` means submitted, not delivered; Hyeed `554 RCPT does not exist` is suppressed and must not be resent. Prepare/preview and send are separate. [Task 3]
- Existing platform evidence: `cool-manatee-523eac.netlify.app`, Supabase `ebpkmdygljdyvjrvniwv`, organization `4c7eeb73-cb25-4c2b-9e30-f7ee32c4befe`, and product material under `.../gen-j/work/tongche`. T-880 standard is 12V 4.5Ah, dual 390 motors, plastic wheels, remote, and manual dump trailer; 7Ah/dual 540/EVA or pneumatic wheels/leather seat are options and the final written quotation controls. [Task 9]
- `automation-4` researches/drafts/submits an approval batch only. Daily first sends plus follow-ups total at most five; check rolling-24-hour send count, replies, opt-outs, bounces, and duplicate records before a batch. After an authorized send, read back Gmail body/image/receipt and write `tc_private.outreach_leads` / `tc_private.outreach_events`; `SENT` is submission only. [Task 9]
- Daily buyer count must use `public.buyers.created_at` bounded by the relevant Asia/Shanghai day. The 2026-09-09 readback was total 140, daily 0, latest 2026-09-08 09:37:14 despite a task-run record. [Task 5]
- The successful thread-bound automation is named `童车出海通每日采购商入库`, ID `automation`, and runs daily 09:00 Asia/Shanghai. It must check current-day inserts, fill only the 50-buyer gap, reread results, preserve old ownership/follow-up, and send no external messages. [Task 6]
- Mazhar Hussain's Meta message was replied to and visually reread on 2026-10-18 15:20 Asia/Shanghai; retain `pending_company_country_channel_model_quantity` and `qualified_b2b=false` until company/country/channel/model/quantity are supplied. The homepage `2 new` badge included an old thread and is not today's valid-lead count. [Task 7]
- Morning-brief automation must record “采用项→实际推广变更→实际邮件/回复→下一步”. Freddo had already been contacted and Super-Toys was `replied`, so both require no duplicate first send / human handoff. Current factory-copy source is `website/tianlai/factory-copy-update/src/main.ts`; build with `npm run build -- --configLoader native`, then verify new strings present and old absent live. [Task 4]

### Failures and how to do differently

- Do not report a read-only Google Ads investigation as “已优化”; separately verify every authorized account-side change and its growth-system writeback. Low balance and “出价设置受限” can constrain delivery and must not be misdiagnosed as search-intent failure. [Task 1]
- Cloudflare's first navigation timed out; restore the browser and recheck the original project rather than using an old deployment ID. When no local Wrangler is available, package `dist`, use Pages “Create deployment”, confirm `83/83 files uploaded`, then select production. A public `/_worker.js` response alone is not source proof; use resource hashes, health/access checks, and live page readback. [Task 8]
- Python without tomllib cannot safely update automation TOML: use JavaScript or extract and JSON-decode its quoted prompt. [Task 2]
- A stated 09:00 schedule diverged from actual `RRULE:FREQ=WEEKLY;BYHOUR=15;BYMINUTE=15;...`; immediately read `automation.toml` and the real task card after every update. One daily trigger alone does not guarantee a same-day 50-buyer catch-up or prompt reply handoff. [Task 3]
- `Cache miss`, `cua_repl` timeout, `curl: (6) Could not resolve host: chatgpt.com`, and `curl: (28) Connection timed out` mean a shared conversation was not read; request pasted content/screenshots rather than claiming a complete audit. Check legacy sender/queue/suppression list/recent 24-hour sends before email work. [Task 3]
- A hard bounce (including `contact@example.com`, `contact@example.com`, or `contact@example.com` / `554 RCPT ... dosn't exist`) is immediate suppression, never automatic resend. Uncertain send results stop the workflow pending Gmail/platform evidence; a new address must be reverified and included in a new reviewed batch. [Task 9]
- A Chrome `Computer Use` URL restriction or locked ad console means the audit/changes did not run; report the concrete block, not an “optimized” result. [Task 4]
- Symptom: chat-bound automation creation fails with `targetThreadId: Missing targetThreadId or destination=thread` -> include `destination:"thread"` on its initial creation. Automation activation does not complete today’s backlog; separately execute and read back database inserts. [Task 6]
- Do not count a Meta platform badge, an old thread, or a sent bubble as a newly qualified B2B inquiry; reread the current conversation and leave it pending until the qualification fields arrive. [Task 7]

### Existing-site redesign with preview-only deployment control

scope: Incremental UI/UX work on existing Tianlai Toys and TUTE Laundry sites where preview/review precedes production publication.
applies_to: cwd=$HOME/Documents/Codex/2026-10-01/referenced-chatgpt-conversation-this-is-an; reuse_rule=Reuse deployment boundary and discovery notes; production versions need fresh verification.

### Task 1: Discover existing sites and establish preview workflow, partial/fail

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-10-01T15-21-43-qQpt-website_redesign_preview_violated_by_production_publish.md (cwd=$HOME/Documents/Codex/2026-10-01/referenced-chatgpt-conversation-this-is-an, rollout_path=$HOME/.codex/sessions/2026/10/01/rollout-2026-10-01T23-21-43-01a0f80e-9f8a-7600-a5bb-fe991d721a3b.jsonl, updated_at=2026-10-01T20:11:07+00:00, thread_id=01a0f80e-9f8a-7600-a5bb-fe991d721a3b, production publish violated instruction)

#### keywords

- preview-only, no-deploy, Cloudflare Pages, TUTE Laundry, Tianlai Toys, ui-ux-pro-max, Save and deploy, mobile QA

### User preferences

- “先不要发布到正式站” and “未经用户确认不要发布到正式域名” are hard stop rules: local preview/save-without-deploy only; never infer publication approval. Preserve existing structure, real product data, assets, functionality, and separate design systems. [Task 1]

### Reusable knowledge

- TUTE was static with dist output, nine language pages, Fuse.js search, comparison/filter behavior, and mailto inquiries. Node fallback: $HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node. [Task 1]

### Failures and how to do differently

- Uploading 76 files and clicking Cloudflare Save and deploy produced tianlai-toys.pages.dev despite no-publish instruction: acceptance failed. Do not enter production deployment, alter DNS, or claim live readiness before later explicit approval. Use absolute Node; initialize Git checkout if Sites gives Unable to prepare the Site; verify preview assets. [Task 1]

### n8n production integration and outreach-email controls

scope: Incrementally integrate n8n into existing Netlify + Supabase overseas-growth system while retaining schedules and human email approval.
applies_to: cwd=$HOME/Documents/Codex/2026-10-02/referenced-chatgpt-conversation-this-is-an; reuse_rule=Reuse architecture and safety rules; credentials, versions, endpoints, and schedules need refresh.

### Task 1: Integrate n8n, automation center, and outreach controls, success

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-10-01T17-04-58-LGMH-n8n_production_integration_and_outreach_email_rules.md (cwd=$HOME/Documents/Codex/2026-10-02/referenced-chatgpt-conversation-this-is-an, rollout_path=$HOME/.codex/sessions/2026/10/02/rollout-2026-10-02T01-04-58-01a0f86d-28b5-7342-8ea9-695917939f9b.jsonl, updated_at=2026-10-02T03:05:58+00:00, thread_id=01a0f86d-28b5-7342-8ea9-695917939f9b, production acceptance passed)

#### keywords

- n8n, Netlify, Supabase, tc_automation_workflows, HMAC-SHA256, automation-center, ads-sync-scheduled, gmail-tick, outreach-draft.mts, 3-7-14

### User preferences

- “增量升级，不新建替代网站”“保留当前定时业务，不重复创建同类任务” -> reuse frontend, Supabase, and scheduler; n8n is event/connector/retry/log layer. Test before production and store credentials only in Secret. [Task 1]
- Explain how deployed email flow is used, draft inputs, and human-send/approval boundaries—not technical completion only. [Task 1]

### Reusable knowledge

- Local registered source was incomplete/non-Git: recover/check deployed assets and actual Supabase schema first. RLS tables tc_automation_workflows, tc_automation_events, tc_automation_runs, tc_automation_alerts; server writes, admin browser reads. HMAC signatures expire in 5 minutes. Keep ads-sync-scheduled/gmail-tick; do not duplicate schedules, daily-50, OAuth, or send workflow. [Task 1]
- First email is human-sent. outreach-draft.mts creates fact-only 100–180 word draft and sends nothing. gmail-plan.mts needs real first-send/Gmail thread and owner approval for day 3/7/14; worker stops/hands off for reply, opt-out, rejection, or uncertain delivery. [Task 1]

### Failures and how to do differently

- Generated draft, SENT, or trigger is not approval. Do not claim deep website research when current check only establishes accessibility. [Task 1]

### Tianlai Toys inquiry, CRM sync, and market reporting

scope: Historical Tianlai Toys inquiry/CRM implementation knowledge plus current migrated-production verification rules.
applies_to: cwd=$HOME/Documents/Codex/2026-09-17/jian and Tianlai production; reuse_rule=Reuse inquiry/CRM behavior and validation patterns, but treat AppDeploy paths/quota evidence as historical and locate the current migrated source/endpoints first.

### Task 1: Add three site/CRM upgrades; backend verified, owner UI acceptance pending

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-09-17T15-47-59-PT3D-tianlai_toys_inquiry_crm_market_upgrade.md (cwd=$HOME/Documents/Codex/2026-09-17/jian, rollout_path=$HOME/.codex/sessions/2026/09/17/rollout-2026-09-17T23-47-59-01a0b00d-a516-7e72-a2ab-4214ae3e1675.jsonl, updated_at=2026-10-03T08:42:39+00:00, thread_id=01a0b00d-a516-7e72-a2ab-4214ae3e1675, partial: authenticated UI acceptance open)

#### keywords

- tianlaitoys, inquiry-cart, tianlai-inquiry-bridge, market-report, isTest, requestKey, tianlai-website-crm-retry, tc_web_schedule_sync, AppDeploy historical, migrated production, MOQ

### User preferences

- “可以就做这三项” means incremental inquiry-cart/CRM-sync/valid-market-report work, not replacement site/CRM. Keep submitted, clicked, test, pending, manually valid, and invalid distinct; first recover existing role/rules. [Task 1]
- “我们已经迁移了，不用appdeploy了，这个你以后要记住” -> do not recommend recharging, restoring, or migrating back to AppDeploy without an explicit request. [ad-hoc note]

### Reusable knowledge

- Tianlai is multilingual B2B acquisition. T-120/tractors MOQ=200; T-115/T-139/accessories need quotation. Bridge tianlai-inquiry-bridge v6 needs persistent receipt, requestKey dedupe, market/UTM/source, isTest exclusion, and private admin protection. Validate health, creation/receipt, sync, retry/idempotency, private rejection, per-model MOQ, and QA exclusion. [Task 1]
- AppDeploy app/version, HTTP 402, and free-credit behavior in the cited rollout are historical evidence only. Before diagnosis or acceptance, locate the migrated authoritative source, deployed website version, and live inquiry/CRM endpoints; the replacement routes were not verified by the correction. [ad-hoc note]

### Failures and how to do differently

- Public timeout is not outage proof: use current deploy/API/Supabase evidence and mark UI unverified. Queue cursor can skip inquiries: test minute/paging/failure/checkpoint/restart. A historical AppDeploy HTTP 402 must not be presented as the current blocker. [Task 1][ad-hoc note]

### Muse business handoff package

scope: Build a local, sanitized, readable business handoff for Muse or comparable collaborators.
applies_to: cwd=$HOME/Desktop/外海客户获客系统; reuse_rule=Reuse layout and sanitation checks; all data/schedules are dated snapshots.

### Task 1: Create and validate sanitized Muse handoff, success

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-09-29T03-51-53-iEgp-muse_business_handoff_package.md (cwd=$HOME/Desktop/外海客户获客系统, rollout_path=$HOME/.codex/sessions/2026/09/29/rollout-2026-09-29T11-51-53-01a0eb4a-59d5-7e61-934d-6b9f32778d99.jsonl, updated_at=2026-10-03T08:41:35+00:00, thread_id=01a0eb4a-59d5-7e61-934d-6b9f32778d99, success)

#### keywords

- Muse交接包-2026-09-29, Google Ads, buyers, ec_daily_metrics, JSON, CSV, ZIP, testzip, cardinality(missing_fields), read_thread

### User preferences

- “做一个让muse能看懂的文件” -> read-first guide, business summary, structured JSON/CSV, upload-ready TXT/ZIP; cover conversations, Ads, e-commerce, buyer data, evidence, and automation state. Keep local unless upload is explicit. [Task 1]

### Reusable knowledge

- Keep optional private conversation backup separate; remove secrets/session credentials/internal approvals/agent records. Missing daily fields are unknown, never zero. Parse-recursively-sanitize-reserialize JSON; verify testzip, JSON parse, row counts, and secret/internal scans. [Task 1]

### Failures and how to do differently

- list_threads <=50 and read_thread turnLimit <=10; page/batch. Regex line rewriting corrupts JSON; parse it first. [Task 1]

### Overseas CRM project slimming and Codex quota optimization

scope: Safely reduce duplicated local workflow material for 童车出海通/Codex without deleting customer evidence, production code, product assets, or changing Supabase access controls.
applies_to: cwd=$HOME/Desktop/外海客户获客系统 and $HOME/Documents/Codex/2026-10-20/referenced-chatgpt-conversation-this-is-an; reuse_rule=Reuse only after resolving the actual project root and making a recoverable backup; current quotas, schedules, and filesystem candidates must be checked live.

### Task 1: Locate project root before a requested slimming pass, failed

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-10-20T01-07-47-svlI-project_slimming_wrong_workdir.md (cwd=$HOME/Desktop/外海客户获客系统, rollout_path=$HOME/.codex/sessions/2026/10/20/rollout-2026-10-20T09-07-47-01a156d9-a935-7801-84ce-8aae0f60a2ee.jsonl, updated_at=2026-10-20T06:23:00+00:00, thread_id=01a156d9-a935-7801-84ce-8aae0f60a2ee, no deletion; stated cwd was not a Git repository)

#### keywords

- 开始瘦身, fatal: not a git repository, project root, find .. -name .git, ctx_batch_execute, ctx_execute, repository metadata

### Task 2: Back up and optimize daily acquisition/Codex workflow, partial

#### rollout_summary_files

- ~/.codex/memories/rollout_summaries/2026-10-20T01-11-44-HNiP-tongche_codex_quota_optimization.md (cwd=$HOME/Documents/Codex/2026-10-20/referenced-chatgpt-conversation-this-is-an, rollout_path=$HOME/.codex/sessions/2026/10/20/rollout-2026-10-20T09-11-44-01a156dd-4705-7712-b30c-5609373a57db.jsonl, updated_at=2026-10-20T06:22:52+00:00, thread_id=01a156dd-4705-7712-b30c-5609373a57db, backups, reversible skill archive, prompt reduction, and read-only preflight verified; no Git commit or measured quota saving)

#### keywords

- quota-optimization, overseas-project.tgz, skills-disabled-20261020, AGENTS.md, ops/daily-acquisition.md, buyer-preflight.mjs, automation, 13648 -> 719, AppleDouble, 42 tests

### User preferences

- when slimming/optimizing a live business workflow, the user required “先备份” and “绝不删除真实客户数据、重要代码、产品资料或更改 Supabase 权限和 RLS” -> make a complete recoverable backup first; default to read-only/minimal, reversible changes and report any boundary not met. [Task 2]
- the user asked for a submitted change and verification result -> distinguish files/reports/automation edits that landed from a real Git commit or PR; report directly when a project root is not a Git repository. [Task 2]

### Reusable knowledge

- Before cleanup, establish the actual repository root with ordinary shell `pwd`, a bounded parent `.git` search, or directory listing. The stated `$HOME/Desktop/外海客户获客系统` failed `git status` with `fatal: not a git repository (or any of the parent directories): .git`; no cleanup should follow until that ambiguity is resolved. Context-mode tools that auto-index repository paths/status/filenames may be rejected for sensitive inventories. [Task 1]
- The completed safe pass backed up `outputs/quota-optimization/backup/overseas-project.tgz` and `instructions-skills-automations.tgz`, then moved 20 byte-identical ChatCut Skills to recoverable `~/.codex/skills-disabled-20261020`. It added project `AGENTS.md`, `ops/daily-acquisition.md`, and a read-only duplicate preflight; no customer data, SQL/migrations, Supabase permissions, or RLS changed. [Task 2]
- `ops/buyer-preflight.mjs` only flags normalized website-domain/company/email/phone duplicates for human review; it must not merge, delete, or overwrite customers. Tests cover empty values, in-batch duplicates, private copies, and immutable input. Read `AGENTS.md` and `ops/daily-acquisition.md`, calculate the Asia/Shanghai gap, reread CRM before write, then read back inserted IDs. [Task 2]
- The active `automation` remained on its 15:15 schedule while prompt length moved from 13,648 to 719 characters. This is a prompt-size reduction, not proof of weekly quota savings; 42 CRM tests, build, and 3 preflight tests passed, but no Git commit was possible and real usage impact was unmeasured. [Task 2]

### Failures and how to do differently

- Do not run cleanup from an assumed cwd or let a Git failure become a license to scan/delete broadly. Resolve repository and candidate ownership first; `private/tmp` with customer evidence is not safe merely because its path looks temporary. [Task 1][Task 2]
- Symptom: duplicate preflight reports blank websites as duplicates -> cause: empty normalized values were compared; ignore empty identity fields and rerun the focused tests. Symptom: backup diff shows many changes -> cause: macOS `._*` AppleDouble metadata; exclude it before asserting the 2,723 ordinary originals stayed unchanged. [Task 2]
