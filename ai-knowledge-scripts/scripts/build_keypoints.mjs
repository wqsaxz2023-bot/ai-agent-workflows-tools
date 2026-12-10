#!/usr/bin/env node
// 给 关键点/*.md 附上自动生成的详细部分：Codex 记忆任务组、Claude 记忆文件、claude-mem 最近会话总结。
// 每个文件里 MARKER 之前是手写要点（保留不动），之后每次运行整体重写。用法：node build_keypoints.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const HOME = os.homedir();
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KP = path.join(ROOT, '关键点');
const CODEX_MEM = path.join(HOME, '.codex/memories');
const CLAUDE_MEM = path.join(HOME, '.claude/projects/-Users-<MAINTAINER>-Documents-ClaudeCodeProjects------------assets/memory');
const CMEM_DB = path.join(HOME, '.claude-mem/claude-mem.db');
const MARKER = '<!-- 以下由 scripts/build_keypoints.mjs 自动生成，重建时会覆盖；手写内容请写在这一行之上 -->';
const RECENT = 6;

const TOPICS = [
  {
    file: '01-用户偏好与工作规则.md',
    codexSummary: true,
    groups: [],
    claude: ['ecommerce-no-brand', 'no-dense-droplets', 'garment-wording-briefs', 'no-narration-music-only'],
    cmem: [],
  },
  {
    file: '02-海外获客-童车出海通-Tianlai-TUTE.md',
    groups: ['Overseas customer-growth', 'Tianlai Toys inquiry', 'n8n production', 'TUTE static-site', 'Overseas CRM project slimming', 'Existing-site redesign with preview-only', 'Muse business handoff'],
    claude: [],
    cmem: ['外海客户获客系统', 'referenced-chatgpt-conversation-this-is-an'],
  },
  {
    file: '03-电商平台系统与运营.md',
    groups: ['Existing e-commerce platform profit', 'Existing Netlify business-app UI redesign', 'E-commerce sales-region', 'Douyin shop washing-machine Qianchuan', 'China e-commerce callback compliance', 'Aliyun SMS readiness'],
    claude: ['aliyun-sms-setup-facts'],
    cmem: ['g-p-6abbc1ec16648191b6004abc36d397ad'],
  },
  {
    file: '04-洗衣机产品视觉-3D视频-电商图.md',
    groups: ['GitHub/Claude Code 3D video stack', 'Local Three.js dual-tub', '0.7kg washer e-commerce render', 'Appliance visual prototype', 'Dual-tub washer assets', 'Shoe-washer', 'E-commerce product image set', 'Batch luxury product-image', 'Douyin ingest'],
    claude: ['xlb09-washer-structure-facts', 'twin-3d-commercial-remotion-facts', 'chuankete-3d-studio-facts', 'realistic-cycles-scenes-facts', 'pulsator-07kg-main-image-facts', 'pulsator-07kg-demo-video-facts', 'pulsator-07kg-ecommerce-facts', 'pulsator-07kg-blender-ad-facts', 'single-drum-stp2-facts'],
    cmem: ['assets', 'referenced-chatgpt-conversation-this-is-an-4'],
  },
  {
    file: '05-AI工具与本机环境.md',
    groups: ['Explicit no-file-access', 'REA MCP', 'Notion company knowledge', 'Local Codex context management', '仓颉', 'Grok cloud', 'ChatCut Desktop', 'Codex project identity', 'Codex skill installation', 'Claude Code knowledge-work', 'Daily Chinese GitHub', 'Desktop Commander remote-device', 'macOS cleanup', 'Shadowrocket'],
    claude: ['chatgpt-to-claude-migration'],
    cmem: ['g-p-6aca032683b88191973880c77dabc29f'],
    fallback: true,
  },
];

// ---------- Codex 记忆任务组 ----------
const memText = fs.readFileSync(path.join(CODEX_MEM, 'MEMORY.md'), 'utf8');
const groups = [];
for (const part of memText.split(/^(?=# Task Group: )/m)) {
  const m = part.match(/^# Task Group: (.+)$/m);
  if (!m) continue;
  const body = part
    .replace(/^# Task Group: .+\n/, '')
    .replace(/^(#{2,3}) /gm, '$1# ')
    .replace(/(^|[\s(])rollout_summaries\//g, `$1${CODEX_MEM.replace(HOME, '~')}/rollout_summaries/`);
  groups.push({ title: m[1].trim(), body: body.trim(), used: false });
}

// ---------- Claude 记忆 ----------
function claudeMemory(name) {
  const f = path.join(CLAUDE_MEM, `${name}.md`);
  if (!fs.existsSync(f)) return null;
  const t = fs.readFileSync(f, 'utf8');
  const desc = (t.match(/^description:\s*(.+)$/m) || [])[1] || '';
  return { name, desc, body: t.replace(/^---[\s\S]*?\n---\n/, '').replace(/^(#{1,4}) /gm, '#### ').trim() };
}

// ---------- claude-mem 最近会话总结 ----------
let db = null;
try { db = new DatabaseSync(CMEM_DB, { readOnly: true }); } catch (e) { console.error('claude-mem 数据库不可读：', e.message); }
const one = (s) => (s || '').replace(/\s+/g, ' ').trim();
function recent(project) {
  if (!db) return [];
  return db.prepare('select created_at, request, completed, next_steps from session_summaries where project = ? order by created_at desc limit ?').all(project, RECENT);
}

const cst = (iso) => new Date(new Date(iso).getTime() + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');

for (const t of TOPICS) {
  const file = path.join(KP, t.file);
  const head = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split(MARKER)[0].trimEnd() : `# ${t.file.replace(/^\d+-|\.md$/g, '')}`;
  const out = [head, '', MARKER, '', `> 自动生成于 ${cst(new Date().toISOString())}（北京时间）。来源：Codex 记忆 \`~/.codex/memories\`、Claude 记忆、claude-mem 数据库。英文部分是 Codex 原始记忆，保留原文便于检索。`, ''];

  const recs = t.cmem.flatMap((p) => recent(p).map((r) => ({ ...r, project: p }))).sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, RECENT);
  if (recs.length) {
    out.push('## 最近进展（claude-mem 会话总结）', '');
    for (const r of recs) {
      out.push(`- **${cst(r.created_at)}** ${one(r.request)}`);
      if (r.completed) out.push(`  - 完成：${one(r.completed)}`);
      if (r.next_steps) out.push(`  - 下一步：${one(r.next_steps)}`);
    }
    out.push('');
  }

  const mems = t.claude.map(claudeMemory).filter(Boolean);
  if (mems.length) {
    out.push('## Claude 记忆', '');
    for (const m of mems) out.push(`### ${m.name}`, '', `*${m.desc}*`, '', m.body, '');
  }

  if (t.codexSummary) {
    const s = fs.readFileSync(path.join(CODEX_MEM, 'memory_summary.md'), 'utf8').replace(/^v\d+\s*/, '').replace(/^## /gm, '### ');
    out.push('## Codex 记忆总结（memory_summary.md）', '', s.trim(), '');
  }

  const mine = groups.filter((g) => t.groups.some((k) => g.title.includes(k)) || (t.fallback && !g.used && !TOPICS.some((x) => x.groups.some((k) => g.title.includes(k)))));
  if (mine.length) {
    out.push('## Codex 详细经验（按任务组）', '');
    for (const g of mine) { g.used = true; out.push(`### ${g.title}`, '', g.body, ''); }
  }
  fs.writeFileSync(file, out.join('\n').trimEnd() + '\n');
  console.log(`${t.file}: ${mine.length} 个 Codex 任务组, ${mems.length} 条 Claude 记忆, ${recs.length} 条近况`);
}
const unused = groups.filter((g) => !g.used);
if (unused.length) console.log('未归类的任务组：', unused.map((g) => g.title));
