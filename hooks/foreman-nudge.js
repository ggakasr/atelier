#!/usr/bin/env node
// atelier: OPT-IN PostToolUse hook (node port of the old foreman-nudge.sh; node starts much faster than sh+sed on Windows).
// Counts the MAIN session's own tool calls; after N in a row with no subagent (Agent) call it adds a "[foreman]"
// reminder to the model's context, so the main session goes back to managing instead of doing the work.
// Calls made inside subagents carry an agent_id and are ignored.
// Hints only: never blocks, always exit 0, fail-open. N defaults to 6 (env ATELIER_FOREMAN_N).
// Test: node hooks/foreman-nudge.js --self-test
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const N = parseInt(process.env.ATELIER_FOREMAN_N || '6', 10) > 0 ? parseInt(process.env.ATELIER_FOREMAN_N || '6', 10) : 6;
const IGNORED = /^(TodoWrite|ToolSearch|Skill|ReadNotifications|SendMessage|mcp__ccd_turn__.*|mcp__ccd_session__.*)$/;

function counterDir() {
  const d = process.env.TMPDIR;
  return d && fs.existsSync(d) ? d : os.tmpdir();
}

// stdin text -> output line ('' = print nothing); never throws
function handle(input) {
  try {
    if (!input || !input.trim()) return '';
    const j = JSON.parse(input);
    if (!j || typeof j !== 'object') return '';
    if (typeof j.agent_id === 'string' && j.agent_id) return ''; // subagent call
    const sid = String(j.session_id || '').replace(/[^A-Za-z0-9_-]/g, '');
    const tool = typeof j.tool_name === 'string' ? j.tool_name : '';
    if (!sid || !tool) return '';
    const f = path.join(counterDir(), `atelier-foreman-${sid}`);
    if (tool === 'Agent' || tool === 'Task') { fs.writeFileSync(f, '0\n'); return ''; }
    if (IGNORED.test(tool)) return '';
    let c = 0;
    try { c = parseInt(fs.readFileSync(f, 'utf8'), 10) || 0; } catch (e) { /* no counter yet */ }
    c += 1;
    fs.writeFileSync(f, `${c}\n`);
    if (c % N === 0) {
      return JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: `[foreman] You have made ${c} tool calls in the main session without delegating. Small tasks are fine to do directly, but past ~5 calls the work is no longer small: if the next chunk is wide reading, long output, parallel or a review, hand it to a subagent, relay only its short report, and say in one line that you are delegating.` } });
    }
  } catch (e) { /* fail-open */ }
  return '';
}

function selfTest() {
  const { spawnSync } = require('child_process');
  let rc = 0;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-fn-'));
  const run = (stdin, n) => {
    const env = Object.assign({}, process.env, { TMPDIR: dir });
    if (n === undefined) delete env.ATELIER_FOREMAN_N; else env.ATELIER_FOREMAN_N = String(n);
    return spawnSync(process.execPath, [__filename], { input: stdin, encoding: 'utf8', env });
  };
  const payload = (sid, tool, extra) => JSON.stringify(Object.assign({ session_id: sid, tool_name: tool }, extra || {}));
  const call = (tool, extra, n) => run(payload('s1', tool, extra), n === undefined ? 3 : n).stdout;
  const check = (desc, out, expect) => {
    const got = out.includes('[foreman]') ? 'nudge' : 'quiet';
    if (got === expect) console.log(`PASS: ${expect} - ${desc}`);
    else { console.log(`FAIL: ${desc} (expected ${expect}, got ${got})`); rc = 1; }
  };
  // ported from the sh self-test, same cases and same order
  check('call 1', call('Bash'), 'quiet');
  check('call 2', call('Read'), 'quiet');
  check('call 3 reaches N', call('Bash'), 'nudge');
  check('subagent calls ignored', call('Bash', { agent_id: 'a1' }) + call('Bash', { agent_id: 'a1' }) + call('Bash', { agent_id: 'a1' }), 'quiet');
  check('Agent call resets', call('Agent'), 'quiet');
  check('after reset call 1', call('Bash'), 'quiet');
  check('TodoWrite not counted', call('TodoWrite') + call('TodoWrite') + call('TodoWrite'), 'quiet');
  let def = '';
  for (let i = 0; i < 5; i++) def += run(payload('s2', 'Bash')).stdout;
  check('default N: 5 calls quiet', def, 'quiet');
  check('default N: 6th call nudges', run(payload('s2', 'Bash')).stdout, 'nudge');
  const g = run('not json');
  if (g.status === 0) console.log('PASS: garbage stdin allowed'); else { console.log('FAIL: garbage stdin'); rc = 1; }
  // new cases (node port): not weaker, they only add coverage
  const e = run('');
  if (e.status === 0 && !e.stdout) console.log('PASS: empty stdin allowed, quiet'); else { console.log('FAIL: empty stdin'); rc = 1; }
  check('mcp__ccd_turn__ and Skill not counted', call('mcp__ccd_turn__x') + call('Skill') + call('ToolSearch'), 'quiet');
  check('missing session_id is quiet', run(JSON.stringify({ tool_name: 'Bash' }), 1).stdout, 'quiet');
  const out = run(payload('s3', 'Bash'), 1).stdout;
  let okJson = false;
  try { const o = JSON.parse(out); okJson = o.hookSpecificOutput.hookEventName === 'PostToolUse' && /^\[foreman\] You have made 1 tool calls/.test(o.hookSpecificOutput.additionalContext); } catch (x) { /* stays false */ }
  if (okJson) console.log('PASS: nudge output is valid hook JSON'); else { console.log(`FAIL: nudge output not valid hook JSON: ${out}`); rc = 1; }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(rc === 0 ? 'foreman-nudge self-test: ALL PASS' : 'foreman-nudge self-test: FAIL');
  process.exitCode = rc;
}

if (process.argv[2] === '--self-test') selfTest();
else {
  let input = '';
  try { input = fs.readFileSync(0, 'utf8'); } catch (e) { /* fail-open */ }
  const out = handle(input);
  if (out) process.stdout.write(out + '\n');
}
