#!/usr/bin/env node
// atelier: OPT-IN Stop hook (pure Node port of giveup-guard.sh). When the final answer gives up on a
// FEASIBILITY problem ("cannot be done", "không làm được", "too complex" ...) with no evidence
// (no code fence, tried-list, error quote, file:line, blocker) and no safety/policy marker, it blocks
// ONCE and asks the model to try other approaches and report with the blocker format from `reframe`.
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

// HIGH-confidence give-up phrases (matched on lowercased text)
const GIVEUP = [
  'cannot be done', 'not possible', 'impossible', 'out of scope', 'too complex', 'beyond what i can', "i'm unable to", 'i\u2019m unable to',
  'không thể làm', 'không làm được', 'bất khả thi', 'quá phức tạp', 'ngoài phạm vi', 'không khả thi',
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
    if (!GIVEUP.some(p => low.includes(p))) return '';
    if (EVIDENCE.some(re => re.test(text))) return '';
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
