#!/usr/bin/env node
// Self-test for project-template/: settings.json parses and holds the guardrails, scripts/check.cjs reports pass and fail.
// Usage: node scripts/selftest-project-template.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const TPL = path.join(__dirname, '..', 'project-template');
let rc = 0;
const check = (desc, ok, got) => {
  if (ok) console.log(`PASS: ${desc}`);
  else { console.log(`FAIL: ${desc}${got === undefined ? '' : ` (got ${JSON.stringify(got)})`}`); rc = 1; }
};

const perms = JSON.parse(fs.readFileSync(path.join(TPL, '.claude', 'settings.json'), 'utf8')).permissions;
check('settings deny reading .env files', perms.deny.includes('Read(.env)') && perms.deny.includes('Read(.env.*)'), perms.deny);
check('the !.env.example carve-out comes after the rule it narrows', perms.deny.indexOf('Read(!.env.example)') > perms.deny.indexOf('Read(.env.*)'), perms.deny);
check('settings ask before git push', perms.ask.includes('Bash(git push *)') && perms.ask.includes('PowerShell(git push *)'), perms.ask);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-tpl-'));
fs.mkdirSync(path.join(dir, 'scripts'));
fs.copyFileSync(path.join(TPL, 'scripts', 'check.cjs'), path.join(dir, 'scripts', 'check.cjs'));
const run = (scripts) => {
  if (scripts) fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ type: 'module', scripts }));
  const r = spawnSync(process.execPath, [path.join('scripts', 'check.cjs')], { cwd: dir, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
let r = run(null);
check('check.cjs with nothing to run fails instead of passing', r.code === 1 && /nothing to run/.test(r.out), r);
r = run({ lint: 'node -e 0', test: 'node -e 0' });
check('check.cjs passes when every script passes', r.code === 0 && /ALL PASS \(2\)/.test(r.out), r);
r = run({ lint: 'node -e process.exit(3)', test: 'node -e 0' });
check('check.cjs names the failed script and still runs the rest', r.code === 1 && /FAILED \(npm run lint\)/.test(r.out) && /== npm run test/.test(r.out), r);
fs.rmSync(dir, { recursive: true, force: true });
console.log(rc === 0 ? 'project-template self-test: ALL PASS' : 'project-template self-test: FAIL');
process.exitCode = rc;
