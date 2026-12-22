#!/usr/bin/env node
// atelier: PreToolUse dispatcher (Bash|PowerShell). Runs git-guard and danger-guard
// inside a single Node process to cut per-command spawn latency roughly in half on Windows.
// Returns exit code 2 on the first deny. Fails open, but not silently: if a guard crashes, the other one still runs and
// exit code 1 shows you the error without blocking the command.
// Test: node hooks/pre-tool-guard.js --self-test
'use strict';
const gitGuard = require('./git-guard.js');
const dangerGuard = require('./danger-guard.js');

function decide(input) {
  return runGuards([['git-guard', gitGuard], ['danger-guard', dangerGuard]], input);
}

function runGuards(guards, input) {
  let broken = '';
  for (const [name, guard] of guards) {
    try {
      const r = guard.decide(input);
      if (r && r.code === 2) return r;
    } catch (e) { broken += `atelier ${name} is NOT working (${e.message}). Re-run the atelier installer.\n`; }
  }
  return { code: broken ? 1 : 0, err: broken };
}

function selfTest() {
  let rc = 0;
  const check = (desc, payload, expectCode, expectSub) => {
    const res = decide(typeof payload === 'string' ? payload : JSON.stringify(payload));
    const okCode = res.code === expectCode;
    const okSub = !expectSub || (res.err || '').includes(expectSub);
    if (okCode && okSub) console.log(`PASS: ${expectCode === 2 ? 'deny ' : 'allow'} - ${desc}`);
    else { console.log(`FAIL: ${desc} (code=${res.code}, err=${res.err})`); rc = 1; }
  };
  check('git-guard deny via dispatcher', { tool_name: 'Bash', tool_input: { command: 'git reset --hard' } }, 2, 'git-guard');
  check('git-guard PowerShell deny via dispatcher', { tool_name: 'PowerShell', tool_input: { command: 'git stash' } }, 2, 'git-guard');
  check('danger-guard deny via dispatcher', { tool_name: 'Bash', tool_input: { command: 'rm -rf /' } }, 2, 'danger-guard');
  check('danger-guard PowerShell deny via dispatcher', { tool_name: 'PowerShell', tool_input: { command: 'Remove-Item -Recurse -Force C:\\' } }, 2, 'danger-guard');
  check('safe command allowed', { tool_name: 'Bash', tool_input: { command: 'git status && npm test' } }, 0);
  check('rm -rf node_modules allowed', { tool_name: 'Bash', tool_input: { command: 'rm -rf node_modules' } }, 0);
  check('garbage stdin fails open', 'not json {{{', 0);
  const crash = [['git-guard', { decide: () => { throw new Error('boom'); } }], ['danger-guard', dangerGuard]];
  const one = runGuards(crash, JSON.stringify({ tool_input: { command: 'ls' } }));
  const two = runGuards(crash, JSON.stringify({ tool_input: { command: 'rm -rf /' } }));
  if (one.code === 1 && /git-guard is NOT working/.test(one.err) && two.code === 2) console.log('PASS: a crashed guard is reported, the other one still blocks');
  else { console.log(`FAIL: crashed guard (${JSON.stringify([one, two])})`); rc = 1; }
  console.log(rc === 0 ? 'pre-tool-guard self-test: ALL PASS' : 'pre-tool-guard self-test: FAIL');
  process.exitCode = rc;
}

module.exports = { decide };

if (require.main === module) {
  if (process.argv[2] === '--self-test') selfTest();
  else {
    let input = '';
    try { input = require('fs').readFileSync(0, 'utf8'); } catch (e) { /* fail-open */ }
    const d = decide(input);
    if (d.err) process.stderr.write(d.err);
    process.exitCode = d.code;
  }
}
