#!/usr/bin/env node
// Cross-platform verification runner for atelier (works on Windows PowerShell & POSIX).
// Usage: node scripts/verify-all.js
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
let failed = 0;
let skipped = 0;

function run(label, cmd, args) {
  process.stdout.write(`== ${label}\n`);
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', encoding: 'utf8' });
  if (r.error) {
    console.error(`FAIL: ${label} (${r.error.message})`);
    failed++;
    return false;
  }
  if (r.status !== 0) {
    console.error(`FAIL: ${label} (exit ${r.status})`);
    failed++;
    return false;
  }
  return true;
}

function findBash() {
  if (process.platform === 'win32') {
    for (const p of [
      'C:\\Program Files\\Git\\bin\\bash.exe',
      'C:\\Program Files\\Git\\usr\\bin\\bash.exe',
    ]) {
      if (fs.existsSync(p)) return p;
    }
  }
  const probe = spawnSync('bash', ['-c', 'echo ok'], { encoding: 'utf8' });
  if (probe.status === 0) return 'bash';
  return null;
}

// 1. Version parity: VERSION === .claude-plugin/plugin.json version
const ver = fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim();
const pj = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
if (ver && ver === pj.version) {
  console.log(`== version parity: OK (${ver})`);
} else {
  console.error(`FAIL: VERSION (${ver}) !== plugin.json (${pj.version})`);
  failed++;
}

// 2. Validate hooks/hooks.json parses and references existing files
try {
  const hj = JSON.parse(fs.readFileSync(path.join(ROOT, 'hooks', 'hooks.json'), 'utf8'));
  for (const [ev, groups] of Object.entries(hj.hooks || {})) {
    for (const g of groups) {
      for (const h of g.hooks || []) {
        if (h.command === 'node' && Array.isArray(h.args) && h.args[0]) {
          const rel = h.args[0].replace('${CLAUDE_PLUGIN_ROOT}/', '');
          if (!fs.existsSync(path.join(ROOT, rel))) {
            console.error(`FAIL: hooks.json ${ev} points to missing file: ${rel}`);
            failed++;
          }
        }
      }
    }
  }
  console.log('== hooks/hooks.json check: OK');
} catch (e) {
  console.error(`FAIL: hooks/hooks.json invalid JSON: ${e.message}`);
  failed++;
}

// 3. Syntax check all hook and script JS files
for (const dir of ['hooks', 'scripts']) {
  for (const f of fs.readdirSync(path.join(ROOT, dir)).sort()) {
    if (f.endsWith('.js')) run(`node --check ${dir}/${f}`, process.execPath, ['--check', path.join(dir, f)]);
  }
}

// 4. All Node hook self-tests
for (const f of ['shell-parse.js', 'git-guard.js', 'danger-guard.js', 'pre-tool-guard.js', 'giveup-guard.js']) {
  run(`hooks/${f} --self-test`, process.execPath, [path.join('hooks', f), '--self-test']);
}

for (const s of ['selftest-wire.js', 'selftest-project-template.js']) run(`scripts/${s}`, process.execPath, [path.join('scripts', s)]);

// 5. Dead references and footprint budget
run('skills/ui-design-logic/ui-fingerprint.js --self-test', process.execPath, [path.join('skills', 'ui-design-logic', 'ui-fingerprint.js'), '--self-test']);
run('scripts/eval-skills.js --self-test', process.execPath, [path.join('scripts', 'eval-skills.js'), '--self-test']);
run('scripts/check-links.js --self-test', process.execPath, [path.join('scripts', 'check-links.js'), '--self-test']);
run('scripts/check-links.js', process.execPath, [path.join('scripts', 'check-links.js')]);
run('scripts/measure-footprint.js --check', process.execPath, [path.join('scripts', 'measure-footprint.js'), '--check']);

// 6. Bash-based lint & self-tests (when bash is available)
const bash = findBash();
if (bash) {
  run('scripts/lint-skills.sh --self-test', bash, ['scripts/lint-skills.sh', '--self-test']);
  run('scripts/lint-skills.sh', bash, ['scripts/lint-skills.sh']);
  for (const s of [
    'skills/ba-flow-logic/ba-verify.sh',
    'skills/ui-design-logic/design-verify.sh',
    'skills/ui-design-logic/modern-web.sh',
    'skills/security-logic/security-verify.sh',
    'skills/ui-ux-triage/triage-verify.sh',
    'scripts/selftest-giveup-guard.sh',
    'scripts/selftest-weekly-report.sh',
  ]) {
    run(s, bash, s.startsWith('scripts/') ? [s] : [s, '--self-test']);
  }
} else {
  console.log('== SKIP bash checks (bash not found on PATH)');
  skipped++;
}

console.log(`\nverify-all: ${failed === 0 ? 'ALL PASS' : `${failed} FAILED`}${skipped ? ` (${skipped} skipped)` : ''}`);
process.exit(failed === 0 ? 0 : 1);
