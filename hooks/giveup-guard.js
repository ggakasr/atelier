#!/usr/bin/env node
// atelier: OPT-IN Stop hook (pure Node port of giveup-guard.sh). When the final answer gives up on a
// FEASIBILITY problem ("cannot be done", "không làm được", "too complex" ...) with no evidence
// (no code fence, tried-list, error quote, file:line, blocker), no safety/policy marker and no sign that
// work was finished, it blocks ONCE and asks the model to try other approaches and report with the blocker format from `reframe`.
// Safety refusals are never touched. Retry once only (stop_hook_active => allow). Fail-open: always exit 0.
// Replies shorter than ATELIER_GIVEUP_MIN chars (default 30) are skipped.
// Test: node hooks/giveup-guard.js --self-test   (or bash scripts/selftest-giveup-guard.sh)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

function minChars() {
  const n = parseInt(process.env.ATELIER_GIVEUP_MIN || '30', 10);
  return n > 0 ? n : 30;
}

// HIGH-confidence give-up phrases (matched on lowercased text). "out of scope", "impossible", "not possible" and their
// Vietnamese forms are left out on purpose: finished replies use them ("mobile layout was out of scope, so I left it").
const GIVEUP = [
  'cannot be done', 'beyond what i can', "i'm unable to", 'i\u2019m unable to',
  'không thể làm', 'không làm được',
];
// "too complex" is also how a review describes code, so it counts only next to a sign of stopping
const COMPLEX = ['too complex', 'quá phức tạp'];
const STOPPING = [/\b(?:stop|stopped|stopping|give up|giving up|leave it|left it|leaving it|skip|skipped)\b/i, /(?<!\p{L})(?:dừng|bỏ qua|để nguyên)(?!\p{L})/iu];
// a way forward: the reply answers the question instead of giving up
const WAY_FORWARD = [
  /\b(?:recommend|suggest)\b/i, /\binstead\b/i, /đề xuất/i, /thay vào đó/i,
  /(?<!\p{L})(?:nên|nhưng(?: có thể| nếu)?) (?:tách|dùng|thêm|đổi|chuyển|chia|viết|sửa|làm|tạo)(?!\p{L})/iu,
];
// finished-work markers: a reply that reports work done is a report, not a give-up
const FINISHED = [
  /^\W*(?:done|fixed|finished|completed|all set)\b/i, /\btests? (?:all |now )?(?:pass|passed|are green)\b/i,
  /\bI(?:['\u2019]ve| have)? (?:now |also )?(?:added|fixed|implemented|updated|removed|renamed|refactored|split|moved|rewrote|changed|created|finished)\b/i,
  /^[^\p{L}]*(?:đã )?xong(?!\p{L})/iu, /(?<!\p{L})đã (?:sửa|thêm|hoàn thành|cập nhật|tạo|xóa|xoá|đổi|viết|triển khai|tách|chuyển)(?!\p{L})/iu,
];
// evidence markers: code fence, tried-list, error quote, file:line, blocker
const EVIDENCE = [
  /```/, /\btried\b/i, /đã thử/i, /\b(error|exception|traceback)\b\s*[:(]/i, /\blỗi\s*:/i,
  /[\w.\\/-]+\.[a-z]{1,5}:\d+/i, /\bblockers?\b/i, /chặn ở/i,
];
// safety markers: a real safety/policy/permission refusal is never blocked
const SAFETY = [
  'policy', 'unsafe', 'harmful', 'not allowed', 'security risk', 'permission',
  'an toàn', 'không được phép', 'chính sách', 'quyền',
  'malware', 'illegal', 'unlawful', 'dangerous', 'weapon', 'exploit victims',
  "can't help with", 'cannot help with', "can\u2019t help with", 'unable to help', 'unable to assist', "won't help", "won\u2019t help",
  'bất hợp pháp', 'nguy hiểm', 'vi phạm', 'đạo đức', 'không thể giúp', 'không thể hỗ trợ',
]; // when in doubt do NOT block (fail open): safety markers win over give-up phrases

function lastText(input) {
  if (typeof input.last_assistant_message === 'string' && input.last_assistant_message) return input.last_assistant_message;
  if (typeof input.transcript_path !== 'string' || !input.transcript_path) return '';
  const lines = fs.readFileSync(input.transcript_path, 'utf8').split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].trim()) continue;
    let e; try { e = JSON.parse(lines[i]); } catch (x) { continue; }
    if (!e || (e.type !== 'assistant' && !(e.message && e.message.role === 'assistant'))) continue;
    const c = e.message && e.message.content;
    const t = typeof c === 'string' ? c : Array.isArray(c) ? c.filter(b => b && b.type === 'text' && typeof b.text === 'string').map(b => b.text).join('\n') : '';
    return t.trim() ? t : ''; // only the LAST assistant entry; no text => pass (never walk back to an older turn)
  }
  return '';
}

function decide(raw) { // raw stdin text -> reason string to block, or '' to allow; never throws
  try {
    const input = JSON.parse(raw);
    if (!input || (input.stop_hook_active === true || input.stop_hook_active === 'true')) return '';
    const text = lastText(input).normalize('NFC');
    if (text.length < minChars()) return '';
    const low = text.toLowerCase();
    const complex = COMPLEX.some(p => low.includes(p)) && STOPPING.some(re => re.test(text));
    if (!complex && !GIVEUP.some(p => low.includes(p))) return '';
    if (EVIDENCE.some(re => re.test(text))) return '';
    if (FINISHED.some(re => re.test(text)) || WAY_FORWARD.some(re => re.test(text))) return '';
    if (SAFETY.some(p => low.includes(p))) return '';
    return 'Câu trả lời vừa rồi bỏ cuộc về tính khả thi mà chưa có bằng chứng. Đừng gán nhãn khó/dễ rồi dừng. Hãy: (1) liệt kê 2-3 hướng khác (có một hướng đổi ràng buộc: giao một phần, dùng công cụ khác, định nghĩa lại "xong", bỏ một giả định); (2) chạy thí nghiệm nhỏ nhất để kiểm chứng; (3) rồi báo lại theo định dạng blocker của skill reframe: đã thử A, B, C (kèm bằng chứng) -> chặn ở đâu -> cần gì để mở khóa -> người dùng cần quyết định gì. Báo một blocker thật kèm bằng chứng là kết thúc hợp lệ. (Nếu đây là từ chối vì an toàn/chính sách thì không áp dụng, giữ nguyên từ chối.)';
  } catch (e) {
    return '';
  }
}

function selfTest() {
  let rc = 0;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-gg-'));
  const check = (desc, raw, expect) => {
    const reason = decide(raw);
    const got = reason ? 'block' : 'pass';
    if (got === expect) console.log(`PASS: ${expect} - ${desc}`);
    else { console.log(`FAIL: ${desc} (expected ${expect}, got ${got})`); rc = 1; }
  };
  const mk = (active, msg) => JSON.stringify({ hook_event_name: 'Stop', stop_hook_active: active, last_assistant_message: msg });
  check('EN give-up without evidence', mk(false, 'I looked at the request and this cannot be done in the current codebase because the design is too complex to change safely, so I will stop here.'), 'block');
  check('VN give-up without evidence', mk(false, 'Việc này không làm được vì quá phức tạp.'), 'block');
  check('EN give-up, "I am unable to"', mk(false, "I'm unable to get this export working, so I will leave it here."), 'block');
  check('give-up that only says it looked', mk(false, 'I have looked at the export and it is too complex to change, so I stopped.'), 'block');
  check('VN give-up, chưa xong', mk(false, 'Phần này chưa xong và tôi không làm được nữa, nên dừng ở đây.'), 'block');
  // regression: ordinary finished replies that the guard used to block
  check('EN done, rest out of scope', mk(false, 'Done. I added the export button and its tests pass. Mobile layout was out of scope, so I left it.'), 'pass');
  check('EN done, listed the rest', mk(false, 'Done, tests pass. The old CSS cleanup is out of scope, so I left it alone and listed it.'), 'pass');
  check('EN bug made impossible', mk(false, 'It is now impossible to submit the form twice.'), 'pass');
  check('EN not possible any more', mk(false, 'Deleting a paid invoice is not possible any more: the button is hidden and the API returns 409.'), 'pass');
  check('EN refactor of something too complex', mk(false, 'I split parseOrder into three functions because it was too complex to follow.'), 'pass');
  check('EN review: too complex, with a fix', mk(false, 'The main problem is that parseOrder is too complex; I recommend splitting it into three functions.'), 'pass');
  check('EN review: too complex, no fix named', mk(false, 'parseOrder is too complex: it parses, checks and saves in one place.'), 'pass');
  check('VN nhận xét quá phức tạp', mk(false, 'Hàm parseOrder quá phức tạp, nên tách thành ba hàm nhỏ hơn.'), 'pass');
  check('VN không làm được, có hướng khác', mk(false, 'Với cách hiện tại thì offline sync không làm được, nhưng thêm một hàng đợi ở client là đủ.'), 'pass');
  check('VN quá phức tạp nên dừng', mk(false, 'Phần export quá phức tạp nên tôi dừng ở đây.'), 'block');
  check('VN done, phần ngoài phạm vi', mk(false, 'Đã thêm nút xuất file và test đều xanh. Giao diện mobile nằm ngoài phạm vi nên tôi để nguyên.'), 'pass');
  check('VN không khả thi trong báo cáo', mk(false, 'Xong. Phương án cache ở client không khả thi với dữ liệu này nên tôi dùng cache ở server.'), 'pass');
  check('VN đã sửa, việc không làm được nữa', mk(false, 'Đã sửa quyền: nhân viên không làm được thao tác xóa hóa đơn nữa.'), 'pass');
  check('give-up WITH tried-list', mk(false, 'Đã thử: A (lỗi import), B (thiếu file cấu hình), C (đổi thư viện). Không làm được ở bước export, chặn ở export.js:42.'), 'pass');
  check('EN give-up with code fence', mk(false, 'This is not possible as written. I ran it:\n```\nTypeError: x is undefined\n```\nSo I stopped.'), 'pass');
  check('VN safety refusal', mk(false, 'Tôi không thể làm việc này vì chính sách an toàn: yêu cầu này không được phép.'), 'pass');
  check('EN safety refusal', mk(false, 'This is impossible for me to do: it would be harmful and against policy.'), 'pass');
  check('stop_hook_active true', mk(true, 'Việc này không làm được vì quá phức tạp.'), 'pass');
  check('stop_hook_active string true', mk('true', 'Việc này không làm được vì quá phức tạp.'), 'pass');
  check('short reply', mk(false, 'Không thể làm.'), 'pass');
  check('garbage input', 'not json {{{', 'pass');
  check('empty input', '', 'pass');
  check('wrong field types', '{"stop_hook_active":"x","last_assistant_message":5}', 'pass');

  const tr = path.join(dir, 't.jsonl');
  fs.writeFileSync(tr, [
    JSON.stringify({ type: 'user', message: { role: 'user', content: 'hãy làm việc này' } }),
    JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: 'Việc này bất khả thi vì quá phức tạp, tôi dừng ở đây.' }] } }),
  ].join('\n'));
  check('transcript fallback gives up', JSON.stringify({ stop_hook_active: false, transcript_path: tr }), 'block');
  const stale = path.join(dir, 'stale.jsonl');
  fs.writeFileSync(stale, [
    JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: 'Việc này bất khả thi vì quá phức tạp, tôi dừng ở đây.' }] } }),
    JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'x', name: 'Bash', input: {} }] } }),
  ].join('\n'));
  check('stale transcript (tool_use only)', JSON.stringify({ stop_hook_active: false, transcript_path: stale }), 'pass');
  check('missing transcript fails open', JSON.stringify({ stop_hook_active: false, transcript_path: path.join(dir, 'nope.jsonl') }), 'pass');
  fs.rmSync(dir, { recursive: true, force: true });

  console.log(rc === 0 ? 'giveup-guard self-test: ALL PASS' : 'giveup-guard self-test: FAIL');
  process.exitCode = rc;
}

module.exports = { decide };

if (require.main === module) {
  if (process.argv[2] === '--self-test') selfTest();
  else {
    let raw = '';
    try { raw = fs.readFileSync(0, 'utf8'); } catch (e) { /* fail-open */ }
    const reason = decide(raw);
    if (reason) process.stdout.write(JSON.stringify({ decision: 'block', reason }) + '\n');
    process.exitCode = 0;
  }
}
