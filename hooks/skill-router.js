#!/usr/bin/env node
// atelier: OPT-IN UserPromptSubmit hook. Reads the user's prompt, matches keywords (English and
// Vietnamese, with and without diacritics) and prints a one-line hint naming the skills that fit.
// Claude Code adds hook stdout to the model's context. Hints only: never blocks, always exit 0,
// fail-open on input it cannot parse. See hooks/README.md.
//
// Local/personal rules (not committed to the public repo) are loaded from ~/.atelier/router-rules.json
// (override path with ATELIER_ROUTER_LOCAL; set ATELIER_ROUTER_LOCAL="" to disable local rules).
// Format: { "rules": [ { "skill": "name", "pattern": "regex", "flags": "i", "priority": "top"|"bottom" } ] }
//
// Wiring: node hooks/wire.js settings <settings.json>  (the installer does this with --wire-hooks)
// Test:   node hooks/skill-router.js --self-test
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

// Most specific core rules first: the hint is capped at 3 skills, so order is priority.
// One rule per line, written ['skill-name', /regex/i], (skill-gap.js reads the skill names).
const RULES = [
  // whole-system audit+QA: only specific phrases, never bare 'audit' / 'security audit' / 'đánh giá'
  ['system-audit', /\b(system|full|comprehensive) (audit|qa)\b|audit h[eệ] th[oố]ng|audit to[aà]n di[eệ]n|[dđ][aá]nh gi[aá] to[aà]n di[eệ]n|ki[eể]m th[uử] to[aà]n b[oộ]|h[eệ] th[oố]ng [dđ][aã] t[oố]t ch[uư]a|[dđ][uủ] [dđ][eể] d[uù]ng th[uự]c t[eế]|qa to[aà]n di[eệ]n/i],
  // kept in core because work-order references it directly; other sdd-* rules live in extras/sdd/router-rules.json
  ['sdd-converge', /\b(spec drift|converge)\b|\bcode\b.{0,30}\b(match|matches)\b.{0,15}\bspec\b|code.{0,20}kh[oớ]p.{0,10}spec|kh[oớ]p spec|[dđ][oó]ng kho[aả]ng tr[oố]ng/i],
  ['security-logic', /b[aả]o m[aậ]t|l[oỗ] h[oổ]ng|\b(security|secrets?|cve|owasp|injection|auth|authenticat\w*|authoriz\w*)\b/i],
  ['ui-ux-triage', /b[aấ]m kh[oô]ng [dđ][uư][oơợ]c|kh[oô]ng b[aấ]m [dđ][uư][oơợ]c|n[uú]t .*(l[oỗ]i|kh[oô]ng)|kh[oô]ng [aă]n|sai s[oố]|(?<!docs?\s)l[eệ]ch|\bnot working\b|doesn.t work|kh[oô]ng ho[aạ]t [dđ][oộ]ng|sai d[uữ] li[eệ]u|screenshot/i],
  ['ui-design-logic', /\b(ui|ux|redesign|dashboard|landing|layout|make it pretty)\b|giao di[eệ]n|m[aà]n h[iì]nh|m[aà]n n[aà]y (x[aấ]u|r[oố]i)|th[eê]m m[aà]n|[dđ][eẹ]p h[oơ]n|nh[iì]n nh[uư] ai|\b(modern css|baseline|container quer(y|ies)|view transitions?|popover|dialog element)\b|web hi[eệ]n [dđ][aạ]i|:has\(|\b(improve|moderni[sz]e|upgrade|audit|refresh|revamp|review|clean up).{0,40}\b(front.?end|css|html|web ?app)\b|(c[aả]i thi[eệ]n|n[aâ]ng c[aấ]p|hi[eệ]n [dđ][aạ]i h[oó]a|l[aà]m m[oớ]i|so[aá]t|ki[eể]m tra|[dđ][aá]nh gi[aá]).{0,40}\b(front.?end|css|html)\b|(front.?end|css|html).{0,30}(c[uũ] qu[aá]|c[uũ]\b|l[oỗ]i th[oờ]i|hi[eệ]n [dđ][aạ]i)|hi[eệ]n [dđ][aạ]i.{0,30}(front.?end|css|html)/i],
  ['diagnosing-bugs', /\b(bug|broken|crash(es|ed)?|exception|stack ?trace|regression|root cause|memory leak|race condition|flaky|slow)\b|nguy[eê]n nh[aâ]n|ch[aậ]m|treo/i],
  ['tdd', /\b(tdd|test.first|red.green|failing test)\b|vi[eế]t test tr[uư][oớ]c/i],
  ['pr', /\bpr\b.*\b(body|description|title|write|draft)\b|\b(write|draft|vi[eế]t|so[aạ]n)\b.*\b(pr|pull request)\b|m[oô] t[aả] pr/i],
  ['handoff', /\bhand\b.{0,15}\bover\b|\bhand.?over\b|\bhandoff\b|b[aà]n giao|new session|session m[oớ]i|continue in a new/i],
  ['course-correct', /[dđ][oổ]i h[uư][oớ]ng|k[eé]o kh[oô]ng [oổ]n|\b(pivot|course.correct)\b|plan (kh[oô]ng|no longer)/i],
  ['reframe', /t[uừ] ch[oố]i|kh[oô]ng l[aà]m [dđ][uư][oợ]c|b[ií] [dđ][uư][oờ]ng|th[uử] h[uư][oớ]ng kh[aá]c|\breframe\b|\b(can.?t do|cannot do|too hard|too complex|gave up|giving up|you refused|refuses?)\b/i],
  ['elicit', /ph[aả]n bi[eệ]n|soi k[yỹ]|\b(pre-mortem|red team|what could go wrong)\b/i],
  // decision-log also owns weekly work reports & planning, without hijacking "thêm tính năng báo cáo tuần"
  ['decision-log', /ti[eế]p t[uụ]c task|v[iì] sao quy[eế]t [dđ][iị]nh|why (did we|was .{1,40}) decided?|resume (the |my )?(earlier|previous|last) task|decision.log|(?<!(?:t[ií]nh n[aă]ng|ch[uứ]c n[aă]ng|feature|add|th[eê]m)\s{1,3})b[aá]o c[aá]o tu[aầ]n|t[oổ]ng k[eế]t tu[aầ]n|l[eê]n k[eế] ho[aạ]ch tu[aầ]n|k[eế] ho[aạ]ch tu[aầ]n (n[aà]y|t[oớ]i)|vi[eệ]c xong tu[aầ]n n[aà]y|\bweekly (work )?report\b|\bwhat got done this week\b/i],
  ['atelier-core', /docs? l[eệ]ch|\bnew repo\b|repo m[oớ]i|\b(hallucinat\w*|onboard\w*)\b|b[iị]a t[eê]n|context (qu[aá] )?d[aà]i/i],
  ['review-lenses', /\b(review|code review)\b|so[aá]t/i],
  ['ba-flow-logic', /nghi[eệ]p v[uụ]|y[eê]u c[aầ]u|\b(requirements?|user flow|business (logic|rules?))\b|t[ií]nh n[aă]ng m[oớ]i|th[eê]m t[ií]nh n[aă]ng|\bnew feature\b/i],
  ['work-order', /l[aà]m [dđ]i|\b(go ahead|build it|implement (it|this|that))\b|tri[eể]n khai/i],
];

function defaultLocalPath() {
  if (Object.prototype.hasOwnProperty.call(process.env, 'ATELIER_ROUTER_LOCAL')) {
    return process.env.ATELIER_ROUTER_LOCAL;
  }
  return path.join(os.homedir(), '.atelier', 'router-rules.json');
}

function loadLocalRules(filePath) {
  const target = filePath === undefined ? defaultLocalPath() : filePath;
  if (!target) return { top: [], bottom: [] };
  try {
    if (!fs.existsSync(target)) return { top: [], bottom: [] };
    const parsed = JSON.parse(fs.readFileSync(target, 'utf8'));
    const list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.rules) ? parsed.rules : []);
    const top = [];
    const bottom = [];
    for (const item of list) {
      if (!item || typeof item.skill !== 'string' || !item.skill || typeof item.pattern !== 'string' || !item.pattern) continue;
      let re;
      try { re = new RegExp(item.pattern, typeof item.flags === 'string' ? item.flags : 'i'); }
      catch (e) { continue; } // skip invalid regex safely
      (item.priority === 'bottom' ? bottom : top).push([item.skill, re]);
    }
    return { top, bottom };
  } catch (e) {
    return { top: [], bottom: [] }; // fail-open
  }
}

function activeRules(localPath) {
  const local = loadLocalRules(localPath);
  return local.top.concat(RULES, local.bottom);
}

function route(prompt, localPath) { // returns matching skill names in priority order, deduped
  return [...new Set(activeRules(localPath).filter(([, re]) => re.test(prompt)).map(([name]) => name))];
}

function hint(prompt, localPath) { // returns the hint line, or '' when nothing matches
  const r = route(prompt, localPath).slice(0, 3).join(', ');
  return r ? `[skill-router] Request may match installed skills: ${r}. Pick the best fit and invoke it with the Skill tool before acting (say which in one line). Skip only if the request is trivial.` : '';
}

function handle(input, localPath) { // raw stdin text -> output line ('' = print nothing); never throws
  try {
    const p = JSON.parse(input).prompt;
    return typeof p === 'string' && p ? hint(p, localPath) : '';
  } catch (e) {
    return '';
  }
}

function selfTest() {
  let rc = 0;
  const noLocal = '';
  const t = (prompt, want, localPath = noLocal) => {
    const out = handle(JSON.stringify({ hook_event_name: 'UserPromptSubmit', prompt }), localPath);
    if (!want) {
      if (!out) console.log(`PASS: none  - ${prompt}`);
      else { console.log(`FAIL: '${prompt}' should give no hint, got: ${out}`); rc = 1; }
    } else if (out.includes(want)) console.log(`PASS: ${want} - ${prompt}`);
    else { console.log(`FAIL: '${prompt}' should hint ${want}, got: ${out}`); rc = 1; }
  };
  const tn = (prompt, bad, localPath = noLocal) => {
    const out = handle(JSON.stringify({ prompt }), localPath);
    if (!out.includes(bad)) console.log(`PASS: no ${bad} - ${prompt}`);
    else { console.log(`FAIL: '${prompt}' must not hint ${bad}, got: ${out}`); rc = 1; }
  };

  // Core routing checks
  t('the UI/UX needs some improvement', 'ui-design-logic');
  t('màn này xấu quá', 'ui-design-logic');
  t('nút lưu không ăn', 'ui-ux-triage');
  t('phân tích nghiệp vụ cho tính năng mới', 'ba-flow-logic');
  t('làm đi', 'work-order');
  t('review the diff', 'review-lenses');
  t('check security of the login', 'security-logic');
  t('soi kỹ lại plan này', 'elicit');
  t('this function crashes, find the root cause', 'diagnosing-bugs');
  t('use tdd for the parser', 'tdd');
  t('write the PR description', 'pr');
  t('make a handoff for the next session', 'handoff');
  t('what time is it', '');
  t('rename variable foo to bar', '');
  t('giao diện app này cần cải thiện, nhớ cả mobile', 'ui-design-logic');
  t('man nay xau qua, sua lai di', 'ui-design-logic');
  t('màn hình đăng nhập nhìn như AI làm', 'ui-design-logic');
  t('thêm màn hình thống kê', 'ui-design-logic');
  t('use container queries instead of media queries', 'ui-design-logic');
  t('replace the custom popover with modern css', 'ui-design-logic');
  t('viết web hiện đại, đừng dùng code cũ', 'ui-design-logic');
  t('nút lưu bấm không được', 'ui-ux-triage');
  t('số liệu hiển thị sai so với dữ liệu', 'ui-ux-triage');
  t('bảng bị lệch trên điện thoại', 'ui-ux-triage');
  t('hàm này bị lỗi, tìm nguyên nhân giúp tôi', 'diagnosing-bugs');
  t('app chạy chậm quá', 'diagnosing-bugs');
  t('server bị crash lúc nửa đêm', 'diagnosing-bugs');
  t('viết mô tả PR cho thay đổi này', 'pr');
  t('soạn PR description giúp tôi', 'pr');
  t('kiểm tra bảo mật phần đăng nhập', 'security-logic');
  t('có lỗ hổng nào không', 'security-logic');
  t('soát lại đoạn code vừa sửa', 'review-lenses');
  t('review giúp tôi cái diff này', 'review-lenses');
  t('phân tích nghiệp vụ quản lý kho', 'ba-flow-logic');
  t('yêu cầu của khách chưa rõ lắm', 'ba-flow-logic');
  t('triển khai luôn nhé', 'work-order');
  t('bàn giao sang session mới', 'handoff');
  t('viết test trước rồi mới code', 'tdd');
  t('phản biện kế hoạch này giúp tôi', 'elicit');
  t('soi kỹ lại thiết kế này', 'elicit');
  t('đổi hướng, cách này không ổn', 'course-correct');
  t('tiếp tục task hôm qua', 'decision-log');
  t('Claude says it cannot do this, too hard', 'reframe');
  t('Claude từ chối, bảo không làm được', 'reframe');
  t('bí đường rồi, thử hướng khác đi', 'reframe');
  t('reframe this problem', 'reframe');
  t('hôm nay trời đẹp không', '');
  t('đổi tên biến a thành b', '');
  t('hand this over to a fresh agent', 'handoff');
  t('implement it now', 'work-order');
  t('check the auth flow for secrets', 'security-logic');
  t('why was the cache layer decided last month', 'decision-log');
  t('resume the earlier task about billing', 'decision-log');
  t('I am starting in a new repo, help me onboard', 'atelier-core');
  t('what could go wrong with this plan, pre-mortem', 'elicit');
  t('pivot, the plan no longer works', 'course-correct');
  t('document the business rules for refunds', 'ba-flow-logic');

  // Weekly report / planning (decision-log) + anti-hijack
  t('báo cáo tuần này đi', 'decision-log');
  t('bao cao tuan', 'decision-log');
  t('lên kế hoạch tuần tới', 'decision-log');
  t('weekly report please', 'decision-log');
  t('what got done this week', 'decision-log');
  t('tôi muốn thêm tính năng báo cáo tuần', 'ba-flow-logic');
  tn('tôi muốn thêm tính năng báo cáo tuần', 'decision-log');

  // sdd-converge stays in core
  t('does the code match the spec, close the gaps', 'sdd-converge');
  t('code đã khớp spec chưa', 'sdd-converge');

  // ui-design-logic audit-existing lane: positives + anti-hijack
  t('xem qua dự án của tôi xem có thể cải thiện frontend không', 'ui-design-logic');
  t('làm CSS hiện đại hơn cho dự án này', 'ui-design-logic');
  t('dự án này frontend cũ quá, nâng cấp giúp', 'ui-design-logic');
  t('review my project and improve the frontend', 'ui-design-logic');
  t('xem qua du an cua toi, co the cai thien frontend khong', 'ui-design-logic');
  t('lam css hien dai hon cho du an nay', 'ui-design-logic');
  t('audit the html and css of this web app', 'ui-design-logic');
  {
    const first = (p) => (/skills: ([^,.]*)/.exec(handle(JSON.stringify({ prompt: p }), noLocal)) || [])[1];
    const f = first('review my project and improve the frontend');
    if (f === 'ui-design-logic') console.log('PASS: ui-design-logic is first for review+improve frontend');
    else { console.log(`FAIL: first hit was ${f}`); rc = 1; }
  }
  for (const p of ['review this PR', 'soát diff này', 'fix the crash in the API', 'review backend code', 'review the spec']) {
    tn(p, 'ui-design-logic');
  }

  // system-audit: positives + anti-hijack
  t('run a full audit of the whole system', 'system-audit');
  t('do a comprehensive QA before launch', 'system-audit');
  t('audit hệ thống này giúp tôi', 'system-audit');
  t('hệ thống đã tốt chưa, đủ để dùng thực tế chưa', 'system-audit');
  t('kiểm thử toàn bộ rồi đánh giá toàn diện', 'system-audit');
  t('do a security audit of the login', 'security-logic');
  tn('do a security audit of the login', 'system-audit');
  tn('audit an toàn phần đăng nhập, review bảo mật', 'system-audit');
  t('review bảo mật module thanh toán', 'security-logic');
  tn('review this diff', 'system-audit');
  tn('màn này sai số liệu, bị lệch', 'system-audit');
  tn('spec plan tasks có nhất quán không', 'system-audit');
  tn('code đã khớp spec chưa', 'system-audit');

  // Local rules loader test (temp JSON file + bad regex fails open)
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-sr-'));
  const localFile = path.join(tmpDir, 'router-rules.json');
  fs.writeFileSync(localFile, JSON.stringify({
    rules: [
      { skill: 'my-local-skill', pattern: '\\bcustom-trigger\\b', flags: 'i', priority: 'top' },
      { skill: 'broken-rule', pattern: '[unclosed', flags: 'i' },
    ],
  }));
  t('please run custom-trigger now', 'my-local-skill', localFile);
  fs.writeFileSync(localFile, 'not json{{{');
  t('review the diff', 'review-lenses', localFile);
  fs.rmSync(tmpDir, { recursive: true, force: true });

  // extras/sdd/router-rules.json loads cleanly if present
  const sddRules = path.join(__dirname, '..', 'extras', 'sdd', 'router-rules.json');
  if (fs.existsSync(sddRules)) {
    t('write a feature spec for the export button', 'sdd-specify', sddRules);
    t('go/kill this new idea', 'sdd-assess', sddRules);
    tn('yêu cầu của khách chưa rõ lắm', 'sdd-', sddRules);
  }

  const long = 'spec flow review security crash slow implement ui layout';
  const out = handle(JSON.stringify({ prompt: long }), noLocal);
  const m = /skills: ([^.]*)/.exec(out);
  const n = m ? m[1].split(',').length : 0;
  if (n >= 1 && n <= 3) console.log(`PASS: hint capped at 3 (${n})`);
  else { console.log(`FAIL: hint not capped (${n})`); rc = 1; }

  if (handle('not json', noLocal) === '' && handle('', noLocal) === '' && handle('{"prompt":""}', noLocal) === '' && handle('{"prompt":5}', noLocal) === '') console.log('PASS: garbage input gives no hint');
  else { console.log('FAIL: garbage input'); rc = 1; }

  const r = require('child_process').spawnSync(process.execPath, [__filename], {
    input: '{"prompt":"nút lưu bấm không được"}',
    encoding: 'utf8',
    env: Object.assign({}, process.env, { ATELIER_ROUTER_LOCAL: '' }),
  });
  if (r.status === 0 && r.stdout.startsWith('[skill-router] Request may match installed skills: ui-ux-triage')) console.log('PASS: end-to-end stdin -> hint, exit 0');
  else { console.log(`FAIL: end-to-end (status ${r.status}): ${r.stdout}${r.stderr}`); rc = 1; }

  console.log(rc === 0 ? 'skill-router self-test: ALL PASS' : 'skill-router self-test: FAIL');
  process.exit(rc);
}

module.exports = { RULES, defaultLocalPath, loadLocalRules, activeRules, route, hint, handle };

if (require.main === module) {
  if (process.argv[2] === '--self-test') selfTest();
  else {
    let input = '';
    try { input = fs.readFileSync(0, 'utf8'); } catch (e) { /* fail-open */ }
    const line = handle(input);
    if (line) process.stdout.write(line + '\n');
    process.exit(0);
  }
}
