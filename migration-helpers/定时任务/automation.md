# 海外获客与广告每日优化

- ID：automation
- 状态：PAUSED
- 类型：heartbeat
- 规则：`RRULE:FREQ=WEEKLY;BYHOUR=15;BYMINUTE=15;BYDAY=SU,MO,TU,WE,TH,FR,SA`
- 关联线程：[查询一下童车出海通今天的新增客户录入了吗](../%E8%81%8A%E5%A4%A9%E8%AE%B0%E5%BD%95/2026-09/2026-09-09_2012_%E6%9F%A5%E8%AF%A2%E4%B8%80%E4%B8%8B%E7%AB%A5%E8%BD%A6%E5%87%BA%E6%B5%B7%E9%80%9A%E4%BB%8A%E5%A4%A9%E7%9A%84%E6%96%B0%E5%A2%9E%E5%AE%A2%E6%88%B7%E5%BD%95%E5%85%A5%E4%BA%86%E5%90%97_fafaad7c.md)

## 提示词原文

```text
在现有 $HOME/Desktop/外海客户获客系统 工作。先读取 AGENTS.md 与 ops/daily-acquisition.md，按其流程执行同一个每日闭环，不另建重复任务。北京时间每日合格新增采购商50家、存量联系人核验至少15家、存量Logo核验至少20家；先读取当日已完成与检查点，只补缺口，批量读取必要字段并本地去重，写入前重新核查当前CRM，回读后计成果。童车/TUTE独立管理；实时核查Google和Meta，数据不足不强行修改，不提高预算、不充值。邮件首信加跟进每日与滚动24小时总计最多5封，仅发送用户已明确批准的具体收件人、正文、附件版本；回复、退订、拒绝、硬退信立即停止营销。保留原客户归属和销售记录；禁止删除真实客户、重要代码、产品资料，禁止改变Supabase权限与RLS。产品事实、图片与预算遵循最新明确用户指示；冲突未核实则不执行相关外部变更。历史细节按需查 outputs 不存在时查本次备份 $HOME/Documents/Codex/2026-10-20/referenced-chatgpt-conversation-this-is-an/outputs/quota-optimization/backup/instructions-skills-automations.tgz 中原 automation/automation.toml，不将历史数值当实时事实。失败最多重试一次后保存具体阻塞，继续独立工作，未达目标明确缺口。只输出一份有证据路径的完成/待审核/阻塞摘要；状态无变化或无可行动事项时保持安静，仅在有意义变化、完成、失败或需要用户操作时通知。
```
