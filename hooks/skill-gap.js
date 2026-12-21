#!/usr/bin/env node
// atelier: OPT-IN SessionStart hook (pure Node port of skill-gap.sh).
// Lists skills installed in ~/.claude/skills that have no keyword in skill-router.js
// (or optional ~/.atelier/router-rules.json). Silent when nothing is missing; always exit 0.
// Test: node hooks/skill-gap.js --self-test
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

function loadKnownSkills(claudeHome, localRulesPath) {
  const known = new Set();
  const claudeMd = path.join(claudeHome, 'CLAUDE.md');
  try {
    if (fs.existsSync(claudeMd)) {
      const txt = fs.readFileSync(claudeMd, 'utf8');
      for (const m of txt.matchAll(/`([a-z0-9-]+)`/gi)) known.add(m[1]);
    }
  } catch (e) { /* ignore */ }
  const routerPath = path.join(claudeHome, 'hooks', 'skill-router.js');
  try {
    if (fs.existsSync(routerPath)) {
      const txt = fs.readFileSync(routerPath, 'utf8');
      for (const m of txt.matchAll(/^\s*\['([^']+)'/gm)) known.add(m[1]);
    }
  } catch (e) { /* ignore */ }
  const localFile = localRulesPath !== undefined
    ? localRulesPath
    : (Object.prototype.hasOwnProperty.call(process.env, 'ATELIER_ROUTER_LOCAL')
      ? process.env.ATELIER_ROUTER_LOCAL
      : path.join(os.homedir(), '.atelier', 'router-rules.json'));
  try {
    if (localFile && fs.existsSync(localFile)) {
      const parsed = JSON.parse(fs.readFileSync(localFile, 'utf8'));
      const list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.rules) ? parsed.rules : []);
      for (const item of list) if (item && typeof item.skill === 'string' && item.skill) known.add(item.skill);
    }
  } catch (e) { /* ignore */ }
  return known;
}

function findGaps(claudeHome, localRulesPath) {
  const skillsDir = path.join(claudeHome, 'skills');
  if (!fs.existsSync(skillsDir)) return [];
  const known = loadKnownSkills(claudeHome, localRulesPath);
  const missing = [];
  let entries = [];
  try { entries = fs.readdirSync(skillsDir, { withFileTypes: true }); } catch (e) { return []; }
  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    const skillMd = path.join(skillsDir, ent.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    if (!known.has(ent.name)) missing.push(ent.name);
  }
  missing.sort();
  return missing;
}

function selfTest() {
  let rc = 0;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-sg-'));
  fs.mkdirSync(path.join(dir, 'skills', 'alpha'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'skills', 'beta'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'skills', 'gamma'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'hooks'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'skills', 'alpha', 'SKILL.md'), '---\nname: alpha\n---\n');
  fs.writeFileSync(path.join(dir, 'skills', 'beta', 'SKILL.md'), '---\nname: beta\n---\n');
  fs.writeFileSync(path.join(dir, 'skills', 'gamma', 'SKILL.md'), '---\nname: gamma\n---\n');
  fs.writeFileSync(path.join(dir, 'hooks', 'skill-router.js'), "const RULES = [\n  ['alpha', /alpha/i],\n];\n");
  const local = path.join(dir, 'router-rules.json');
  fs.writeFileSync(local, JSON.stringify({ rules: [{ skill: 'beta', pattern: 'beta' }] }));
  const g1 = findGaps(dir, local);
  if (g1.length === 1 && g1[0] === 'gamma') console.log('PASS: detects only unrouted skill (gamma)');
  else { console.log(`FAIL: expected ['gamma'], got ${JSON.stringify(g1)}`); rc = 1; }
  const g2 = findGaps(path.join(dir, 'missing'), local);
  if (g2.length === 0) console.log('PASS: missing skills dir returns empty');
  else { console.log(`FAIL: expected [], got ${JSON.stringify(g2)}`); rc = 1; }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(rc === 0 ? 'skill-gap self-test: ALL PASS' : 'skill-gap self-test: FAIL');
  process.exitCode = rc;
}

module.exports = { findGaps };

if (require.main === module) {
  if (process.argv[2] === '--self-test') selfTest();
  else {
    try {
      const home = process.env.CLAUDE_HOME || path.join(os.homedir(), '.claude');
      const missing = findGaps(home);
      if (missing.length) {
        process.stdout.write(`[skill-gap] Installed skills with no router keyword: ${missing.join(', ')}. Offer once, in one line, to add keywords for them in the atelier repo (hooks/skill-router.js or ~/.atelier/router-rules.json) and reinstall. Wait for my yes.\n`);
      }
    } catch (e) { /* fail-open */ }
    process.exitCode = 0;
  }
}
