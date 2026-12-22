#!/usr/bin/env node
// atelier: merge helpers used by the installers (needs only node). Idempotent; always backs up first.
//   node wire.js claude-md <target CLAUDE.md> <block file>   replace/insert the atelier block
//   node wire.js agents-md <target AGENTS.md> <block file>   same, for the Codex file ~/.codex/AGENTS.md
//   node wire.js settings <settings.json>                   register the atelier hooks
//   node wire.js retire <settings.json>                     drop entries of hooks atelier no longer ships (writes only if it finds one)
const fs = require('fs');
const path = require('path');
const [, , cmd, target, blockFile] = process.argv;
const BEGIN = '<!-- atelier:begin', END = '<!-- atelier:end -->';

function backup(file) {
  if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.atelier-bak-${Date.now()}`);
}

function mergeClaudeMd() {
  const src = fs.readFileSync(blockFile, 'utf8').trim();
  const sb = src.indexOf(BEGIN), se = src.indexOf(END);
  const exists = fs.existsSync(target) && fs.readFileSync(target, 'utf8').trim();
  const block = exists && sb !== -1 && se > sb ? src.slice(sb, se + END.length) : src;
  let cur = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const b = cur.indexOf(BEGIN), e = cur.indexOf(END);
  if (b !== -1 && e > b) {
    cur = cur.slice(0, b) + block + cur.slice(e + END.length);
  } else {
    cur = cur.replace(/^## Atelier workflow[^\n]*\n[\s\S]*?(?=^## |(?![\s\S]))/m, '');
    cur = cur.replace(/\s+$/, '') + (cur.trim() ? '\n\n' : '') + block;
  }
  backup(target);
  fs.writeFileSync(target, cur.replace(/\s+$/, '') + '\n');
  console.log(`merged atelier block into ${target}`);
}

function mergeAgentsMd() {
  const src = fs.readFileSync(blockFile, 'utf8');
  const sb = src.indexOf(BEGIN), se = src.indexOf(END);
  if (sb === -1 || se < sb) { console.error(`no atelier block markers in ${blockFile}`); process.exit(1); }
  const block = src.slice(sb, se + END.length);
  let cur = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const b = cur.indexOf(BEGIN), e = cur.indexOf(END);
  if (b !== -1 && e > b) {
    cur = cur.slice(0, b) + block + cur.slice(e + END.length);
  } else if (/^## Atelier workflow/m.test(cur)) {
    cur = cur.replace(/^## Atelier workflow[^\n]*\n[\s\S]*?(?=^## Code discipline|(?![\s\S]))/m, () => block + '\n\n');
    const bi = cur.indexOf(block) + block.length;
    cur = cur.slice(0, bi) + cur.slice(bi).replace(/^## Code discipline[^\n]*\n[\s\S]*?(?=^## |(?![\s\S]))/m, '');
  } else {
    cur = cur.replace(/\s+$/, '') + (cur.trim() ? '\n\n' : '') + block;
  }
  backup(target);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, cur.replace(/\s+$/, '') + '\n');
  console.log(`merged atelier block into ${target}`);
}

// Hooks atelier used to ship. Their files are deleted on upgrade, so a leftover entry would fail on every event.
const RETIRED = ['foreman-nudge', 'skill-router', 'skill-gap'];

// Windows PowerShell 5.1 writes a BOM in front of the JSON
const readSettings = () => JSON.parse(fs.readFileSync(target, 'utf8').replace(/^\uFEFF/, ''));

// name of the atelier hook a command runs (~/.claude/hooks/<name>), or ''. Anything in another folder is not ours.
function atelierHook(h, names) {
  const m = String((h && h.command) || '').match(/[\\/]\.claude[\\/]hooks[\\/]([\w-]+)\.(js|sh)\b/);
  return m && names.includes(m[1]) ? m[1] : '';
}

// An edited hook file is kept by the installer, so its entry still works and stays too.
const fileKept = (name) => ['js', 'sh'].some(x => fs.existsSync(path.join(path.dirname(target), 'hooks', `${name}.${x}`)));

// Removes the entries of retired hooks (~/.claude/hooks/<name>.js or .sh) from a settings object; returns the removed names.
function dropRetired(s) {
  const removed = new Set();
  if (!s || !s.hooks || typeof s.hooks !== 'object') return [];
  const gone = RETIRED.filter(name => !fileKept(name));
  for (const event of Object.keys(s.hooks)) {
    if (!Array.isArray(s.hooks[event])) continue;
    let hit = false;
    const groups = [];
    for (const g of s.hooks[event]) {
      const all = (g && Array.isArray(g.hooks)) ? g.hooks : null;
      if (!all) { groups.push(g); continue; }
      const kept = all.filter(h => {
        const name = atelierHook(h, gone);
        if (name) { removed.add(name); hit = true; }
        return !name;
      });
      if (kept.length === all.length) groups.push(g);
      else if (kept.length) groups.push(Object.assign({}, g, { hooks: kept }));
    }
    if (!hit) continue;
    if (groups.length) s.hooks[event] = groups; else delete s.hooks[event];
  }
  return [...removed];
}

function retireSettings() {
  if (!fs.existsSync(target)) return;
  let s;
  try { s = readSettings(); } catch (e) {
    console.log(`WARN     could not read ${target} (${e.message}); if it still names ${RETIRED.join(', ')}, delete those hook entries by hand`);
    return;
  }
  const removed = dropRetired(s);
  if (!removed.length) return;
  backup(target);
  fs.writeFileSync(target, JSON.stringify(s, null, 2) + '\n');
  console.log(`removed retired hook entries from ${target}: ${removed.join(', ')}`);
}

function wireSettings() {
  const s = fs.existsSync(target) ? readSettings() : {};
  dropRetired(s);
  s.hooks = s.hooks || {};
  const add = (event, matcher, command) => {
    const list = (s.hooks[event] = s.hooks[event] || []);
    const key = command.split('/').pop();
    if (list.some(g => (g.hooks || []).some(h => (h.command || '').includes(key)))) return;
    const group = { hooks: [{ type: 'command', command }] };
    if (matcher) group.matcher = matcher;
    list.push(group);
  };
  const migrate = (event, oldKey, command) => {
    for (const g of s.hooks[event] || []) for (const h of g.hooks || []) if ((h.command || '').includes(oldKey)) h.command = command;
  };
  // PreToolUse: replace separate git-guard/danger-guard atelier entries with single pre-tool-guard.js dispatcher
  if (Array.isArray(s.hooks.PreToolUse)) {
    const kept = [];
    for (const g of s.hooks.PreToolUse) {
      const hs = (g.hooks || []).filter(h => !atelierHook(h, ['git-guard', 'danger-guard']));
      if (hs.length > 0) kept.push(Object.assign({}, g, { hooks: hs }));
    }
    s.hooks.PreToolUse = kept;
  }
  add('PreToolUse', 'Bash|PowerShell', 'node ~/.claude/hooks/pre-tool-guard.js');
  // Stop: migrate giveup-guard.sh -> giveup-guard.js
  migrate('Stop', 'giveup-guard.sh', 'node ~/.claude/hooks/giveup-guard.js');
  add('Stop', null, 'node ~/.claude/hooks/giveup-guard.js');

  backup(target);
  fs.writeFileSync(target, JSON.stringify(s, null, 2) + '\n');
  console.log(`atelier hooks registered in ${target}`);
}

if (cmd === 'claude-md' && target && blockFile) mergeClaudeMd();
else if (cmd === 'agents-md' && target && blockFile) mergeAgentsMd();
else if (cmd === 'settings' && target) wireSettings();
else if (cmd === 'retire' && target) retireSettings();
else { console.error('usage: wire.js claude-md <target> <block> | agents-md <target> <block> | settings <settings.json> | retire <settings.json>'); process.exit(2); }
