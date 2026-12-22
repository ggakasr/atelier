#!/usr/bin/env node
// One command that runs every check of this project: node scripts/check.cjs
// By default it runs the package.json scripts named in WANTED that exist. For another stack, list the commands in COMMANDS.
// It runs them all, even after a failure, and exits 1 if any failed or if there was nothing to run.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const WANTED = ['typecheck', 'lint', 'test', 'build'];
const COMMANDS = [
  // 'pytest -q',
  // 'ruff check .',
];

function packageScripts() {
  const file = path.join(ROOT, 'package.json');
  if (!fs.existsSync(file)) return [];
  const scripts = JSON.parse(fs.readFileSync(file, 'utf8')).scripts || {};
  const has = (f) => fs.existsSync(path.join(ROOT, f));
  const pm = has('pnpm-lock.yaml') ? 'pnpm' : has('yarn.lock') ? 'yarn' : has('bun.lockb') || has('bun.lock') ? 'bun' : 'npm';
  return WANTED.filter((name) => scripts[name] && !/no test specified/.test(scripts[name])).map((name) => `${pm} run ${name}`);
}

const commands = COMMANDS.length ? COMMANDS : packageScripts();
if (!commands.length) {
  console.error('check: nothing to run. Add typecheck/lint/test/build scripts to package.json, or list commands in scripts/check.cjs.');
  process.exit(1);
}
const failed = [];
for (const command of commands) {
  console.log(`\n== ${command}`);
  const r = spawnSync(command, { cwd: ROOT, stdio: 'inherit', shell: true, env: Object.assign({ CI: '1' }, process.env) });
  if (r.status !== 0) failed.push(command);
}
console.log(failed.length ? `\ncheck: FAILED (${failed.join(', ')})` : `\ncheck: ALL PASS (${commands.length})`);
process.exit(failed.length ? 1 : 0);
