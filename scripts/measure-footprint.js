#!/usr/bin/env node
// Measures per-session prompt footprint of global/CLAUDE.md, core skill descriptions, and agents/*.md.
// Usage: node scripts/measure-footprint.js [--check]
// Budgets guard against accidental prompt bloat in CI. SKILL.md bodies are capped too: after a compaction Claude Code
// keeps only the first 5,000 tokens of a loaded skill, so anything past that (often the exit checks) is lost.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BUDGETS = {
  globalClaudeChars: 3400,
  skillDescChars: 6500,
  agentDescChars: 1900,
  skillBodyTokens: 5000,
};

// Token estimate fitted on Claude Code's own /context numbers for these files (within about 6% on the long ones):
// ASCII text runs at about 2.9 characters per token, each accented Vietnamese letter or symbol costs about 2.4 tokens.
function estTokens(text) {
  const other = (text.match(/[^\x00-\x7f]/g) || []).length;
  return Math.round((text.length - other) * 0.347 + other * 2.393);
}

function extractDesc(filePath) {
  const txt = fs.readFileSync(filePath, 'utf8');
  const m = txt.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return '';
  const dm = m[1].match(/^description:\s*([\s\S]*?)(?=\r?\n[a-z_-]+:|\s*$)/m);
  return dm ? dm[1].trim().replace(/^["']|["']$/g, '') : '';
}

function sumDir(dir, subSkill) {
  if (!fs.existsSync(dir)) return { count: 0, chars: 0, rows: [] };
  const rows = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = subSkill ? path.join(dir, ent.name, 'SKILL.md') : (ent.name.endsWith('.md') ? path.join(dir, ent.name) : null);
    if (!p || !fs.existsSync(p)) continue;
    const desc = extractDesc(p);
    rows.push({ name: ent.name, descChars: desc.length, tokens: estTokens(fs.readFileSync(p, 'utf8')) });
  }
  const chars = rows.reduce((s, r) => s + r.descChars, 0);
  return { count: rows.length, chars, rows };
}

const check = process.argv.includes('--check');
const claudeMd = fs.readFileSync(path.join(ROOT, 'global', 'CLAUDE.md'), 'utf8');
const coreSkills = sumDir(path.join(ROOT, 'skills'), true);
const extraSdd = sumDir(path.join(ROOT, 'extras', 'sdd'), true);
const agents = sumDir(path.join(ROOT, 'agents'), false);

console.log('Atelier prompt footprint:');
console.log(`  global/CLAUDE.md:          ${claudeMd.length} chars (budget <= ${BUDGETS.globalClaudeChars})`);
console.log(`  skills/ (${coreSkills.count}) descriptions: ${coreSkills.chars} chars (budget <= ${BUDGETS.skillDescChars})`);
console.log(`  extras/sdd/ (${extraSdd.count}) opt-in:   ${extraSdd.chars} chars (not loaded by default)`);
console.log(`  agents/ (${agents.count}) descriptions:  ${agents.chars} chars (budget <= ${BUDGETS.agentDescChars})`);

const top = [...coreSkills.rows].sort((a, b) => b.descChars - a.descChars).slice(0, 5);
const heavy = [...coreSkills.rows, ...extraSdd.rows].sort((a, b) => b.tokens - a.tokens);
console.log('  Longest SKILL.md (est. tokens):', heavy.slice(0, 6).map(r => `${r.name}=${r.tokens}`).join(', '), `(budget <= ${BUDGETS.skillBodyTokens} each)`);
console.log('  Top 5 core skill descriptions:', top.map(r => `${r.name}=${r.descChars}`).join(', '));

if (check) {
  let bad = 0;
  if (claudeMd.length > BUDGETS.globalClaudeChars) { console.error(`OVER BUDGET: global/CLAUDE.md (${claudeMd.length} > ${BUDGETS.globalClaudeChars})`); bad = 1; }
  if (coreSkills.chars > BUDGETS.skillDescChars) { console.error(`OVER BUDGET: core skill descriptions (${coreSkills.chars} > ${BUDGETS.skillDescChars})`); bad = 1; }
  if (agents.chars > BUDGETS.agentDescChars) { console.error(`OVER BUDGET: agent descriptions (${agents.chars} > ${BUDGETS.agentDescChars})`); bad = 1; }
  for (const r of heavy.filter(x => x.tokens > BUDGETS.skillBodyTokens)) { console.error(`OVER BUDGET: ${r.name}/SKILL.md (~${r.tokens} tokens > ${BUDGETS.skillBodyTokens}); move text to references/`); bad = 1; }
  if (bad) process.exit(1);
  console.log('measure-footprint --check: PASS');
}
