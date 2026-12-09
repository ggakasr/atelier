#!/usr/bin/env node
// atelier: fail on hidden or invisible characters in instruction files (*.md and hooks/*.sh, hooks/*.js).
// Usage: node scripts/check-hidden-chars.js <root>     exit 1 if any is found, one line per hit.
// Files come from `git ls-files` (tracked and untracked-not-ignored) when root is a git repo, else a directory walk.
// Called by scripts/lint-skills.sh. Flagged: bidi controls U+202A-202E and U+2066-2069, zero-width U+200B-200D,
// U+2060, U+FEFF anywhere but the first character of a file, tag characters U+E0000-E007F.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(process.argv[2] || '.');
const wanted = rel => /\.md$/.test(rel) || /^hooks\/[^/]+\.(sh|js)$/.test(rel);

function listFiles() {
  try {
    const out = execFileSync('git', ['-C', root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return out.split('\0').filter(Boolean).filter(wanted);
  } catch (e) {
    const found = [];
    const walk = dir => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        if (ent.name === '.git' || ent.name === 'node_modules') continue;
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(full);
        else if (ent.isFile()) found.push(path.relative(root, full).split(path.sep).join('/'));
      }
    };
    walk(root);
    return found.filter(wanted);
  }
}

function kind(cp, index) {
  if ((cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069)) return 'bidi control';
  if (cp >= 0x200b && cp <= 0x200d) return 'zero-width';
  if (cp === 0x2060) return 'word joiner';
  if (cp === 0xfeff && index > 0) return 'BOM inside file';
  if (cp >= 0xe0000 && cp <= 0xe007f) return 'tag character';
  return null;
}

let bad = 0;
for (const rel of listFiles()) {
  const file = path.join(root, rel);
  let text;
  try { if (!fs.statSync(file).isFile()) continue; text = fs.readFileSync(file, 'utf8'); } catch (e) { continue; }
  let line = 1, col = 0, i = 0;
  for (const ch of text) { // iterates code points
    const cp = ch.codePointAt(0);
    col++;
    if (ch === '\n') { line++; col = 0; }
    const k = kind(cp, i);
    if (k) { console.log(`${rel}:${line}:${col}: hidden character U+${cp.toString(16).toUpperCase().padStart(4, '0')} (${k})`); bad = 1; }
    i += ch.length;
  }
}
process.exit(bad);
