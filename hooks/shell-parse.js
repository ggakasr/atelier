#!/usr/bin/env node
// atelier: the command-line parser that git-guard.js and danger-guard.js share. Not a hook itself.
// It reads bash, cmd and PowerShell well enough to find the command words; it is not a full shell parser.
// Test: node hooks/shell-parse.js --self-test
'use strict';

// ---- tokenizer: quote-aware, splits a command line into segments of words ---------------------------------------
// word = { t: text without quotes, raw: text as typed, q: true when any part was quoted }
// Comments and heredoc / here-string bodies are dropped: an apostrophe in "# don't ..." must not open a quote that
// hides the next command. A heredoc given to a shell (bash <<EOF) is code, so its body stays.
const RUNS_BODY = /(?:^|[\s;&|(\/\\])(?:sh|bash|zsh|dash|ksh|ash|cmd|powershell|pwsh|wsl|ssh|eval|source|diskpart)(?:\.exe)?(?=[\s;&|)]|$)/i;

// at an unquoted `<<`: { delim, strip } or null
function heredoc(s, i) {
  if (s[i - 1] === '<' || s[i + 2] === '<') return null; // <<< is a here-string on one line
  const m = /^<<(-?)[ \t]*(?:'([^'\n]+)'|"([^"\n]+)"|\\?([A-Za-z_][\w.-]*))/.exec(s.slice(i, i + 200));
  return m ? { strip: !!m[1], delim: m[2] || m[3] || m[4], len: m[0].length } : null;
}

// index of the newline before the line that ends the heredoc body starting at `from`, and where that line stops; or null
function heredocEnd(s, from, h) {
  for (let at = from; at <= s.length;) {
    let nl = s.indexOf('\n', at);
    if (nl === -1) nl = s.length;
    const line = s.slice(at, nl).replace(/\r$/, '');
    if ((h.strip ? line.replace(/^\t+/, '') : line) === h.delim) return nl;
    at = nl + 1;
  }
  return null;
}

function tokenize(s) {
  s = String(s).replace(/\\\r?\n/g, ' ').replace(/`\r?\n/g, ' '); // line continuations (bash \ , PowerShell `)
  const segs = [];
  let seg = [], t = '', raw = '', q = false, has = false, quote = '';
  let open = null; // where the current quote started, to back out when it never closes
  let docs = [], lineStart = 0;
  const endWord = () => { if (has) seg.push({ t, raw, q }); t = ''; raw = ''; q = false; has = false; };
  const endSeg = () => { endWord(); if (seg.length) segs.push(seg); seg = []; };
  for (let i = 0; i <= s.length; i++) {
    const c = s[i];
    if (i === s.length) {
      if (!quote) break;
      ({ i, t, raw, q, has } = open); // an unclosed quote is a stray apostrophe: keep it as a plain character
      t += quote; raw += quote; has = true; quote = '';
      continue;
    }
    if (quote) {
      raw += c;
      if (c === quote) quote = '';
      else if (quote === '"' && c === '\\' && s[i + 1] === '"' && s[i - 1] !== ':') { t += '"'; raw += '"'; i++; } // \" escapes, but not in "C:\"
      else t += c;
      continue;
    }
    if (c === '#' && !has) { // comment to the end of the line
      const nl = s.indexOf('\n', i);
      if (nl === -1) break;
      i = nl - 1;
      continue;
    }
    if (c === '<' && !has && s[i + 1] === '#' && s.indexOf('#>', i) !== -1) { i = s.indexOf('#>', i) + 1; continue; } // PowerShell <# ... #>
    if (c === '@' && !has && /^@(['"])[ \t]*\r?\n/.test(s.slice(i, i + 20))) { // PowerShell here-string @' ... '@
      const end = s.indexOf(`\n${s[i + 1]}@`, i);
      if (end !== -1) { t = s.slice(i, end); raw = t; q = true; has = true; i = end + 2; continue; }
    }
    if (c === '<' && s[i + 1] === '<') {
      const h = heredoc(s, i);
      if (h) { docs.push(h); i += h.len - 1; continue; }
    }
    if (c === "'" && s[i - 1] === '\\' && /^'(?:t|s|re|ve|ll|d|m)\b/i.test(s.slice(i, i + 4))) { t += c; raw += c; continue; } // don\'t
    if (c === '"' || c === "'") { open = { i, t, raw, q, has }; quote = c; q = true; has = true; raw += c; continue; }
    if (c === '\n') {
      endSeg();
      if (docs.length && !RUNS_BODY.test(s.slice(lineStart, i))) {
        for (const h of docs) { const end = heredocEnd(s, i + 1, h); if (end === null) break; i = end; }
      }
      docs = [];
      lineStart = i + 1;
      continue;
    }
    if (';&|\r()`'.includes(c)) { endSeg(); continue; } // before the whitespace test: these end a segment
    if (/\s/.test(c)) { endWord(); continue; }
    t += c; raw += c; has = true; // backslash stays literal (Windows paths)
  }
  endSeg();
  return segs;
}

// ---- commands and arguments ---------------------------------------------------------------------------------------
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

function selfTest() {
  let rc = 0;
  const words = (cmd) => tokenize(cmd).map((seg) => seg.map((w) => w.t).join(' ')).join(' | ');
  const check = (desc, cmd, want) => {
    const got = words(cmd);
    if (got === want) console.log(`PASS: ${desc}`);
    else { console.log(`FAIL: ${desc}\n  want ${JSON.stringify(want)}\n  got  ${JSON.stringify(got)}`); rc = 1; }
  };
  check('quotes and separators', 'a "b; c" && d \'e | f\'; g', 'a b; c | d e | f | g');
  check('comment with an apostrophe', "# don't stop\ngit reset", 'git reset');
  check('comment at the end of a line', "cd src # that's it\ngit stash", 'cd src | git stash');
  check('# inside a word is not a comment', 'curl http://x/#a b#c', 'curl http://x/#a b#c');
  check('# inside quotes is not a comment', 'echo "# it\'s"; ls', "echo # it's | ls");
  check('heredoc body is dropped', "cat <<'EOF' > n.md\ndon't panic\ngit stash\nEOF\ngit reset", 'cat > n.md | git reset');
  check('heredoc with - and tabs, then a second one', "cat <<-A <<B\n\tit's\n\tA\nx'\nB\nls", 'cat | ls');
  check('command after the heredoc on the same line', "cat <<EOF && ls\nit's\nEOF\npwd", 'cat | ls | pwd');
  check('heredoc given to a shell is code', 'bash <<EOF\ngit reset --hard\nEOF', 'bash | git reset --hard | EOF');
  check('heredoc piped to a shell is code', 'cat <<EOF | sh\nrm -rf x\nEOF', 'cat | sh | rm -rf x | EOF');
  check('heredoc that never ends hides nothing', 'cat <<EOF\ngit stash', 'cat | git stash');
  check('<<< is not a heredoc', 'cat <<< EOF\ngit stash', 'cat <<< EOF | git stash');
  check('stray apostrophe hides nothing', "echo it's\ngit stash", "echo it's | git stash");
  check("escaped apostrophe (don\\'t)", "echo don\\'t; git stash; echo 'x'", "echo don\\'t | git stash | echo x");
  check('Windows path before a quote', "cd .\\'my dir'; ls", 'cd .\\my dir | ls');
  check('PowerShell block comment', "<# it's\nold #> git stash", 'git stash');
  check('PowerShell here-string', "$x = @'\ndon't\n'@\ngit stash", "$x = @'\ndon't | git stash");
  check('line continuation', 'git reset \\\n --hard', 'git reset --hard');
  check('no command', '', '');
  console.log(rc === 0 ? 'shell-parse self-test: ALL PASS' : 'shell-parse self-test: FAIL');
  process.exitCode = rc;
}

module.exports = { tokenize, cmdName, commandIndex, innerCommand, extract, recursive, targets, DELETERS };

if (require.main === module && process.argv[2] === '--self-test') selfTest();
