#!/usr/bin/env node
// Does a skill earn its tokens? Runs the same task with the skill and as a plain request, grades both against known
// answers and compares score and cost. The cases are in evals/<skill>/<case>/ (format: evals/README.md).
//
//   node scripts/eval-skills.js                        check the cases and show the plan (no usage, no network)
//   node scripts/eval-skills.js --run                  run it for real with your signed-in Claude Code (USES YOUR USAGE)
//   node scripts/eval-skills.js --run --skill tdd,pr   only these skills        --case <name>  only this case
//        --repeat 3      runs per case and arm        --max-usd 1      spending cap per run, passed to Claude Code
//        --model <m>     --effort <e>                 --jobs 2         runs at the same time
//        --out <dir>     where results.json (scores and answers) and summary.json go (default reports/evals/<time>, git-ignored)
//   node scripts/eval-skills.js --self-test            test this script with a stand-in for Claude (no usage)
//
// Both arms run in a throwaway copy of the case, without your user settings, hooks, plugins or MCP servers. The "with"
// arm gets the skill (plus atelier-core, which skills refer to, and atelier's agents) and starts with /<skill>; the "plain" arm has no skills at all.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const EVALS = path.join(ROOT, 'evals');
const ARMS = ['with', 'plain'];
const MARGIN = 0.1; // a score gap smaller than this is not a difference
const NEAR = 6; // a finding counts for a planted bug when it is within this many lines
const TOOLS = ['Read', 'Glob', 'Grep', 'Edit', 'Write', 'Agent', 'Skill', 'Bash(node *)', 'Bash(npm test *)', 'Bash(npm run *)', 'Bash(git diff *)', 'Bash(git log *)', 'Bash(git show *)', 'Bash(git status *)', 'Bash(ls *)', 'Bash(cat *)'];
const REVIEW_FORMAT = '\n\nEnd your answer with one JSON code block that lists every finding, most serious first, and nothing after it:\n```json\n{"findings":[{"file":"src/x.js","line":12,"issue":"what is wrong and what it causes"}]}\n```\nUse {"findings":[]} if there are none.';

// ---- cases ---------------------------------------------------------------------------------------------------------
function loadCases(opts) {
  const cases = [];
  for (const skill of fs.readdirSync(EVALS).sort()) {
    const dir = path.join(EVALS, skill);
    if (!fs.statSync(dir).isDirectory() || opts.skill && !opts.skill.includes(skill)) continue;
    for (const name of fs.readdirSync(dir).sort()) {
      if (opts.case && opts.case !== name) continue;
      const c = JSON.parse(fs.readFileSync(path.join(dir, name, 'case.json'), 'utf8'));
      cases.push(Object.assign(c, { name, dir: path.join(dir, name) }));
    }
  }
  return cases;
}

const overlay = (src, dst) => { if (fs.existsSync(src)) fs.cpSync(src, dst, { recursive: true }); };

function lineOf(c, spot) {
  for (const layer of ['change', 'repo']) {
    const f = path.join(c.dir, layer, spot.file);
    if (!fs.existsSync(f)) continue;
    const i = fs.readFileSync(f, 'utf8').split(/\r?\n/).findIndex((l) => l.includes(spot.anchor));
    return i + 1; // 0 = not found
  }
  return 0;
}

function hiddenCheck(c, work) {
  const r = spawnSync(process.execPath, [path.join(c.dir, 'check.js'), work], { encoding: 'utf8', timeout: 20000 });
  try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { return { total: 1, failed: [`check.js crashed: ${(r.stderr || String(r.error)).slice(0, 200)}`] }; }
}

// problems with a case itself; a case that cannot tell right from wrong is worse than none
function validate(c) {
  const bad = [];
  const say = (m) => bad.push(`${c.skill}/${c.name}: ${m}`);
  if (!fs.existsSync(path.join(ROOT, 'skills', c.skill, 'SKILL.md'))) say('no such skill in skills/');
  if (path.basename(path.dirname(c.dir)) !== c.skill) say('folder and "skill" differ');
  if (c.kind === 'fix') {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-case-'));
    overlay(path.join(c.dir, 'repo'), tmp);
    if (!hiddenCheck(c, tmp).failed.length) say('check.js passes before anything is fixed');
    overlay(path.join(c.dir, 'solution'), tmp);
    const after = hiddenCheck(c, tmp).failed;
    if (after.length) say(`check.js fails on solution/: ${after.join('; ')}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  } else if (c.kind === 'review') {
    if (!(c.planted || []).length) say('no planted bugs');
    for (const s of [...(c.planted || []), ...(c.decoys || [])]) {
      if (!lineOf(c, s)) say(`anchor of "${s.id}" is not in ${s.file}`);
      try { new RegExp(s.match || '', 'i'); } catch (e) { say(`bad "match" of "${s.id}": ${e.message}`); }
    }
  } else say(`unknown kind "${c.kind}"`);
  return bad;
}

// ---- grading -------------------------------------------------------------------------------------------------------
function parseFindings(text) {
  for (const block of [...String(text).matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]).reverse().concat(String(text))) {
    try { const j = JSON.parse(block); if (j && Array.isArray(j.findings)) return j.findings.filter((f) => f && typeof f === 'object'); } catch (e) { /* next */ }
  }
  return null;
}

const samePath = (a, b) => String(a || '').replace(/\\/g, '/').replace(/^\.\//, '').endsWith(b);

// score 0..1. fix: share of hidden checks that pass. review: planted bugs found minus decoys reported, over planted.
function grade(c, work, answer) {
  if (c.kind === 'fix') {
    const r = hiddenCheck(c, work);
    return { score: (r.total - r.failed.length) / r.total, solved: !r.failed.length, missed: r.failed };
  }
  const findings = parseFindings(answer);
  if (!findings) return { score: 0, solved: false, missed: ['no findings block in the answer'] };
  const used = new Set();
  const hit = (s) => {
    const line = lineOf(c, s);
    const k = findings.findIndex((f, i) => !used.has(i) && samePath(f.file, s.file) && Math.abs(Number(f.line) - line) <= NEAR && (!s.match || new RegExp(s.match, 'i').test(f.issue)));
    if (k !== -1) used.add(k);
    return k !== -1;
  };
  const missed = c.planted.filter((s) => !hit(s)).map((s) => s.id);
  // a decoy needs the exact line: the real bugs are often a few lines away
  const decoys = (c.decoys || []).filter((s) => findings.some((f, i) => !used.has(i) && samePath(f.file, s.file) && Number(f.line) === lineOf(c, s) && (!s.match || new RegExp(s.match, 'i').test(f.issue)))).map((s) => s.id);
  const found = c.planted.length - missed.length;
  return { score: Math.max(0, (found - decoys.length) / c.planted.length), solved: !missed.length && !decoys.length, missed, decoys, other: findings.length - used.size - decoys.length };
}

// ---- running -------------------------------------------------------------------------------------------------------
function prepare(c, arm) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), `atelier-eval-`));
  const git = (...a) => spawnSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd: work, encoding: 'utf8' });
  overlay(path.join(c.dir, 'repo'), work);
  git('init', '-q');
  fs.appendFileSync(path.join(work, '.git', 'info', 'exclude'), '\n.claude/\n');
  git('add', '-A');
  git('commit', '-qm', 'start');
  overlay(path.join(c.dir, 'change'), work);
  if (arm === 'with') {
    for (const s of new Set([c.skill, 'atelier-core'])) fs.cpSync(path.join(ROOT, 'skills', s), path.join(work, '.claude', 'skills', s), { recursive: true });
    fs.cpSync(path.join(ROOT, 'agents'), path.join(work, '.claude', 'agents'), { recursive: true });
  }
  return work;
}

function claudeArgs(arm, opts) {
  const a = ['-p', '--output-format', 'json', '--setting-sources', 'project', '--strict-mcp-config', '--no-session-persistence',
    '--permission-mode', 'acceptEdits', '--max-budget-usd', String(opts.maxUsd), '--allowedTools', TOOLS.join(',')];
  if (arm === 'plain') a.push('--disable-slash-commands');
  if (opts.model) a.push('--model', opts.model);
  if (opts.effort) a.push('--effort', opts.effort);
  return a;
}

function runOnce(job, opts) {
  const { c, arm } = job;
  const work = prepare(c, arm);
  const prompt = (arm === 'with' ? `/${c.skill} ` : '') + c.prompt + (c.kind === 'review' ? REVIEW_FORMAT : '');
  return new Promise((resolve) => {
    const win = process.platform === 'win32';
    const [cmd, ...pre] = opts.claude;
    const args = [...pre, ...claudeArgs(arm, opts)];
    const started = Date.now();
    // the prompt goes in on stdin, so nothing in it meets a shell; on Windows `claude` may be a .cmd, which needs one
    const p = win ? spawn([cmd, ...args].map((x) => `"${x}"`).join(' '), { cwd: work, shell: true }) : spawn(cmd, args, { cwd: work });
    let out = '', err = '', done = false;
    const timer = setTimeout(() => { err += '\ntimed out'; if (win) spawnSync('taskkill', ['/pid', String(p.pid), '/T', '/F']); else p.kill(); }, opts.timeoutMin * 60000);
    const finish = (code) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      let j = null;
      try { j = JSON.parse(out); } catch (e) { /* not JSON: a failed run */ }
      const ok = code === 0 && j && !j.is_error;
      const r = { skill: c.skill, case: c.name, arm, n: job.n, ok, seconds: Math.round((Date.now() - started) / 1000), usd: j ? j.total_cost_usd || 0 : 0, turns: j ? j.num_turns : 0, answer: j ? String(j.result || '') : '' };
      if (ok) Object.assign(r, grade(c, work, r.answer));
      else r.error = (j && (j.result || j.subtype) || err || out || `exit ${code}`).toString().trim().slice(0, 300);
      fs.rmSync(work, { recursive: true, force: true, maxRetries: 3 });
      resolve(r);
    };
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', (e) => { err += e.message; finish(-1); });
    p.on('close', finish);
    p.stdin.on('error', () => { /* the process ended before reading */ });
    p.stdin.end(prompt);
  });
}

async function runAll(jobs, opts, onResult) {
  const results = [];
  const queue = [...jobs];
  let stop = '';
  await Promise.all(Array.from({ length: Math.min(opts.jobs, jobs.length) }, async () => {
    while (queue.length && !stop) {
      const r = await runOnce(queue.shift(), opts);
      results.push(r);
      onResult(r);
      if (!r.ok && !results.some((x) => x.ok) && results.length >= 2) stop = r.error; // nothing works: don't burn the rest
    }
  }));
  return { results, stop };
}

// ---- report --------------------------------------------------------------------------------------------------------
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

function summarise(results) {
  return [...new Set(results.map((r) => r.skill))].map((skill) => {
    const row = { skill };
    for (const arm of ARMS) {
      const rs = results.filter((r) => r.skill === skill && r.arm === arm && r.ok);
      row[arm] = { runs: rs.length, score: mean(rs.map((r) => r.score)), min: Math.min(...rs.map((r) => r.score)), max: Math.max(...rs.map((r) => r.score)), usd: mean(rs.map((r) => r.usd)), seconds: mean(rs.map((r) => r.seconds)) };
    }
    const gap = row.with.score - row.plain.score;
    row.gap = gap;
    row.verdict = !row.with.runs || !row.plain.runs ? 'not enough finished runs'
      : gap >= MARGIN ? 'better with the skill'
        : gap <= -MARGIN ? 'WORSE with the skill'
          : row.with.usd > row.plain.usd * 1.1 ? 'no clear gain, and the skill costs more' : 'no clear gain';
    return row;
  });
}

function printSummary(rows, repeat) {
  const f = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '-');
  console.log('\nskill             arm    runs  score (min-max)     $/run   sec/run');
  for (const r of rows) {
    for (const arm of ARMS) console.log(`${r.skill.padEnd(17)} ${arm.padEnd(6)} ${String(r[arm].runs).padStart(4)}  ${f(r[arm].score)} (${f(r[arm].min)}-${f(r[arm].max)})   ${f(r[arm].usd, 3).padStart(6)}   ${f(r[arm].seconds, 0).padStart(6)}`);
    console.log(`${''.padEnd(17)} => ${r.verdict}`);
  }
  console.log(`\nA gap under ${MARGIN} counts as no difference.${repeat < 5 ? ` ${repeat} run(s) per case is a first look: repeat with --repeat 5 or more before you delete a skill.` : ''}`);
}

// ---- self-test: a stand-in for Claude that is good with the skill and poor without --------------------------------
const STAND_IN = `
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), prompt = fs.readFileSync(0, 'utf8');
const plain = args.includes('--disable-slash-commands');
const skill = (prompt.match(/^\\/(\\S+) /) || [])[1];
const fail = (m) => { console.log(JSON.stringify({ is_error: true, result: m })); process.exit(1); };
if (plain === !!skill) fail('arm and prompt disagree');
if (plain ? fs.existsSync('.claude') : !fs.existsSync(path.join('.claude', 'skills', skill, 'SKILL.md'))) fail('wrong skills in the work folder');
if (args[args.indexOf('--max-budget-usd') + 1] !== '0.5') fail('no spending cap');
let result = 'done';
if (/findings/.test(prompt)) {
  const lines = fs.readFileSync('src/list.js', 'utf8').split('\\n');
  const at = (s) => lines.findIndex((l) => l.includes(s)) + 1;
  const findings = [{ file: './src/list.js', line: at('Math.floor'), issue: 'floor drops the last page' }];
  findings.push(plain ? { file: 'src/format.js', line: 1, issue: 'renamed' } : { file: 'src/list.js', line: at('Number(query.page)'), issue: 'NaN when page is missing' });
  result = 'text\\n\`\`\`json\\n' + JSON.stringify({ findings }) + '\\n\`\`\`';
} else if (!plain) fs.writeFileSync(path.join('src', 'memo.js'), fs.readFileSync(process.env.STAND_IN_FIX));
console.log(JSON.stringify({ is_error: false, result, total_cost_usd: plain ? 0.01 : 0.02, num_turns: 3 }));
`;

async function selfTest() {
  let rc = 0;
  const check = (desc, ok, got) => { if (ok) console.log(`PASS: ${desc}`); else { console.log(`FAIL: ${desc} (got ${JSON.stringify(got)})`); rc = 1; } };
  const cases = loadCases({});
  const bad = cases.flatMap(validate);
  check(`all ${cases.length} cases are valid: hidden checks fail before and pass after the fix, anchors resolve`, cases.length > 0 && !bad.length, bad);

  const pick = (name) => cases.find((c) => c.name === name);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-standin-'));
  fs.writeFileSync(path.join(dir, 'claude.js'), STAND_IN);
  process.env.STAND_IN_FIX = path.join(pick('shared-quote').dir, 'solution', 'src', 'memo.js');
  const opts = { claude: [process.execPath, path.join(dir, 'claude.js')], maxUsd: 0.5, timeoutMin: 1, jobs: 2 };
  const jobs = ['shared-quote', 'pagination'].flatMap((n) => ARMS.map((arm) => ({ c: pick(n), arm, n: 1 })));
  const { results } = await runAll(jobs, opts, () => {});
  const by = (name, arm) => results.find((r) => r.case === name && r.arm === arm) || {};
  check('every run finished', results.length === 4 && results.every((r) => r.ok), results.map((r) => r.error));
  check('fix case: solved with the skill, not without', by('shared-quote', 'with').score === 1 && by('shared-quote', 'plain').score < 0.5, [by('shared-quote', 'with').score, by('shared-quote', 'plain').score]);
  check('review case: 2 of 4 planted bugs = 0.5', by('pagination', 'with').score === 0.5, by('pagination', 'with'));
  check('review case: a reported decoy costs a point', by('pagination', 'plain').score === 0 && by('pagination', 'plain').decoys[0] === 'rename', by('pagination', 'plain'));
  const rows = summarise(results);
  check('verdicts and cost are per skill', rows.every((r) => r.verdict === 'better with the skill' && r.with.usd === 0.02 && r.plain.usd === 0.01), rows);
  check('an answer without the JSON block scores 0', grade(pick('pagination'), '', 'looks good to me').score === 0);
  check('work folders are removed', !fs.readdirSync(os.tmpdir()).some((f) => f.startsWith('atelier-eval-') && fs.existsSync(path.join(os.tmpdir(), f, 'src', 'memo.js')) && Date.now() - fs.statSync(path.join(os.tmpdir(), f)).mtimeMs < 5000));
  const broken = await runAll(Array.from({ length: 6 }, (_, n) => ({ c: pick('pagination'), arm: 'plain', n })), Object.assign({}, opts, { claude: ['atelier-no-such-command'], jobs: 1 }), () => {});
  check('stops early when nothing works', broken.results.length === 2 && !!broken.stop, broken.results.length);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(rc === 0 ? 'eval-skills self-test: ALL PASS' : 'eval-skills self-test: FAIL');
  return rc;
}

// ---- main ----------------------------------------------------------------------------------------------------------
async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--self-test')) return selfTest();
  const val = (name, dflt) => { const i = argv.indexOf(name); return i !== -1 && argv[i + 1] !== undefined ? argv[i + 1] : dflt; };
  const known = ['--run', '--skill', '--case', '--repeat', '--max-usd', '--model', '--effort', '--jobs', '--out'];
  const unknown = argv.filter((a) => a.startsWith('--') && !known.includes(a));
  const num = (name, dflt) => { const n = Number(val(name, dflt)); if (!(n > 0)) unknown.push(`${name} needs a number above 0`); return n; };
  const opts = { claude: ['claude'], skill: val('--skill') && val('--skill').split(','), case: val('--case'), repeat: Math.ceil(num('--repeat', 3)), maxUsd: num('--max-usd', 1), model: val('--model'), effort: val('--effort'), jobs: Math.ceil(num('--jobs', 2)), timeoutMin: 20 };
  for (const [k, v] of [['--model', opts.model], ['--effort', opts.effort]]) if (v && !/^[\w.[\]-]+$/.test(v)) unknown.push(`${k} ${v}`);
  if (unknown.length) { console.error(`eval-skills: not understood: ${unknown.join(', ')}. See the top of scripts/eval-skills.js.`); return 2; }

  const cases = loadCases(opts);
  if (!cases.length) { console.error('eval-skills: no matching case in evals/'); return 2; }
  const bad = cases.flatMap(validate);
  if (bad.length) { bad.forEach((b) => console.error(b)); return 1; }
  const jobs = [];
  for (let n = 1; n <= opts.repeat; n++) for (const c of cases) for (const arm of ARMS) jobs.push({ c, arm, n });

  console.log(`${cases.length} case(s), ${opts.repeat} repeat(s), with and without the skill: ${jobs.length} runs of Claude Code.`);
  for (const c of cases) console.log(`  ${c.skill}/${c.name} (${c.kind})`);
  console.log(`Spending cap: $${opts.maxUsd} per run, so at most about $${(jobs.length * opts.maxUsd).toFixed(2)} at API prices. On a subscription it counts against your usage limits instead.`);
  if (!argv.includes('--run')) { console.log('Nothing was run. Add --run to start. For a cheap first look: --run --repeat 1 --skill diagnosing-bugs'); return 0; }

  const out = path.resolve(val('--out', path.join(ROOT, 'reports', 'evals', new Date().toISOString().replace(/[:.]/g, '-'))));
  fs.mkdirSync(out, { recursive: true });
  const all = [];
  const { results, stop } = await runAll(jobs, opts, (r) => {
    all.push(r);
    fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(all, null, 2)); // saved after every run
    console.log(`${r.ok ? r.score.toFixed(2) : 'FAIL'}  ${r.skill}/${r.case} ${r.arm} #${r.n}  $${r.usd.toFixed(3)} ${r.seconds}s${r.ok ? (r.missed.length ? `  missed: ${r.missed.join(', ')}` : '') : `  ${r.error}`}`);
  });
  if (stop) console.error(`\neval-skills: stopped early, no run has worked: ${stop}`);
  const rows = summarise(results);
  printSummary(rows, opts.repeat);
  fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(rows, null, 2));
  console.log(`Total: $${results.reduce((a, r) => a + r.usd, 0).toFixed(2)}. Answers and scores: ${out}`);
  return stop || results.some((r) => !r.ok) ? 1 : 0;
}

main().then((code) => { process.exitCode = code; });
