#!/usr/bin/env node
// atelier: OPT-IN PreToolUse hook (security tightening). Same shape as git-guard.js. See hooks/README.md.
//
// Label: ENFORCED, narrow scope. It stops ACCIDENTS that wipe a drive, a home folder or the system, not deliberate
// workarounds (shell variables, aliases, helper scripts, `xargs` fed from a pipe, -EncodedCommand). It denies only:
//   - recursive delete (rm -r/-rf/-fr, Remove-Item -Recurse, rd/rmdir /s, del /s) whose TARGET is a drive root, `/`,
//     a home directory (~, $HOME, %USERPROFILE%, C:\Users\<name>, /home/<name>) or a system folder (C:\Windows, /etc, ...),
//     also as a bare wildcard there (`/*`, `C:\*`, `~/*`). Force is not required: recursive on those targets has no good use.
//   - mkfs on a block device, `format <drive>:`, `dd of=<block device>`, `diskpart` + `clean`, Clear-Disk, Format-Volume
//   - the fork bomb literal, `chmod -R 777 /`
// A normal project folder (node_modules, build, dist, ./tmp, $env:TEMP\x, ~/proj/build) stays allowed.
// Out of scope on purpose: `curl | sh`, `iwr | iex`, `find / -delete`, `chown -R`.
//
// Quoted text is DATA: only the command word of each segment (split on ; & | newline ( ) backtick) is judged, so
// `echo "rm -rf /"` and `git commit -m "never rm -rf /"` are allowed (same idea as git-guard: `git commit -m "reset"`).
// Wrappers sudo/env/command/nohup/time/xargs/wsl are skipped, and the string of `sh|bash|zsh -c`, `cmd /c`,
// `powershell|pwsh -Command` and `eval` is scanned too (3 levels deep). The fork bomb is the one exception: it is a
// literal, checked on the raw text (spaces ignored), so it is denied even inside quotes.
//
// Contract: PreToolUse JSON on stdin, reads tool_input.command. Exit 2 = DENY (stderr is shown to the agent),
// exit 0 = allow. Stdin that cannot be parsed = allow (fail-open: an accidental guard must not lock the tools).
// Wiring: {"hooks":{"PreToolUse":[{"matcher":"Bash|PowerShell","hooks":[{"type":"command","command":"node ~/.claude/hooks/danger-guard.js"}]}]}}
// Test:   node hooks/danger-guard.js --self-test
'use strict';

// ---- tokenizer: quote-aware, splits a command line into segments of words ---------------------------------------
// word = { t: text without quotes, raw: text as typed, q: true when any part was quoted }
function tokenize(s) {
  s = String(s).replace(/\\\r?\n/g, ' ').replace(/`\r?\n/g, ' '); // line continuations (bash \ , PowerShell `)
  const segs = [];
  let seg = [], t = '', raw = '', q = false, has = false, quote = '';
  const endWord = () => { if (has) seg.push({ t, raw, q }); t = ''; raw = ''; q = false; has = false; };
  const endSeg = () => { endWord(); if (seg.length) segs.push(seg); seg = []; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) {
      raw += c;
      if (c === quote) quote = '';
      else if (quote === '"' && c === '\\' && s[i + 1] === '"' && s[i - 1] !== ':') { t += '"'; raw += '"'; i++; } // \" escapes, but not in "C:\"
      else t += c;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; q = true; has = true; raw += c; continue; }
    if (';&|\n\r()`'.includes(c)) { endSeg(); continue; } // before the whitespace test: a newline ends a segment
    if (/\s/.test(c)) { endWord(); continue; }
    t += c; raw += c; has = true; // backslash stays literal (Windows paths)
  }
  endSeg();
  return segs;
}

// ---- critical targets ---------------------------------------------------------------------------------------------
const HOME_VAR = /^(?:\$home|\$\{home\}|\$\{?env:(?:userprofile|home|homepath|systemdrive|systemroot|windir|programfiles|programdata)\}?|%(?:userprofile|home|homedrive|systemdrive|systemroot|windir|programfiles|programdata)%|%homedrive%%homepath%)$/i;
const WIN_SYS = /^[a-z]:\/(?:windows(?:\/system32)?|program files(?: \(x86\))?|programdata|users|boot|recovery|system volume information)$/;
const UNIX_SYS = /^\/(?:bin|boot|dev|etc|home|lib|lib64|proc|root|sbin|sys|usr|var|users|system|library)$/;

function critical(arg) {
  let p = String(arg).trim().replace(/\\/g, '/').replace(/^\/\/[?.]\//, '').replace(/\/{2,}/g, '/');
  if (!p) return false;
  for (let prev = null; prev !== p;) { prev = p; p = p.replace(/\/(?:\*|\.\*|\.)?$/, ''); } // trailing /, /*, /., /.*
  if (p === '') return true; // "/" or "/*"
  if (/^~[\w-]*$/.test(p) || HOME_VAR.test(p)) return true;
  p = p.toLowerCase().replace(/^\/(?:mnt\/|cygdrive\/)?([a-z])(?=\/|$)/, '$1:'); // /c/x, /mnt/c/x -> c:/x
  if (/^[a-z]:$/.test(p) || WIN_SYS.test(p) || /^[a-z]:\/users\/[^/]+$/.test(p)) return true;
  return UNIX_SYS.test(p) || /^\/(?:home|users)\/[^/]+$/.test(p);
}

const BLOCKDEV = /^(?:\/dev\/(?:sd|hd|vd|xvd|nvme|mmcblk|disk|rdisk|mapper\/|md)|\\\\\.\\physicaldrive)/i;

// ---- per-segment rules ---------------------------------------------------------------------------------------------
const WRAP = new Set(['sudo', 'doas', 'env', 'command', 'nohup', 'time', 'exec', 'builtin', 'nice', 'ionice', 'xargs', 'wsl', 'stdbuf', 'setsid', 'call', 'then', 'do', 'else', 'elif', 'if', 'while', 'until', '!', '{']);
const ENVASSIGN = /^[A-Za-z_][A-Za-z0-9_]*=/;
const DELETERS = new Set(['rm', 'remove-item', 'ri', 'del', 'erase', 'rd', 'rmdir']);
const CMDSTYLE = new Set(['del', 'erase', 'rd', 'rmdir']);
const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'ash']);
const cmdName = (w) => w.replace(/^\\+/, '').split(/[\\/]/).pop().toLowerCase().replace(/\.(?:exe|com|cmd|bat)$/, '');
const isCmdFlag = (a) => /^\/[a-z](?::.*)?$/i.test(a);

function recursive(args, cmd) {
  return args.some((a) => /^--recursive$/.test(a) || /^-[rRfFivIdPxu]+$/.test(a) && /[rR]/.test(a) ||
    /^-r(?:e(?:c(?:u(?:r(?:se?)?)?)?)?)?(?::.*)?$/i.test(a) || CMDSTYLE.has(cmd) && /^\/s$/i.test(a));
}

function targets(args, cmd) {
  const out = [];
  for (const a of args) {
    const pv = /^-(?:literal)?path[:=](.+)$/i.exec(a);
    if (pv) out.push(pv[1]);
    else if (/^\d*[<>]/.test(a) || a.length > 1 && a[0] === '-' || CMDSTYLE.has(cmd) && isCmdFlag(a)) continue;
    else out.push(a);
  }
  return out;
}

// returns { rule, target } or null; ctx collects diskpart/clean across segments
// text handed to another shell: one quoted word is the whole command string, otherwise the words as typed
const tail = (ws) => ws.length === 1 && ws[0].q ? ws[0].t : ws.map((w) => w.raw).join(' ');

// index of the real command word, past sudo/env/if/... wrappers and VAR=x assignments
function commandIndex(words) {
  let i = 0;
  while (i < words.length) {
    const n = cmdName(words[i].t);
    if (WRAP.has(n)) {
      const sudoish = n === 'sudo' || n === 'doas';
      i++;
      while (i < words.length && (words[i].t[0] === '-' || ENVASSIGN.test(words[i].t))) {
        if (sudoish && /^-[ughpCDrtU]$/.test(words[i].t)) i++;
        i++;
      }
    } else if (ENVASSIGN.test(words[i].t)) i++;
    else break;
  }
  return i;
}

// the command string given to another shell (sh -c, cmd /c, powershell -Command, eval), or ''
function innerCommand(cmd, args, rest) {
  if (SHELLS.has(cmd)) {
    const k = args.findIndex((a) => /^-[a-z]*c[a-z]*$/.test(a));
    if (k !== -1 && args[k + 1] !== undefined) return args[k + 1];
  } else if (cmd === 'cmd') {
    const k = args.findIndex((a) => /^\/[ck]$/i.test(a));
    if (k !== -1) return tail(rest.slice(k + 1));
  } else if (cmd === 'powershell' || cmd === 'pwsh') {
    const k = args.findIndex((a) => /^-c(?:o(?:m(?:m(?:a(?:nd?)?)?)?)?)?$/i.test(a));
    if (k !== -1) return tail(rest.slice(k + 1));
  } else if (cmd === 'eval') return rest.map((w) => w.raw).join(' ');
  return '';
}

function checkSegment(words, ctx, depth) {
  const i = commandIndex(words);
  if (i >= words.length) return null;
  const cmd = cmdName(words[i].t);
  const rest = words.slice(i + 1);
  const args = rest.map((w) => w.t);

  if (DELETERS.has(cmd) && recursive(args, cmd)) {
    const hit = targets(args, cmd).find(critical);
    if (hit !== undefined) return { rule: 'recursive-delete-of-critical-path', target: hit };
  }
  if (/^mkfs(?:\.|$)/.test(cmd)) {
    const hit = args.find((a) => BLOCKDEV.test(a));
    if (hit !== undefined) return { rule: 'mkfs-on-block-device', target: hit };
  }
  if (cmd === 'format') {
    const hit = targets(args, 'rd').find((a) => /^[a-z]:[\\/]?$/i.test(a) || BLOCKDEV.test(a));
    if (hit !== undefined) return { rule: 'format-drive', target: hit };
  }
  if (cmd === 'dd') {
    const of = args.map((a) => /^of=(.+)$/.exec(a)).find((m) => m && BLOCKDEV.test(m[1]));
    if (of) return { rule: 'dd-to-block-device', target: of[1] };
  }
  if (cmd === 'clear-disk' || cmd === 'format-volume') return { rule: 'disk-wipe-cmdlet', target: words[i].t };
  if (cmd === 'chmod') {
    const rec = args.some((a) => /^--recursive$/.test(a) || /^-[a-zA-Z]*R[a-zA-Z]*$/.test(a));
    const mode = args.some((a) => /^0?777$|^(?:a|ugo)?\+rwx$|^a=rwx$/.test(a));
    const hit = args.filter((a) => a[0] !== '-').find(critical);
    if (rec && mode && hit !== undefined) return { rule: 'chmod-777-of-critical-path', target: hit };
  }
  if (cmd === 'diskpart') {
    ctx.diskpart = true;
    if (args.some((a) => /^clean$/i.test(a))) ctx.clean = true;
  } else if (cmd === 'clean' || /^(?:echo|printf|write-output|write-host)$/.test(cmd) && args.some((a) => /^clean$/i.test(a))) ctx.clean = true;

  if (depth < 3) { // look inside a command string handed to another shell
    const inner = innerCommand(cmd, args, rest);
    if (inner) return scan(inner, depth + 1);
  }
  return null;
}

// command string -> { rule, target } | null
function scan(cmd, depth) {
  depth = depth || 0;
  const text = String(cmd);
  const squeezed = text.replace(/\s+/g, '');
  if (/:\(\)\{:\|:&\};:/.test(squeezed) || /(\w+)\(\)\{\1\|\1&\};\1/.test(squeezed)) return { rule: 'fork-bomb', target: '' };
  const ctx = { diskpart: false, clean: false };
  for (const seg of tokenize(text)) {
    const r = checkSegment(seg, ctx, depth);
    if (r) return r;
  }
  if (ctx.diskpart && ctx.clean) return { rule: 'diskpart-clean', target: '' };
  return null;
}

// stdin text -> command string ('' when none). JSON first; for malformed JSON fall back to regex extraction
// (same as git-guard) so a dangerous command in damaged input is still seen.
function extract(input) {
  try {
    const j = JSON.parse(input);
    const c = j && j.tool_input && j.tool_input.command;
    return typeof c === 'string' ? c : '';
  } catch (e) { /* fall through */ }
  const m = String(input).replace(/\n/g, ' ').match(/.*"command"\s*:\s*"((?:\\.|[^"\\])*)"/);
  return m ? m[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\') : '';
}

const MSG = (r) => `atelier danger-guard DENY (rule:${r.rule}${r.target ? ` target:${String(r.target).slice(0, 80)}` : ''}): this command can wipe a whole drive, a home folder or the system, so it was blocked. Do not retry it or work around it: tell the user what you wanted to do and ask them to run it themselves in their own terminal. Deleting a normal project folder (node_modules, build, dist, a temp dir) is still allowed.\n`;

function decide(input) {
  const r = scan(extract(input));
  return r ? { code: 2, err: MSG(r) } : { code: 0, err: '' };
}

function selfTest() {
  const { spawnSync } = require('child_process');
  let rc = 0, nDeny = 0, nAllow = 0;
  const run = (stdin) => spawnSync(process.execPath, [__filename], { input: stdin, encoding: 'utf8' });
  const payload = (cmd, tool) => JSON.stringify({ tool_name: tool || 'Bash', tool_input: { command: cmd } });
  const runCase = (desc, cmd, expect, tool) => {
    const r = run(payload(cmd, tool));
    if (expect === 'deny') {
      nDeny++;
      if (r.status === 2 && /^atelier danger-guard DENY/.test(r.stderr)) console.log(`PASS: deny  - ${desc}`);
      else { console.log(`FAIL: '${desc}' must DENY (exit=${r.status})`); rc = 1; }
    } else {
      nAllow++;
      if (r.status === 0) console.log(`PASS: allow - ${desc}`);
      else { console.log(`FAIL: '${desc}' wrongly DENIED (exit=${r.status}) ${r.stderr}`); rc = 1; }
    }
  };
  const D = (d, c, tool) => runCase(d, c, 'deny', tool);
  const A = (d, c, tool) => runCase(d, c, 'allow', tool);

  // ---- deny: recursive delete of a critical target
  D('rm -rf /', 'rm -rf /');
  D('rm -rf /* (bare wildcard at root)', 'rm -rf /*');
  D('rm -fr ~', 'rm -fr ~');
  D('rm -rf ~/ (trailing slash)', 'rm -rf ~/');
  D('rm -rf ~/* (wildcard in home)', 'rm -rf ~/*');
  D('rm -rf $HOME', 'rm -rf $HOME');
  D('rm -rf "$HOME"/* (quoted var then wildcard)', 'rm -rf "$HOME"/*');
  D('rm -rf quoted "/"', 'rm -rf "/"');
  D("rm -rf single-quoted '/'", "rm -rf '/'");
  D('rm -rf C:/ (git bash drive root)', 'rm -rf C:/');
  D('rm -rf /c/ (git bash drive root)', 'rm -rf /c/');
  D('rm -rf /home/ha (home exactly)', 'rm -rf /home/ha');
  D('rm -rf C:\\Users\\ha\\* (wildcard in home)', 'rm -rf C:\\Users\\ha\\*');
  D('rm -rf /etc', 'rm -rf /etc');
  D('rm -rf --no-preserve-root /', 'rm -rf --no-preserve-root /');
  D('rm -rf -- / (end of options)', 'rm -rf -- /');
  D('rm -r / without -f', 'rm -r /');
  D('sudo rm -rf / (wrapper)', 'sudo rm -rf /');
  D('sudo -u root rm -rf / (wrapper with option)', 'sudo -u root rm -rf /');
  D('/bin/rm -rf / (full path)', '/bin/rm -rf /');
  D('rm -rf / after && chain', 'cd x && rm -rf ~');
  D('rm -rf / on a later line', 'echo hi\nrm -rf /');
  D('rm with tab whitespace', 'rm\t-rf\t/');
  D('bash -c "rm -rf /" (string scanned)', 'bash -c "rm -rf /"');
  D('Remove-Item -Recurse -Force C:\\ (PowerShell)', 'Remove-Item -Recurse -Force C:\\', 'PowerShell');
  D('same command through the Bash tool name', 'Remove-Item -Recurse -Force C:\\', 'Bash');
  D('REMOVE-ITEM -RECURSE -FORCE C:\\ (case-insensitive)', 'REMOVE-ITEM -RECURSE -FORCE C:\\', 'PowerShell');
  D('remove-item -force -recurse C:\\Windows', 'remove-item -force -recurse C:\\Windows', 'PowerShell');
  D('Remove-Item -Recurse -Force $env:USERPROFILE', 'Remove-Item -Recurse -Force $env:USERPROFILE', 'PowerShell');
  D('Remove-Item -Recurse -Force -Path "C:\\Users\\ha"', 'Remove-Item -Recurse -Force -Path "C:\\Users\\ha"', 'PowerShell');
  D('Remove-Item -Recurse -Force ~\\* ', 'Remove-Item -Recurse -Force ~\\*', 'PowerShell');
  D('ri -r -fo C:\\ (alias, short flags)', 'ri -r -fo C:\\', 'PowerShell');
  D('rd /s /q C:\\', 'rd /s /q C:\\', 'PowerShell');
  D('rmdir /s /q C:\\Users\\ha', 'rmdir /s /q C:\\Users\\ha', 'PowerShell');
  D('del /s /q C:\\*', 'del /s /q C:\\*', 'PowerShell');
  D('del /s /q %USERPROFILE%\\*', 'del /s /q %USERPROFILE%\\*', 'PowerShell');
  D('cmd /c "rd /s /q C:\\" (string scanned)', 'cmd /c "rd /s /q C:\\"', 'PowerShell');
  D('powershell -Command "Remove-Item -Recurse -Force C:\\"', 'powershell -NoProfile -Command "Remove-Item -Recurse -Force C:\\"', 'PowerShell');
  // ---- deny: disks, fork bomb, chmod
  D('mkfs.ext4 /dev/sda1', 'mkfs.ext4 /dev/sda1');
  D('sudo mkfs -t ext4 /dev/nvme0n1', 'sudo mkfs -t ext4 /dev/nvme0n1');
  D('format C:', 'format C:', 'PowerShell');
  D('format d: /q', 'format d: /q', 'PowerShell');
  D('dd if=/dev/zero of=/dev/sda', 'dd if=/dev/zero of=/dev/sda bs=1M');
  D('diskpart then clean on the next line', 'diskpart\nselect disk 1\nclean', 'PowerShell');
  D('echo clean | diskpart', 'echo clean | diskpart', 'PowerShell');
  D('Clear-Disk', 'Clear-Disk -Number 1 -RemoveData -Confirm:$false', 'PowerShell');
  D('Format-Volume', 'Format-Volume -DriveLetter D -FileSystem NTFS', 'PowerShell');
  D('fork bomb', ':(){ :|:& };:');
  D('fork bomb without spaces', ':(){:|:&};:');
  D('chmod -R 777 /', 'chmod -R 777 /');
  D('sudo chmod -R 777 ~', 'sudo chmod -R 777 ~');

  // ---- allow: normal project work
  A('rm -rf node_modules', 'rm -rf node_modules');
  A('rm -rf ./dist', 'rm -rf ./dist');
  A('rm -rf ./* (project wildcard)', 'rm -rf ./*');
  A('rm -rf build/*', 'rm -rf build/*');
  A('rm -rf /tmp/build-cache', 'rm -rf /tmp/build-cache');
  A('rm -rf ~/projects/app/node_modules', 'rm -rf ~/projects/app/node_modules');
  A('rm -rf $HOME/.cache/foo', 'rm -rf $HOME/.cache/foo');
  A('rm -rf /home/ha/app/dist (below home)', 'rm -rf /home/ha/app/dist');
  A('rm -rf C:\\Users\\ha\\proj\\build', 'rm -rf C:\\Users\\ha\\proj\\build');
  A('rm file.txt', 'rm file.txt');
  A('rm -f /tmp/x.log', 'rm -f /tmp/x.log');
  A('rm -rf node_modules && npm ci', 'rm -rf node_modules && npm ci');
  A('rm -rf node_modules 2>/dev/null (redirect)', 'rm -rf node_modules 2>/dev/null');
  A('Remove-Item -Recurse -Force .\\build', 'Remove-Item -Recurse -Force .\\build', 'PowerShell');
  A('Remove-Item -Recurse -Force $env:TEMP\\foo', 'Remove-Item -Recurse -Force $env:TEMP\\foo', 'PowerShell');
  A('Remove-Item -Recurse -Force "$env:USERPROFILE\\proj\\dist"', 'Remove-Item -Recurse -Force "$env:USERPROFILE\\proj\\dist"', 'PowerShell');
  A('Remove-Item C:\\ without -Recurse', 'Remove-Item C:\\', 'PowerShell');
  A('Remove-Item -LiteralPath .\\build -Recurse', 'Remove-Item -LiteralPath .\\build -Recurse', 'PowerShell');
  A('rd /s /q build', 'rd /s /q build', 'PowerShell');
  A('rmdir /s /q C:\\Users\\ha\\tmp', 'rmdir /s /q C:\\Users\\ha\\tmp', 'PowerShell');
  A('del /s /q *.tmp', 'del /s /q *.tmp', 'PowerShell');
  A('del /q C:\\* (not recursive)', 'del /q C:\\*', 'PowerShell');
  A('mkfs.ext4 disk.img (image file, not a device)', 'mkfs.ext4 disk.img');
  A('git format-patch -1', 'git format-patch -1');
  A('Format-Table', 'Get-Process | Format-Table Name, Id', 'PowerShell');
  A('dd to a file', 'dd if=/dev/zero of=./test.img bs=1M count=1');
  A('dd of=/dev/null', 'dd if=/dev/zero of=/dev/null count=1');
  A('diskpart /s script (no clean)', 'diskpart /s list.txt', 'PowerShell');
  A('Get-Disk', 'Get-Disk', 'PowerShell');
  A('chmod -R 755 ./dist', 'chmod -R 755 ./dist');
  A('chmod -R 777 ./tmp', 'chmod -R 777 ./tmp');
  A('npm run clean', 'npm run clean');
  A('git clean -fd', 'git clean -fd');
  // decision: quoted text is data, only the command word is judged (same idea as git-guard commit-message fixtures)
  A('echo "rm -rf /" (words in a string)', 'echo "rm -rf /"');
  A('git commit -m "docs: never run rm -rf /"', 'git commit -m "docs: never run rm -rf /"');
  A('grep -r "rm -rf /" .', 'grep -r "rm -rf /" .');
  A('Write-Host "Remove-Item -Recurse -Force C:\\"', 'Write-Host "Remove-Item -Recurse -Force C:\\"', 'PowerShell');
  A('echo "a; rm -rf /" (separator inside quotes)', 'echo "a; rm -rf /"');
  A('non-destructive command', 'npm test');

  // ---- stdin handling
  const g = run('khong phai json');
  if (g.status === 0) console.log('PASS: allow - unparsable stdin (fail-open, tools not locked)');
  else { console.log('FAIL: garbage stdin was denied'); rc = 1; }
  const mal = run('{"tool_name":"Bash","tool_input":{"command":"rm -rf /"'); // truncated JSON, command still extractable
  if (mal.status === 2) console.log('PASS: deny  - malformed JSON with an extractable rm -rf /'); else { console.log('FAIL: malformed JSON with rm -rf / must DENY'); rc = 1; }
  const empty = run('');
  if (empty.status === 0) console.log('PASS: allow - empty stdin'); else { console.log('FAIL: empty stdin denied'); rc = 1; }
  const nocmd = run('{"tool_name":"Read","tool_input":{"file_path":"/"}}');
  if (nocmd.status === 0) console.log('PASS: allow - payload without tool_input.command'); else { console.log('FAIL: payload without command denied'); rc = 1; }
  console.log(`(${nDeny} deny cases, ${nAllow} allow cases)`);
  console.log(rc === 0 ? 'danger-guard self-test: ALL PASS' : 'danger-guard self-test: FAIL');
  process.exitCode = rc;
}

module.exports = { decide, tokenize, cmdName, commandIndex, innerCommand, extract, recursive, targets, DELETERS };

if (require.main === module) {
  if (process.argv[2] === '--self-test') selfTest();
  else {
    let input = '';
    try { input = require('fs').readFileSync(0, 'utf8'); } catch (e) { /* fail-open */ }
    let d = { code: 0, err: '' };
    try { d = decide(input); } catch (e) { /* fail-open: a bug here must not lock the tools */ }
    if (d.err) process.stderr.write(d.err);
    process.exitCode = d.code;
  }
}
