#!/usr/bin/env node
// 把 ~/.codex（ChatGPT/Codex 桌面版）的本地会话、项目和自动任务转换成 Claude 可读的 Markdown。
// 只读原始数据；输出写到本脚本上一级目录。用法：node convert_codex_history.mjs [codexDir] [outDir]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const CODEX = process.argv[2] || path.join(os.homedir(), '.codex');
const OUT = process.argv[3] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HIST = path.join(OUT, '聊天记录');
const MAX_USER = 20000, MAX_FINAL = 30000, MAX_NOTE = 1500, MAX_CMD = 240;

const clip = (s, n) => (s.length > n ? s.slice(0, n) + `\n…（已截断，原文 ${s.length} 字）` : s);
const safe = (s) => (s || '未命名').replace(/[\/\\:*?"<>|\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
const rel = (p) => path.relative(OUT, p).split(path.sep).map(encodeURIComponent).join('/');
const cst = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
};

// ---------- 线程标题 ----------
const titles = new Map();
for (const line of fs.readFileSync(path.join(CODEX, 'session_index.jsonl'), 'utf8').split('\n')) {
  if (!line.trim()) continue;
  try {
    const d = JSON.parse(line);
    titles.set(d.id, { name: d.thread_name, updated: d.updated_at });
  } catch {}
}

// ---------- 自动任务 ----------
function parseToml(text) {
  const o = {};
  for (const line of text.split('\n')) {
    const m = line.match(/^([A-Za-z_]+)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if (v.startsWith('"')) {
      try { v = JSON.parse(v); } catch { v = v.slice(1, -1); }
    }
    o[m[1]] = v;
  }
  return o;
}
const automations = [];
const autoDir = path.join(CODEX, 'automations');
for (const id of fs.existsSync(autoDir) ? fs.readdirSync(autoDir) : []) {
  const f = path.join(autoDir, id, 'automation.toml');
  if (!fs.existsSync(f)) continue;
  const a = parseToml(fs.readFileSync(f, 'utf8'));
  const mem = path.join(autoDir, id, 'memory.md');
  a.memory = fs.existsSync(mem) ? fs.readFileSync(mem, 'utf8') : '';
  automations.push(a);
}
const autoByThread = new Map(automations.filter((a) => a.target_thread_id).map((a) => [a.target_thread_id, a]));

// ---------- 读取会话 ----------
function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.jsonl(\.zst)?$/.test(e.name)) yield p;
  }
}

function textOf(content) {
  return (content || []).map((c) => c.text || '').join('').trim();
}

function describeItem(it) {
  switch (it.type) {
    case 'CommandExecution': {
      const c = Array.isArray(it.command) ? it.command[it.command.length - 1] : String(it.command || '');
      return `\`$ ${clip(c.replace(/\s+/g, ' '), MAX_CMD).replace(/`/g, "'")}\``;
    }
    case 'McpToolCall':
      return `工具 \`${it.server}.${it.tool}\``;
    case 'FileChange': {
      const ch = it.changes || [];
      const ps = Array.isArray(ch) ? ch.map((c) => c.path).filter(Boolean) : Object.keys(ch);
      return `改动文件 ${ps.slice(0, 6).map((p) => `\`${p}\``).join('、')}${ps.length > 6 ? ` 等 ${ps.length} 个` : ''}`;
    }
    case 'WebSearch':
      return `网页搜索 ${it.query ? `“${clip(String(it.query), 120)}”` : ''}`;
    default:
      return `${it.type}`;
  }
}

async function readSession(file) {
  const raw = fs.createReadStream(file);
  const input = file.endsWith('.zst') ? raw.pipe(zlib.createZstdDecompress()) : raw;
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  let meta = null, model = '';
  const events = [];
  for await (const line of rl) {
    if (!line) continue;
    let d;
    try { d = JSON.parse(line); } catch { continue; }
    const p = d.payload || {};
    if (d.type === 'session_meta' && !meta) { meta = p; continue; }
    if (d.type === 'turn_context' && p.model) model = p.model;
    if (p.type === 'thread_settings_applied' && p.thread_settings?.model) model = p.thread_settings.model;
    if (p.type !== 'item_completed' || !p.item) continue;
    const it = p.item, ts = d.timestamp;
    if (it.type === 'UserMessage') events.push({ k: 'user', ts, text: textOf(it.content) });
    else if (it.type === 'AgentMessage') events.push({ k: it.phase === 'commentary' ? 'note' : 'final', ts, text: textOf(it.content) });
    else if (it.type !== 'Reasoning') events.push({ k: 'tool', ts, text: describeItem(it) });
  }
  return { meta, model, events };
}

// ---------- 主流程 ----------
fs.mkdirSync(HIST, { recursive: true });
const threads = new Map();
const skipped = { guardian: 0, empty: 0, bad: 0 };
let nFiles = 0;
for (const file of walk(path.join(CODEX, 'sessions'))) {
  nFiles++;
  let s;
  try { s = await readSession(file); } catch (e) { skipped.bad++; console.error('读取失败', file, e.message); continue; }
  if (!s.meta) { skipped.bad++; continue; }
  if (s.meta.thread_source === 'guardian_review') { skipped.guardian++; continue; }
  if (!s.events.some((e) => e.k === 'user' || e.k === 'final')) { skipped.empty++; continue; }
  const id = s.meta.id;
  const t = threads.get(id) || { id, meta: s.meta, model: s.model, files: [], events: [] };
  t.files.push(file);
  t.events.push(...s.events);
  if (s.model) t.model = s.model;
  threads.set(id, t);
  if (nFiles % 50 === 0) console.log(`已扫描 ${nFiles} 个文件…`);
}

const rows = [];
for (const t of threads.values()) {
  t.events.sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
  const m = t.meta;
  const info = titles.get(t.id) || {};
  const firstUser = t.events.find((e) => e.k === 'user')?.text || '';
  const req = (firstUser.split('## My request:')[1] || firstUser).trim();
  const title = info.name || req.split('\n')[0].slice(0, 60) || '未命名';
  const created = m.timestamp || t.events[0]?.ts;
  const updated = info.updated || t.events[t.events.length - 1]?.ts;
  const sub = m.source && typeof m.source === 'object' && m.source.subagent;
  const auto = autoByThread.get(t.id);
  const day = cst(created).slice(0, 10) || 'unknown';
  const dir = path.join(HIST, day.slice(0, 7));
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${day}_${cst(created).slice(11).replace(':', '')}_${safe(title)}_${t.id.slice(-8)}.md`);

  const out = [];
  out.push('---');
  out.push(`title: ${JSON.stringify(title)}`);
  out.push(`thread_id: ${t.id}`);
  if (sub) out.push(`parent_thread_id: ${m.session_id || m.parent_thread_id}`);
  out.push(`created: ${cst(created)} (北京时间)`);
  out.push(`updated: ${cst(updated)} (北京时间)`);
  out.push(`cwd: ${JSON.stringify(m.cwd || '')}`);
  out.push(`source: ${JSON.stringify(sub ? 'subagent' : m.thread_source || m.originator || '')}`);
  if (t.model) out.push(`model: ${t.model}`);
  if (auto) out.push(`automation: ${JSON.stringify(`${auto.name}（${auto.id}，${auto.status}）`)}`);
  out.push(`original_files: ${JSON.stringify(t.files.map((f) => path.relative(CODEX, f)))}`);
  out.push('---', '', `# ${title}`, '');
  out.push(`> 从 ChatGPT/Codex 本地会话转换。只保留用户消息、助手回复和工具调用摘要；推理内容是加密的，工具输出原文留在原始文件中。`, '');
  let n = { user: 0, final: 0, tool: 0 };
  let toolBuf = [];
  const flush = () => {
    if (!toolBuf.length) return;
    out.push(`<details><summary>工具调用 ${toolBuf.length} 次</summary>`, '');
    for (const x of toolBuf) out.push(`- ${x}`);
    out.push('', '</details>', '');
    toolBuf = [];
  };
  for (const e of t.events) {
    if (e.k === 'tool') { toolBuf.push(e.text); n.tool++; continue; }
    flush();
    if (e.k === 'user') { n.user++; out.push(`## 👤 用户 · ${cst(e.ts)}`, '', clip(e.text, MAX_USER), ''); }
    else if (e.k === 'note') out.push(...clip(e.text, MAX_NOTE).split('\n').map((l) => `> ${l}`), '');
    else { n.final++; out.push(`### 🤖 助手`, '', clip(e.text, MAX_FINAL), ''); }
  }
  flush();
  fs.writeFileSync(file, out.join('\n'));
  rows.push({ id: t.id, title, created: cst(created), updated: cst(updated), cwd: m.cwd || '', sub: !!sub, auto: auto?.id || '', file, ...n });
}

// ---------- 索引 ----------
rows.sort((a, b) => (a.created < b.created ? 1 : -1));
fs.writeFileSync(path.join(OUT, 'threads.json'), JSON.stringify(rows.map((r) => ({ ...r, file: path.relative(OUT, r.file) })), null, 1));

const home = os.homedir();
const gptProjects = new Map();
const gpDir = path.join(CODEX, '.chatgpt-projects');
for (const id of fs.existsSync(gpDir) ? fs.readdirSync(gpDir) : []) {
  const a = path.join(gpDir, id, 'AGENTS.md');
  const m = fs.existsSync(a) && fs.readFileSync(a, 'utf8').match(/ChatGPT project “(.+?)”/);
  if (m) gptProjects.set(path.join(gpDir, id), m[1]);
}
const byCwd = new Map();
for (const r of rows) {
  const gp = [...gptProjects.keys()].find((p) => r.cwd.startsWith(p));
  const k = gp ? `ChatGPT 项目「${gptProjects.get(gp)}」` : r.cwd.replace(home, '~') || '（无工作目录）';
  if (!byCwd.has(k)) byCwd.set(k, []);
  byCwd.get(k).push(r);
}
const idx = ['# ChatGPT/Codex 聊天记录索引', ''];
idx.push(`共 ${rows.length} 个线程（扫描 ${nFiles} 个会话文件；跳过 ${skipped.guardian} 个自动安全审查子会话、${skipped.empty} 个空会话、${skipped.bad} 个无法读取的文件）。时间为北京时间，按工作目录分组，新的在前。`, '');
for (const [k, list] of [...byCwd.entries()].sort((a, b) => b[1].length - a[1].length)) {
  idx.push(`## ${k}（${list.length}）`, '');
  for (const r of list) {
    idx.push(`- ${r.created.slice(0, 10)} [${r.title.replace(/[\[\]]/g, '')}](${rel(r.file)})${r.sub ? ' · 子代理' : ''}${r.auto ? ` · 自动任务 ${r.auto}` : ''} · ${r.user} 问 / ${r.final} 答`);
  }
  idx.push('');
}
const local = new Set(rows.map((r) => r.id));
const cloudOnly = [...titles.entries()].filter(([id]) => !local.has(id));
idx.push(`## 只有标题、本机没有会话内容的线程（${cloudOnly.length}）`, '');
idx.push('这些线程的正文不在本机，可能在 ChatGPT 云端、已归档或已清理。完整内容需要从 ChatGPT「设置 → 数据控制 → 导出数据」取得。', '');
for (const [id, v] of cloudOnly.sort((a, b) => (a[1].updated < b[1].updated ? 1 : -1))) {
  idx.push(`- ${cst(v.updated).slice(0, 10)} ${v.name} \`${id}\``);
}
fs.writeFileSync(path.join(OUT, '聊天记录索引.md'), idx.join('\n') + '\n');

// ---------- 自动任务导出 ----------
const autoOut = path.join(OUT, '定时任务');
fs.mkdirSync(autoOut, { recursive: true });
const rowById = new Map(rows.map((r) => [r.id, r]));
const aIdx = ['# ChatGPT/Codex 自动任务清单', '', '| ID | 名称 | 状态 | 类型 | 规则 | 关联线程 |', '|---|---|---|---|---|---|'];
for (const a of automations.sort((x, y) => (x.status > y.status ? 1 : -1))) {
  const r = rowById.get(a.target_thread_id);
  const link = r ? `[${r.title.replace(/[\[\]|]/g, '')}](../${rel(r.file)})` : a.target_thread_id || (a.cwds || '');
  aIdx.push(`| ${a.id} | [${a.name}](${encodeURIComponent(a.id)}.md) | ${a.status} | ${a.kind} | \`${a.rrule}\` | ${link} |`);
  const body = [`# ${a.name}`, '', `- ID：${a.id}`, `- 状态：${a.status}`, `- 类型：${a.kind}`, `- 规则：\`${a.rrule}\``];
  if (a.model) body.push(`- 模型：${a.model}`);
  if (a.target_thread_id) body.push(`- 关联线程：${link}`);
  body.push('', '## 提示词原文', '', '```text', a.prompt || '', '```', '');
  if (a.memory) body.push('## 任务记忆（memory.md）', '', a.memory, '');
  fs.writeFileSync(path.join(autoOut, `${a.id}.md`), body.join('\n'));
}
fs.writeFileSync(path.join(autoOut, 'README.md'), aIdx.join('\n') + '\n');

console.log(JSON.stringify({ files: nFiles, threads: rows.length, skipped, cloudOnly: cloudOnly.length, automations: automations.length, out: OUT }));
