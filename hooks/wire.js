#!/usr/bin/env node
// atelier: merge helpers used by the installers (needs only node). Idempotent; always backs up first.
//   node wire.js claude-md <target CLAUDE.md> <block file>   replace/insert the atelier block
//   node wire.js agents-md <target AGENTS.md> <block file>   same, for the Codex file ~/.codex/AGENTS.md
//   node wire.js settings <settings.json>                   register the atelier hooks
const fs = require('fs');
const [, , cmd, target, blockFile] = process.argv;
const BEGIN = '<!-- atelier:begin', END = '<!-- atelier:end -->';

function backup(file) {
  if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.atelier-bak-${Date.now()}`);
}

function mergeClaudeMd() {
  const src = fs.readFileSync(blockFile, 'utf8').trim();
  // fresh install gets the whole file; otherwise only the marked block is merged, so your own sections stay yours
  const sb = src.indexOf(BEGIN), se = src.indexOf(END);
  const exists = fs.existsSync(target) && fs.readFileSync(target, 'utf8').trim();
  const block = exists && sb !== -1 && se > sb ? src.slice(sb, se + END.length) : src;
  let cur = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const b = cur.indexOf(BEGIN), e = cur.indexOf(END);
  if (b !== -1 && e > b) {
    cur = cur.slice(0, b) + block + cur.slice(e + END.length);
  } else {
    // first merge: drop the old unmarked "## Atelier workflow" section, keep everything else
    cur = cur.replace(/^## Atelier workflow[^\n]*\n[\s\S]*?(?=^## |(?![\s\S]))/m, '');
    cur = cur.replace(/\s+$/, '') + (cur.trim() ? '\n\n' : '') + block;
  }
  backup(target);
  fs.writeFileSync(target, cur.replace(/\s+$/, '') + '\n');
  console.log(`merged atelier block into ${target}`);
}

function mergeAgentsMd() {
  // same marked block as CLAUDE.md, merged into a Codex-style AGENTS.md; text outside the markers is never touched
  const src = fs.readFileSync(blockFile, 'utf8');
  const sb = src.indexOf(BEGIN), se = src.indexOf(END);
  if (sb === -1 || se < sb) { console.error(`no atelier block markers in ${blockFile}`); process.exit(1); }
  const block = src.slice(sb, se + END.length);
  let cur = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const b = cur.indexOf(BEGIN), e = cur.indexOf(END);
  if (b !== -1 && e > b) {
    cur = cur.slice(0, b) + block + cur.slice(e + END.length);
  } else if (/^## Atelier workflow/m.test(cur)) {
    // one-time migration of an unmarked file: the old section runs up to "## Code discipline" (or the end);
    // the block now carries Code discipline itself, so the old standalone copy after it is dropped
    cur = cur.replace(/^## Atelier workflow[^\n]*\n[\s\S]*?(?=^## Code discipline|(?![\s\S]))/m, () => block + '\n\n');
    const bi = cur.indexOf(block) + block.length;
    cur = cur.slice(0, bi) + cur.slice(bi).replace(/^## Code discipline[^\n]*\n[\s\S]*?(?=^## |(?![\s\S]))/m, '');
  } else {
    cur = cur.replace(/\s+$/, '') + (cur.trim() ? '\n\n' : '') + block;
  }
  backup(target);
  fs.mkdirSync(require('path').dirname(target), { recursive: true }); // ~/.codex may not exist yet
  fs.writeFileSync(target, cur.replace(/\s+$/, '') + '\n');
  console.log(`merged atelier block into ${target}`);
}

function wireSettings() {
  const s = fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, 'utf8')) : {};
  s.hooks = s.hooks || {};
  const add = (event, matcher, command) => {
    const list = (s.hooks[event] = s.hooks[event] || []);
    const key = command.split('/').pop();
    if (list.some(g => (g.hooks || []).some(h => (h.command || '').includes(key)))) return;
    const group = { hooks: [{ type: 'command', command }] };
    if (matcher) group.matcher = matcher;
    list.push(group);
  };
  // older installs registered the sh version of skill-router, foreman-nudge and git-guard: swap that command for the node one in place
  const migrate = (event, oldKey, command) => {
    for (const g of s.hooks[event] || []) for (const h of g.hooks || []) if ((h.command || '').includes(oldKey)) h.command = command;
  };
  migrate('UserPromptSubmit', 'skill-router.sh', 'node ~/.claude/hooks/skill-router.js');
  add('UserPromptSubmit', null, 'node ~/.claude/hooks/skill-router.js');
  add('SessionStart', null, 'sh ~/.claude/hooks/skill-gap.sh');
  migrate('PostToolUse', 'foreman-nudge.sh', 'node ~/.claude/hooks/foreman-nudge.js');
  add('PostToolUse', null, 'node ~/.claude/hooks/foreman-nudge.js');
  // older installs matched Bash only: widen that git-guard entry in place so PowerShell calls are guarded too
  for (const g of s.hooks.PreToolUse || []) if (g.matcher === 'Bash' && (g.hooks || []).some(h => (h.command || '').includes('git-guard.sh'))) g.matcher = 'Bash|PowerShell';
  migrate('PreToolUse', 'git-guard.sh', 'node ~/.claude/hooks/git-guard.js');
  add('PreToolUse', 'Bash|PowerShell', 'node ~/.claude/hooks/git-guard.js');
  add('PreToolUse', 'Bash|PowerShell', 'node ~/.claude/hooks/danger-guard.js'); // catastrophic rm/format/dd; add() skips it when already registered
  add('Stop', null, 'sh ~/.claude/hooks/giveup-guard.sh');
  backup(target);
  fs.writeFileSync(target, JSON.stringify(s, null, 2) + '\n');
  console.log(`atelier hooks registered in ${target}`);
}

if (cmd === 'claude-md' && target && blockFile) mergeClaudeMd();
else if (cmd === 'agents-md' && target && blockFile) mergeAgentsMd();
else if (cmd === 'settings' && target) wireSettings();
else { console.error('usage: wire.js claude-md <target> <block> | agents-md <target> <block> | settings <settings.json>'); process.exit(2); }
