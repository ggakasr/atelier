#!/usr/bin/env node
// Finds dead references in the shipped docs. Usage: node scripts/check-links.js [--self-test]
//   1. Relative markdown links ([text](path)) in every tracked-type .md file must resolve.
//   2. In skills/ and extras/, `references/x.md` style paths in backticks must exist in that skill.
//   3. skills/atelier-core/methodology/ must not send the reader to ai-simple tooling that atelier does not ship.
// Skipped: history (CHANGELOG.md, docs/work-orders/), and templates/ whose links resolve in the project that uses them.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const SKIP = /^(?:\.git|node_modules|reports|research_notes|personal|docs[\\/]work-orders)(?:[\\/]|$)|[\\/]templates[\\/]|^CHANGELOG\.md$/;
const NOT_SHIPPED = [
  [/`templates\/[^`]*\.template`/, 'a template that is not shipped'],
  [/(?:^|[\s`(])\/(?:fl|learn|audit)\b/, 'a slash command that is not shipped'],
  [/nguyên tắc (?:09|10|13)\b|\bNT(?:09|10|13)\b|(?:^|[\s(])(?:09|10|13) §/, 'a principle that is not shipped (09, 10, 13)'],
  [/\bADR-00\d\b|docs\/adr\//, 'an upstream ADR that is not shipped'],
  [/scripts\/rule-enforcer-gate\.js/, 'a script that is not shipped'],
];

function* mdFiles(root, dir = '') {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name);
    if (SKIP.test(rel)) continue;
    if (e.isDirectory()) yield* mdFiles(root, rel);
    else if (e.name.endsWith('.md')) yield rel;
  }
}

function check(root) {
  const problems = [];
  for (const rel of mdFiles(root)) {
    const posix = rel.replace(/\\/g, '/');
    const inMethodology = /^skills\/atelier-core\/methodology\/(?!README\.md$)/.test(posix);
    const skill = posix.match(/^(?:skills|extras\/sdd)\/[^/]+/);
    let fence = false;
    fs.readFileSync(path.join(root, rel), 'utf8').split(/\r?\n/).forEach((line, i) => {
      const report = (msg) => problems.push(`${posix}:${i + 1}: ${msg}`);
      if (inMethodology) for (const [re, what] of NOT_SHIPPED) if (re.test(line)) report(`points to ${what}`);
      if (/^\s*```/.test(line)) { fence = !fence; return; }
      if (fence) return;
      for (const m of line.replace(/`[^`]*`/g, '').matchAll(/\]\(([^)\s]+)\)/g)) {
        const target = m[1].split('#')[0];
        if (!target || /^[a-z][a-z+.-]*:/i.test(target) || /[<>{}]/.test(target)) continue;
        if (!fs.existsSync(path.resolve(root, path.dirname(rel), decodeURIComponent(target)))) report(`broken link: ${m[1]}`);
      }
      if (skill && !/not shipped|optional upstream/.test(line)) {
        for (const m of line.matchAll(/`(references\/[\w.-]+\.md)`/g)) {
          if (!m[1].includes('..') && !fs.existsSync(path.join(root, skill[0], m[1]))) report(`missing file: ${m[1]}`);
        }
      }
    });
  }
  return problems;
}

function selfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-links-'));
  const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
  put('README.md', 'ok [a](docs/a.md#x) [web](https://example.com) `[code](nope.md)`\nbad [b](docs/missing.md)\n');
  put('docs/a.md', '```\n[in a fence](nope.md)\n```\n');
  put('skills/x/SKILL.md', 'see `references/one.md` and `references/two.md`\n');
  put('skills/x/references/one.md', 'fine\n');
  put('skills/atelier-core/methodology/03-x.md', 'run `/fl <task>`\nsee NT13\nuse `templates/fl.command.md.template`\nfine: docs/audit-history.md\n');
  const got = check(dir).sort();
  fs.rmSync(dir, { recursive: true, force: true });
  const want = ['README.md:2: broken link: docs/missing.md', 'skills/atelier-core/methodology/03-x.md:1: points to a slash command that is not shipped',
    'skills/atelier-core/methodology/03-x.md:2: points to a principle that is not shipped (09, 10, 13)',
    'skills/atelier-core/methodology/03-x.md:3: points to a template that is not shipped', 'skills/x/SKILL.md:1: missing file: references/two.md'].sort();
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(ok ? 'PASS: check-links self-test finds exactly the planted dead references' : `FAIL: check-links self-test\n got: ${got.join('\n      ')}`);
  return ok ? 0 : 1;
}

if (process.argv[2] === '--self-test') process.exitCode = selfTest();
else {
  const problems = check(process.env.LINT_ROOT || path.resolve(__dirname, '..'));
  problems.forEach((p) => console.error(p));
  console.log(problems.length ? `check-links: ${problems.length} dead reference(s)` : 'check-links: OK');
  process.exitCode = problems.length ? 1 : 0;
}
