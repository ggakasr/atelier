#!/usr/bin/env node
// atelier: OPT-IN PreToolUse hook. Started as a node port of ai-simple templates/pretooluse-git-guard.sh (MIT, v1.11.0);
// the rules below are atelier's own since the 2026-12-22 rewrite. See hooks/README.md.
//
// Label: ENFORCED, narrow scope. It matches command strings, so it stops ACCIDENTS, not deliberate workarounds
// (shell variables, aliases, helper scripts). It denies the git commands that throw away the user's uncommitted work
// or someone else's commits, and lets their harmless forms through:
//
//   denied                                                        allowed
//   reset (any mode, a commit, or no path)                        reset HEAD <path>, reset -- <path>  (only unstages)
//   stash, stash push/save/pop/apply/drop/clear/branch            stash list, show, create
//   restore <path>, restore --staged --worktree                   restore --staged <path>             (only unstages)
//   checkout -- <path>, ., -f, -p, <commit> <path>, <file or dir> checkout <branch>, -b <branch> [start]
//   switch -f / --discard-changes                                 switch <branch>, -c <branch>
//   clean                                                         clean -n / --dry-run
//   worktree remove --force                                       worktree add, list, prune, remove
//   push --force, -f, --mirror, +<ref>                            push, push --force-with-lease
//   recursive delete of a .git folder                             deleting anything else
//
// Quoted text is DATA (`git commit -m "git reset"` is fine), but the string given to `bash -c`, `cmd /c`,
// `powershell -Command` or `eval` is scanned. Comments and
// heredoc text are skipped. The parser is shell-parse.js, next to this file.
//
// Contract: PreToolUse JSON on stdin, reads tool_input.command (and cwd, to tell a path from a branch in
// `git checkout <name>`). Exit 2 = DENY (stderr is shown to the agent), exit 0 = allow. Stdin that cannot be parsed =
// allow (fail-open: an accidental guard must not lock the tools).
// Wiring: {"hooks":{"PreToolUse":[{"matcher":"Bash|PowerShell","hooks":[{"type":"command","command":"node ~/.claude/hooks/git-guard.js"}]}]}}
// Test:   node hooks/git-guard.js --self-test
'use strict';
const fs = require('fs');
const path = require('path');
const { tokenize, cmdName, commandIndex, innerCommand, extract, recursive, targets, DELETERS } = require('./shell-parse.js');

const GLOBAL_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--super-prefix', '--config-env', '--exec-path']);
// commands whose arguments are only text or names, so a later `git` word is not a command
const DATA_COMMANDS = new Set(['echo', 'printf', 'write-output', 'write-host', 'grep', 'rg', 'findstr', 'select-string', 'man', 'which', 'where', 'type', 'cat', 'ls', 'cd']);

const long = (args, name) => args.some((a) => a === name || a.startsWith(`${name}=`));
const short = (args, letter) => args.some((a) => /^-[A-Za-z]+$/.test(a) && a.includes(letter));
const force = (args) => long(args, '--force') || short(args, 'f');

// drops redirections, which are not arguments
function plainArgs(words) {
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const { t, q } = words[i];
    if (!q && /^\d*(?:>>?|<)$/.test(t)) { i++; continue; }
    if (!q && /^\d*[<>]/.test(t)) continue;
    out.push(t);
  }
  return out;
}

// a name that exists in the work tree is a path; a branch with the same name makes git refuse as ambiguous anyway
const isPath = (cwd, p) => /[\\/]$/.test(p) || p !== '-' && fs.existsSync(path.resolve(cwd || '.', p));

function checkoutHurts(args, cwd) {
  if (args.includes('--') || force(args) || long(args, '--patch') || short(args, 'p') || args.some((a) => /^--pathspec-from-file/.test(a))) return true;
  const names = [];
  let creates = false;
  for (let i = 0; i < args.length; i++) {
    if (/^-[A-Za-z]*[bB]$/.test(args[i]) || args[i] === '--orphan') { creates = true; i++; continue; } // takes the new branch name
    if (args[i] === '-' || args[i][0] !== '-') names.push(args[i]);
  }
  if (names.some((a) => /^\.{1,2}(?:[\\/]|$)|^:[/(!^]|\*/.test(a))) return true; // ., ./x, ../x, :/x, globs: only a path looks like that
  if (creates) return false;
  return names.length > 1 || names.length === 1 && isPath(cwd, names[0]); // <commit> <path>, or a file or folder
}

// words after `git` -> name of the denied rule, or ''
function checkGit(words, cwd, depth) {
  const all = plainArgs(words);
  let i = 0;
  let dir = cwd;
  while (i < all.length && all[i][0] === '-') {
    if (all[i] === '-C' && all[i + 1] !== undefined) dir = path.resolve(dir || '.', all[i + 1]);
    i += GLOBAL_WITH_VALUE.has(all[i]) ? 2 : 1;
  }
  const args = all.slice(i + 1);
  switch (all[i]) {
    case 'reset': {
      const rest = args.filter((a) => a !== '-q' && a !== '--quiet');
      const onlyUnstages = (rest[0] === '--' && rest.length > 1)
        || (/^(?:HEAD|@)$/.test(rest[0] || '') && rest.slice(1).filter((a) => a !== '--').length > 0 && !rest.slice(1).some((a) => a !== '--' && a[0] === '-'));
      return onlyUnstages ? '' : 'reset';
    }
    case 'stash': return /^(?:list|show|create)$/.test(args[0] || '') ? '' : 'stash';
    case 'restore': {
      const flag = (letter) => args.some((a) => /^-[SWqp]+$/.test(a) && a.includes(letter)); // not -s<commit>
      const staged = args.includes('--staged') || flag('S');
      const worktree = args.some((a) => /^--w/.test(a)) || flag('W');
      return staged && !worktree ? '' : 'restore';
    }
    case 'checkout': return checkoutHurts(args, dir) ? (args.includes('--') ? 'checkout--' : 'checkout') : '';
    case 'switch': return force(args) || args.some((a) => /^--di/.test(a)) ? 'switch' : '';
    case 'clean': return long(args, '--dry-run') || short(args, 'n') ? '' : 'clean';
    case 'worktree': return args[0] === 'remove' && force(args) ? 'worktree-remove' : '';
    case 'push': return force(args) || args.includes('--mirror') || args.some((a) => /^\+./.test(a)) ? 'push-force' : '';
    case 'submodule': case 'bisect': case 'rebase': { // foreach / run / --exec take another command
      const k = args.findIndex((a) => /(?:^|[\s;&|=])git\s*(?:\s|$)/.test(a));
      return k !== -1 && depth < 3 ? scan(args.slice(k).join(' ').replace(/^--exec=/, ''), dir, depth + 1) : '';
    }
    default: return '';
  }
}

// command string -> name of the denied rule, or '' when it is fine
function scan(text, cwd, depth) {
  for (const words of tokenize(text)) {
    const i = commandIndex(words);
    if (i >= words.length) continue;
    const cmd = cmdName(words[i].t);
    const rest = words.slice(i + 1);
    const args = rest.map((w) => w.t);
    let hit = '';
    if (cmd === 'git') hit = checkGit(rest, cwd, depth);
    else if (DELETERS.has(cmd)) {
      if (recursive(args, cmd) && targets(args, cmd).some((a) => /(?:^|[\\/])\.git(?:[\\/]\*?)?$/i.test(a))) hit = 'delete-.git';
    } else if (!DATA_COMMANDS.has(cmd)) { // `find -exec git ...`, `$x = git ...`: a later bare git word is a command too
      const k = rest.findIndex((w) => !w.q && cmdName(w.t) === 'git');
      if (k !== -1) hit = checkGit(rest.slice(k + 1), cwd, depth);
    }
    if (!hit && depth < 3) {
      const inner = innerCommand(cmd, args, rest);
      if (inner) hit = scan(inner, cwd, depth + 1);
    }
    if (hit) return hit;
  }
  return '';
}

const PATCH = 'revert chỉ qua patch-file của chính loop (git apply -R), xem skills/ui-ux-triage/references/02-team.md §4.4.';
const ASK = 'nói rõ cho user bạn định làm gì và để user tự chạy.';
const ADVICE = {
  reset: `${PATCH} Chỉ muốn unstage: git reset HEAD <file>.`,
  restore: `${PATCH} Chỉ muốn unstage: git restore --staged <file>.`,
  clean: `lệnh xoá file chưa track, git không khôi phục được. Xem trước bằng git clean -n; ${ASK}`,
  'worktree-remove': `worktree còn thay đổi chưa commit. Bỏ --force; nếu vẫn cần, ${ASK}`,
  'push-force': 'lệnh có thể đè commit của người khác. Hỏi user trước; user đồng ý thì dùng git push --force-with-lease.',
  'delete-.git': `mất toàn bộ lịch sử và thay đổi chưa push. ${ASK}`,
};
const MSG = (v) => `atelier git-guard DENY (deny:${v}): lệnh phá dirty user bị chặn — ${ADVICE[v] || PATCH}\n`;

// returns { code, err } for a stdin text
function decide(input) {
  let cwd;
  try { const c = JSON.parse(input).cwd; if (typeof c === 'string') cwd = c; } catch (e) { /* extract() copes with damaged JSON */ }
  const v = scan(extract(input), cwd, 0);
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
  runCase('git reset HEAD~1', 'git reset HEAD~1', 'deny');
  runCase('git reset --soft HEAD~1', 'git reset --soft HEAD~1', 'deny');
  runCase('git reset HEAD (no path)', 'git reset HEAD', 'deny');
  runCase('git reset --hard HEAD x', 'git reset --hard HEAD x', 'deny');
  runCase('git reset HEAD --hard', 'git reset HEAD --hard', 'deny');
  // harmless forms that used to be blocked
  runCase('git stash list', 'git stash list', 'allow');
  runCase('git stash show -p stash@{0}', 'git stash show -p stash@{0}', 'allow');
  runCase('git restore --staged file', 'git restore --staged src/a.js', 'allow');
  runCase('git restore -S .', 'git restore -S .', 'allow');
  runCase('git reset HEAD file', 'git reset HEAD src/a.js', 'allow');
  runCase('git reset -q -- file', 'git reset -q -- src/a.js', 'allow');
  runCase('git clean -nd', 'git clean -nd', 'allow');
  runCase('commit message that names git reset', 'git commit -m "undo the git reset --hard; git stash"', 'allow');
  runCase('echo "git reset --hard"', 'echo "git reset --hard"', 'allow');
  runCase('grep for git stash', 'grep -rn git stash docs/', 'allow');
  // destructive forms that used to pass
  runCase('git stash pop', 'git stash pop', 'deny');
  runCase('git stash drop after list', 'git stash list && git stash drop', 'deny');
  runCase('git restore --staged --worktree file', 'git restore --staged --worktree a.js', 'deny');
  runCase('git restore -SW file', 'git restore -SW a.js', 'deny');
  runCase('git checkout .', 'git checkout .', 'deny');
  runCase('git checkout ./src', 'git checkout ./src', 'deny');
  runCase('git checkout -f', 'git checkout -f', 'deny');
  runCase('git checkout --force main', 'git checkout --force main', 'deny');
  runCase('git checkout HEAD src/a.js', 'git checkout HEAD src/a.js', 'deny');
  runCase('git checkout <existing file>', `git -C "${__dirname}" checkout ${require('path').basename(__filename)}`, 'deny');
  runCase('git switch --discard-changes main', 'git switch --discard-changes main', 'deny');
  runCase('git switch -f main', 'git switch -f main', 'deny');
  runCase('git clean -fdx', 'git clean -fdx', 'deny');
  runCase('git clean -d --force', 'git clean -d --force', 'deny');
  runCase('git worktree remove --force', 'git worktree remove --force ../wt', 'deny');
  runCase('git worktree remove ../wt -f', 'git worktree remove ../wt -f', 'deny');
  runCase('rm -rf .git', 'rm -rf .git', 'deny');
  runCase('rm -rf ./repo/.git/', 'rm -rf ./repo/.git/', 'deny');
  runCase('Remove-Item -Recurse -Force .git', 'Remove-Item -Recurse -Force .\\.git', 'deny', 'PowerShell');
  runCase('git push --force', 'git push --force', 'deny');
  runCase('git push -uf origin x', 'git push -uf origin x', 'deny');
  runCase('git push origin +main', 'git push origin +main', 'deny');
  runCase('bash -c "git reset --hard"', 'bash -c "git reset --hard"', 'deny');
  runCase('sudo -u me git clean -fd', 'sudo -u me git clean -fd', 'deny');
  runCase('git checkout <existing folder>', `git -C "${path.dirname(__dirname)}" checkout hooks`, 'deny');
  runCase('git checkout src/ (trailing slash)', 'git checkout src/', 'deny');
  runCase('after a comment with an apostrophe', "# don't keep local edits\ngit reset --hard origin/main", 'deny');
  runCase('after a trailing comment', "cd src/ # that's it\ngit stash", 'deny');
  runCase('after a heredoc with an apostrophe', "cat <<'EOF' > n.md\ndon't panic\nEOF\ngit reset --hard", 'deny');
  runCase('words in a comment', '# avoid git stash here\nnpm test', 'allow');
  runCase('words in a heredoc', "cat <<'EOF' > n.md\ngit stash is not allowed\nEOF", 'allow');
  runCase('commit message in a heredoc', 'git commit -m "$(cat <<\'EOF\'\nfix: don\\\'t run git reset --hard\nEOF\n)"', 'allow');
  runCase('find -exec git checkout --', 'find . -name "*.js" -exec git checkout -- {} \\;', 'deny');
  runCase('$(git stash)', 'X=$(git stash)', 'deny');
  runCase('git submodule foreach git reset --hard', 'git submodule foreach git reset --hard', 'deny');
  runCase("git submodule foreach 'git clean -fdx'", "git submodule foreach 'git clean -fdx'", 'deny');
  runCase('git submodule foreach git status', 'git submodule foreach git status', 'allow');
  runCase('timeout 10 git stash', 'timeout 10 git stash', 'deny');
  runCase('/usr/bin/git reset --hard', '/usr/bin/git reset --hard', 'deny');
  // everyday commands stay open
  runCase('git checkout -b x origin/main', 'git checkout -b x origin/main', 'allow');
  runCase('git checkout main with redirect and comment', 'git checkout main > /dev/null 2>&1 # back to main', 'allow');
  runCase('git checkout - ', 'git checkout -', 'allow');
  runCase('git checkout -t origin/x', 'git checkout -t origin/x', 'allow');
  runCase('git checkout release/1.2', 'git checkout release/1.2', 'allow');
  runCase('git switch -c x', 'git switch -c x', 'allow');
  runCase('git worktree add / remove / prune', 'git worktree add ../wt -b x && git worktree remove ../wt && git worktree prune', 'allow');
  runCase('git push -u origin x', 'git push -u origin x', 'allow');
  runCase('git push --force-with-lease', 'git push --force-with-lease origin x', 'allow');
  runCase('git push --follow-tags', 'git push --follow-tags', 'allow');
  runCase('rm -rf .github and .gitignore', 'rm -rf .github .gitignore', 'allow');
  runCase('rm -f .git/index.lock', 'rm -f .git/index.lock', 'allow');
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
