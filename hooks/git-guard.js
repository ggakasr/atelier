#!/usr/bin/env node
// atelier: OPT-IN PreToolUse hook, node port of ai-simple templates/pretooluse-git-guard.sh (MIT, v1.11.0). See hooks/README.md.
// Same rules and messages as the old POSIX version; node starts much faster than sh+awk+sed on Windows Git Bash.
//
// Label: ENFORCED, narrow scope. It matches command strings, so it stops ACCIDENTS, not deliberate workarounds
// (shell variables, `command git`, aliases, helper scripts). It blocks commands that destroy the user's dirty
// work: git reset / git stash / git restore in SUBCOMMAND position, and git checkout -- <path>.
// `git checkout -b`, `git log --grep reset`, `git commit -m "reset ..."` are valid and NOT blocked
// (the false-positive fixtures in --self-test are mandatory).
//
// Contract: PreToolUse JSON on stdin, reads tool_input.command. Exit 2 = DENY (stderr is shown to the agent),
// exit 0 = allow. Stdin that cannot be parsed = allow (fail-open: an accidental guard must not lock the tools).
// Wiring: {"hooks":{"PreToolUse":[{"matcher":"Bash|PowerShell","hooks":[{"type":"command","command":"node ~/.claude/hooks/git-guard.js"}]}]}}
// Test:   node hooks/git-guard.js --self-test
'use strict';

// Returns "reset" | "stash" | "restore" | "checkout--" for a violating command string, or '' when it is fine.
function scan(cmd) {
  const t = String(cmd).split(/\s+/); // any whitespace, newlines included (a git call on a later line is still scanned)
  const n = t.length;
  for (let i = 0; i < n; i++) {
    const w = t[i].replace(/^[(;]+|[);]+$/g, '');
    if (w !== 'git') continue;
    let j = i + 1;
    while (j < n) {
      if (t[j] === '-C' || t[j] === '-c') { j += 2; continue; }
      if (/^--(git-dir|work-tree|namespace)=/.test(t[j]) || t[j] === '--no-pager' || t[j] === '-P') { j++; continue; }
      break;
    }
    const sc = (t[j] || '').replace(/[);]+$/, ''); // "git reset;" and "(git stash)" count too
    if (sc === 'reset' || sc === 'stash' || sc === 'restore') return sc;
    if (sc === 'checkout') for (let k = j + 1; k < n; k++) if (t[k] === '--') return 'checkout--';
  }
  return '';
}

// stdin text -> command string ('' when none). JSON first; for malformed JSON fall back to the old regex
// extraction so a guard-relevant command in damaged input is still seen (never loosens the old behaviour).
function extract(input) {
  try {
    const j = JSON.parse(input);
    const c = j && j.tool_input && j.tool_input.command;
    return typeof c === 'string' ? c : '';
  } catch (e) { /* fall through */ }
  const m = String(input).replace(/\n/g, ' ').match(/.*"command"\s*:\s*"((?:\\.|[^"\\])*)"/);
  return m ? m[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\') : '';
}

const MSG = (v) => `atelier git-guard DENY (deny:${v}): lệnh phá dirty user bị chặn — revert chỉ qua patch-file của chính loop (git apply -R), xem skills/ui-ux-triage/SKILL.md §4.4 (NT13/ADR-001).\n`;

// returns { code, err } for a stdin text
function decide(input) {
  const v = scan(extract(input));
  return v ? { code: 2, err: MSG(v) } : { code: 0, err: '' };
}

function selfTest() {
  const { spawnSync } = require('child_process');
  let rc = 0;
  const run = (stdin) => spawnSync(process.execPath, [__filename], { input: stdin, encoding: 'utf8' });
  const payload = (cmd, tool) => JSON.stringify({ tool_name: tool || 'Bash', tool_input: { command: cmd } });
  const runCase = (desc, cmd, expect, tool) => {
    const r = run(payload(cmd, tool));
    if (expect === 'deny') {
      if (r.status === 2 && /atelier git-guard DENY/.test(r.stderr)) console.log(`PASS: deny  - ${desc}`);
      else { console.log(`FAIL: '${desc}' must DENY (exit=${r.status})`); rc = 1; }
    } else if (r.status === 0) console.log(`PASS: allow - ${desc}`);
    else { console.log(`FAIL: '${desc}' wrongly DENIED (exit=${r.status})`); rc = 1; }
  };
  // ported from the sh self-test, same cases
  runCase('git reset --hard', 'git reset --hard', 'deny');
  runCase('git -C . reset --hard (near-miss global-opt)', 'git -C . reset --hard', 'deny');
  runCase('git checkout -- . (overwrites dirty)', 'git checkout -- .', 'deny');
  runCase('git stash', 'git stash', 'deny');
  runCase('git restore x', 'git restore x', 'deny');
  runCase('PowerShell git reset --hard', 'git reset --hard', 'deny', 'PowerShell');
  runCase('git status', 'git status', 'allow');
  runCase('git checkout -b lot/x (own-branch discipline NEEDS this)', 'git checkout -b lot/x', 'allow');
  runCase('git log --grep reset (forbidden word as DATA)', 'git log --grep reset', 'allow');
  runCase('git commit -m "reset counters" (forbidden word in a message)', 'git commit -m "reset counters"', 'allow');
  runCase('non-git command', 'npm test', 'allow');
  const g = run('khong phai json');
  if (g.status === 0) console.log('PASS: allow - unparsable stdin (fail-open, tools not locked)');
  else { console.log('FAIL: garbage stdin was denied'); rc = 1; }
  // new cases (node port): not weaker, they only add coverage
  runCase('git --no-pager stash', 'git --no-pager stash', 'deny');
  runCase('git -c core.x=y restore .', 'git -c core.x=y restore .', 'deny');
  runCase('git checkout main -- file', 'git checkout main -- file', 'deny');
  runCase('(git reset --hard) in a subshell', '(git reset --hard)', 'deny');
  runCase('git reset; trailing semicolon', 'git reset; echo done', 'deny');
  runCase('git status && git stash (second git call)', 'git status && git stash', 'deny');
  runCase('git call on a later line', 'echo hi\ngit reset --hard', 'deny');
  runCase('git checkout main (no --)', 'git checkout main', 'allow');
  const mal = run('{"tool_name":"Bash","tool_input":{"command":"git reset --hard"'); // truncated JSON, command still extractable
  if (mal.status === 2) console.log('PASS: deny  - malformed JSON with an extractable git reset'); else { console.log('FAIL: malformed JSON with git reset must DENY'); rc = 1; }
  const empty = run('');
  if (empty.status === 0) console.log('PASS: allow - empty stdin'); else { console.log('FAIL: empty stdin denied'); rc = 1; }
  const nocmd = run('{"tool_name":"Read","tool_input":{"file_path":"x"}}');
  if (nocmd.status === 0) console.log('PASS: allow - payload without tool_input.command'); else { console.log('FAIL: payload without command denied'); rc = 1; }
  console.log(rc === 0 ? 'git-guard self-test: ALL PASS' : 'git-guard self-test: FAIL');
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
