#!/usr/bin/env node
// 把 Claude Code 的本地会话（~/.claude/projects/*/*.jsonl）转换成 Markdown 归档和索引。
// 只读原始数据；输出写到本脚本上一级目录的 Claude聊天记录/。用法：node convert_claude_history.mjs [claudeDir] [outDir]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const CLAUDE = process.argv[2] || path.join(os.homedir(), '.claude');
const OUT = process.argv[3] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HIST = path.join(OUT, 'Claude聊天记录');
const DESKTOP = path.join(os.homedir(), 'Library/Application Support/Claude/claude-code-sessions');
const SKIP_PROJECTS = [/claude-mem-observer-sessions/];
const MAX_USER = 20000, MAX_TEXT = 30000, MAX_TOOL = 240;

const clip = (s, n) => (s.length > n ? s.slice(0, n) + `\n…（已截断，原文 ${s.length} 字）` : s);
const safe = (s) => (s || '未命名').replace(/[\/\\:*?"<>|\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
const rel = (p) => path.relative(OUT, p).split(path.sep).map(encodeURIComponent).join('/');
const cst = (iso) => {
  const d = new Date(typeof iso === 'string' && /^\d+$/.test(iso) ? Number(iso) : iso);
  return isNaN(d) ? '' : new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
};

// ---------- 桌面版会话标题 ----------
const desktop = new Map();
function* walkJson(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walkJson(p);
    else if (/^local_.*\.json$/.test(e.name)) yield p;
  }
}
for (const f of walkJson(DESKTOP)) {
  try {
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (d.cliSessionId) desktop.set(d.cliSessionId, { title: d.title, archived: d.isArchived, model: d.model });
  } catch {}
}

// ---------- 读取会话 ----------
function toolLine(b) {
  const i = b.input || {};
  const pick = i.description || i.command || i.file_path || i.path || i.pattern || i.query || i.url || i.prompt || i.skill || i.taskId || '';
  return `\`${b.name}\` ${clip(String(pick).replace(/\s+/g, ' '), MAX_TOOL).replace(/`/g, "'")}`;
}

function userText(c) {
  if (typeof c === 'string') return c;
  if (!Array.isArray(c)) return '';
  if (c.some((b) => b.type === 'tool_result')) return '';
  return c.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
}

function isNoise(t) {
  const s = t.trim();
  return !s || /^<(system-reminder|local-command-|command-name|command-message|task-notification|ide_)/.test(s) || s.startsWith('Caveat: The messages below');
}

async function readSession(file) {
  const rl = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });
  const ev = [];
  let title = '', cwd = '', sid = '', first = '', last = '', version = '', compactions = 0;
  for await (const line of rl) {
    if (!line) continue;
    let d;
    try { d = JSON.parse(line); } catch { continue; }
    if (d.type === 'custom-title' && d.customTitle) title = d.customTitle;
    if (d.sessionId && !sid) sid = d.sessionId;
    if (d.cwd && !cwd) cwd = d.cwd;
    if (d.version) version = d.version;
    if (d.timestamp) { first ||= d.timestamp; last = d.timestamp; }
    if (d.isSidechain) continue;
    const m = d.message;
    if (d.type === 'user' && m) {
      if (d.isCompactSummary) { compactions++; ev.push({ k: 'compact', ts: d.timestamp }); continue; }
      if (d.isMeta) continue;
      const t = userText(m.content);
      if (!isNoise(t)) ev.push({ k: 'user', ts: d.timestamp, text: t.trim() });
    } else if (d.type === 'assistant' && m && Array.isArray(m.content)) {
      for (const b of m.content) {
        if (b.type === 'text' && b.text.trim()) ev.push({ k: 'text', ts: d.timestamp, text: b.text.trim() });
        else if (b.type === 'tool_use') ev.push({ k: 'tool', ts: d.timestamp, text: toolLine(b) });
      }
    }
  }
  return { ev, title, cwd, sid, first, last, version, compactions };
}

// ---------- 主流程 ----------
fs.mkdirSync(HIST, { recursive: true });
const rows = [];
const projectsDir = path.join(CLAUDE, 'projects');
for (const proj of fs.readdirSync(projectsDir)) {
  if (SKIP_PROJECTS.some((r) => r.test(proj))) continue;
  const pdir = path.join(projectsDir, proj);
  if (!fs.statSync(pdir).isDirectory()) continue;
  for (const name of fs.readdirSync(pdir).filter((n) => n.endsWith('.jsonl'))) {
    const s = await readSession(path.join(pdir, name));
    if (!s.ev.some((e) => e.k === 'user')) continue;
    const id = s.sid || name.replace('.jsonl', '');
    const dk = desktop.get(id) || {};
    const firstUser = s.ev.find((e) => e.k === 'user').text;
    const title = dk.title || s.title || firstUser.split('\n')[0].slice(0, 60);
    const day = cst(s.first).slice(0, 10) || 'unknown';
    const dir = path.join(HIST, day.slice(0, 7));
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${day}_${cst(s.first).slice(11).replace(':', '')}_${safe(title)}_${id.slice(0, 8)}.md`);

    const out = ['---', `title: ${JSON.stringify(title)}`, `session_id: ${id}`, `created: ${cst(s.first)} (北京时间)`, `updated: ${cst(s.last)} (北京时间)`, `cwd: ${JSON.stringify(s.cwd)}`];
    if (dk.model) out.push(`model: ${dk.model}`);
    out.push(`claude_code_version: ${s.version}`, `compactions: ${s.compactions}`, `original_file: ${JSON.stringify(path.join(pdir, name).replace(os.homedir(), '~'))}`, '---', '', `# ${title}`, '');
    out.push('> 从 Claude Code 本地会话转换。只保留用户消息、Claude 回复和工具调用摘要；思考过程和工具输出原文留在原始文件中。', '');
    const n = { user: 0, text: 0, tool: 0 };
    let buf = [];
    const flush = () => {
      if (!buf.length) return;
      out.push(`<details><summary>工具调用 ${buf.length} 次</summary>`, '', ...buf.map((x) => `- ${x}`), '', '</details>', '');
      buf = [];
    };
    for (const e of s.ev) {
      if (e.k === 'tool') { buf.push(e.text); n.tool++; continue; }
      flush();
      if (e.k === 'user') { n.user++; out.push(`## 👤 用户 · ${cst(e.ts)}`, '', clip(e.text, MAX_USER), ''); }
      else if (e.k === 'compact') out.push(`---`, '', `*（${cst(e.ts)} 上下文已压缩，之后的对话接续前文）*`, '');
      else { n.text++; out.push(clip(e.text, MAX_TEXT), ''); }
    }
    flush();
    fs.writeFileSync(file, out.join('\n'));
    rows.push({ id, title, created: cst(s.first), updated: cst(s.last), cwd: s.cwd, file, compactions: s.compactions, ...n });
  }
}

rows.sort((a, b) => (a.created < b.created ? 1 : -1));
fs.writeFileSync(path.join(OUT, 'claude-threads.json'), JSON.stringify(rows.map((r) => ({ ...r, file: path.relative(OUT, r.file) })), null, 1));
const home = os.homedir();
const byCwd = new Map();
for (const r of rows) {
  const k = r.cwd.replace(home, '~') || '（无工作目录）';
  if (!byCwd.has(k)) byCwd.set(k, []);
  byCwd.get(k).push(r);
}
const idx = ['# Claude Code 聊天记录索引', '', `共 ${rows.length} 个会话。时间为北京时间，按工作目录分组，新的在前。“压缩 N 次”表示会话很长、中途自动压缩过上下文。`, ''];
for (const [k, list] of byCwd) {
  idx.push(`## ${k}（${list.length}）`, '');
  for (const r of list) idx.push(`- ${r.created.slice(0, 10)} → ${r.updated.slice(0, 10)} [${r.title.replace(/[\[\]]/g, '')}](${rel(r.file)}) · ${r.user} 条消息${r.compactions ? ` · 压缩 ${r.compactions} 次` : ''}`);
  idx.push('');
}
fs.writeFileSync(path.join(OUT, 'Claude聊天记录索引.md'), idx.join('\n') + '\n');
console.log(JSON.stringify({ sessions: rows.length, out: OUT }));
