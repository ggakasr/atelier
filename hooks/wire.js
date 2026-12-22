#!/usr/bin/env node
// atelier: merge helpers used by the installers (needs only node). Idempotent; always backs up first.
//   node wire.js claude-md <target CLAUDE.md> <block file>   replace/insert the atelier block
//   node wire.js agents-md <target AGENTS.md> <block file>   same, for the Codex file ~/.codex/AGENTS.md
//   node wire.js settings <settings.json>                   register the atelier hooks
//   node wire.js retire <settings.json>                     drop entries of hooks atelier no longer ships (writes only if it finds one)
const fs = require('fs');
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
  fs.mkdirSync(require('path').dirname(target), { recursive: true });
  fs.writeFileSync(target, cur.replace(/\s+$/, '') + '\n');
  console.log(`merged atelier block into ${target}`);
}

// Hooks atelier used to ship. Their files are deleted on upgrade, so a leftover entry would fail on every event.
const RETIRED = ['foreman-nudge'];

// Removes the entries of retired hooks (…/hooks/<name>.js or .sh) from a settings object; returns the removed names.
function dropRetired(s) {
  const removed = new Set();
  if (!s || !s.hooks || typeof s.hooks !== 'object') return [];
  const re = new RegExp(`[\\\\/]hooks[\\\\/](${RETIRED.join('|')})\\.(?:js|sh)\\b`);
  for (const event of Object.keys(s.hooks)) {
    if (!Array.isArray(s.hooks[event])) continue;
    let hit = false;
    const groups = [];
    for (const g of s.hooks[event]) {
      const all = (g && Array.isArray(g.hooks)) ? g.hooks : null;
      if (!all) { groups.push(g); continue; }
      const kept = all.filter(h => {
        const m = String((h && h.command) || '').match(re);
        if (m) { removed.add(m[1]); hit = true; }
        return !m;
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
  try { s = JSON.parse(fs.readFileSync(target, 'utf8')); } catch (e) {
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
  const s = fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, 'utf8')) : {};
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
  // UserPromptSubmit: pure Node skill-router.js
  migrate('UserPromptSubmit', 'skill-router.sh', 'node ~/.claude/hooks/skill-router.js');
  add('UserPromptSubmit', null, 'node ~/.claude/hooks/skill-router.js');
  // SessionStart: migrate skill-gap.sh -> skill-gap.js
  migrate('SessionStart', 'skill-gap.sh', 'node ~/.claude/hooks/skill-gap.js');
  add('SessionStart', null, 'node ~/.claude/hooks/skill-gap.js');
  // PreToolUse: replace separate git-guard/danger-guard atelier entries with single pre-tool-guard.js dispatcher
  if (Array.isArray(s.hooks.PreToolUse)) {
    const kept = [];
    for (const g of s.hooks.PreToolUse) {
      const hs = (g.hooks || []).filter(h => {
        const c = h.command || '';
        return !c.includes('git-guard.sh') && !c.includes('git-guard.js') && !c.includes('danger-guard.js');
      });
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
