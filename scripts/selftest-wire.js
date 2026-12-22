#!/usr/bin/env node
// Self-test for hooks/wire.js settings/retire: works on temp files only.
// Usage: node scripts/selftest-wire.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const WIRE = path.join(ROOT, 'hooks', 'wire.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-wire-'));
let rc = 0;
let n = 0;

const cmd = (command) => ({ hooks: [{ type: 'command', command }] });
// runs wire.js <mode> on a temp settings.json; content === null means "no file"
function wire(mode, content) {
  const f = path.join(dir, `s${++n}.json`);
  if (content !== null) fs.writeFileSync(f, typeof content === 'string' ? content : JSON.stringify(content));
  const r = spawnSync(process.execPath, [WIRE, mode, f], { encoding: 'utf8' });
  const text = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* left null */ }
  return { code: r.status, out: r.stdout, text, json, backups: fs.readdirSync(dir).filter(x => x.startsWith(`s${n}.json.atelier-bak-`)).length };
}
function check(desc, ok, got) {
  if (ok) console.log(`PASS: ${desc}`);
  else { console.log(`FAIL: ${desc}${got === undefined ? '' : ` (got ${JSON.stringify(got)})`}`); rc = 1; }
}
const commands = (s) => Object.values((s && s.hooks) || {}).flat().flatMap(g => g.hooks || []).map(h => h.command);

const RETIRED = [
  ['PostToolUse', 'node ~/.claude/hooks/foreman-nudge.js'],
  ['PostToolUse', 'sh ~/.claude/hooks/foreman-nudge.sh'],
  ['UserPromptSubmit', 'node ~/.claude/hooks/skill-router.js'],
  ['UserPromptSubmit', 'sh ~/.claude/hooks/skill-router.sh'],
  ['SessionStart', 'node ~/.claude/hooks/skill-gap.js'],
  ['SessionStart', 'sh ~/.claude/hooks/skill-gap.sh'],
  ['PostToolUse', 'node "C:\\Users\\me\\.claude\\hooks\\foreman-nudge.js"'],
];
for (const [ev, c] of RETIRED) {
  const r = wire('retire', { hooks: { [ev]: [cmd(c)] } });
  check(`retire removes: ${c}`, r.code === 0 && commands(r.json).length === 0 && !(ev in r.json.hooks) && r.backups === 1, r);
}

const mine = { model: 'opus', hooks: { PostToolUse: [{ matcher: 'Edit', hooks: [{ type: 'command', command: 'node ~/.claude/hooks/foreman-nudge.js' }, { type: 'command', command: 'npx prettier --write' }] }, cmd('node ~/work/foreman-nudge.js')], Stop: [cmd('node ~/.claude/hooks/giveup-guard.js')] } };
let r = wire('retire', mine);
check('retire keeps your own hooks, matcher and settings', r.json.model === 'opus' && r.json.hooks.PostToolUse[0].matcher === 'Edit'
  && JSON.stringify(commands(r.json)) === JSON.stringify(['npx prettier --write', 'node ~/work/foreman-nudge.js', 'node ~/.claude/hooks/giveup-guard.js']), commands(r.json));

const others = ['node ~/other-tool/hooks/skill-router.js', 'sh ~/.claude/hooks/pretooluse-git-guard.sh', 'node ~/.claude/hooks/my-danger-guard.js'];
r = wire('settings', { hooks: { PreToolUse: [cmd(others[1]), cmd(others[2])], UserPromptSubmit: [cmd(others[0])] } });
check('hooks of other tools with a similar name are kept', others.every(c => commands(r.json).includes(c)), commands(r.json));
r = wire('retire', '\uFEFF' + JSON.stringify({ hooks: { SessionStart: [cmd(RETIRED[4][1])] } }));
check('a settings file with a BOM is read', r.code === 0 && r.json && commands(r.json).length === 0, r);
fs.mkdirSync(path.join(dir, 'hooks'));
fs.writeFileSync(path.join(dir, 'hooks', 'skill-router.js'), '// edited, so the installer kept it');
r = wire('retire', { hooks: { UserPromptSubmit: [cmd(RETIRED[2][1])] } });
check('the entry of a kept (edited) hook file stays', commands(r.json).length === 1 && r.backups === 0, r);
fs.rmSync(path.join(dir, 'hooks'), { recursive: true });

const clean = '{"hooks":{"Stop":[]},  "x":1}';
r = wire('retire', clean);
check('retire leaves a file with nothing to remove byte-identical, no backup', r.code === 0 && r.text === clean && r.backups === 0, r);
r = wire('retire', '{ // comment\n}');
check('retire leaves unreadable JSON alone and warns', r.code === 0 && r.text === '{ // comment\n}' && /WARN/.test(r.out), r);
r = wire('retire', null);
check('retire does not create a missing file', r.code === 0 && r.text === null, r);

r = wire('settings', { hooks: { PostToolUse: [cmd(RETIRED[1][1])], PreToolUse: [cmd('sh ~/.claude/hooks/git-guard.sh')] } });
const once = commands(r.json);
check('settings drops retired entries and registers the current hooks', !once.some(c => /foreman-nudge|skill-router|skill-gap/.test(c)) && once.some(c => /pre-tool-guard\.js/.test(c)) && once.some(c => /giveup-guard\.js/.test(c)), once);
r = wire('settings', r.json);
check('settings is idempotent', JSON.stringify(commands(r.json)) === JSON.stringify(once), commands(r.json));
const missing = once.map(c => path.basename(c)).filter(f => !fs.existsSync(path.join(ROOT, 'hooks', f)));
check('every registered hook file exists in hooks/', missing.length === 0, missing);

fs.rmSync(dir, { recursive: true, force: true });
console.log(rc === 0 ? 'wire self-test: ALL PASS' : 'wire self-test: FAIL');
process.exitCode = rc;
