#!/usr/bin/env node
// Routing accuracy & anti-hijack evaluation suite for hooks/skill-router.js.
// Uses ATELIER_ROUTER_LOCAL="" semantics so results are deterministic across machines.
// Usage: node scripts/eval-router.js
'use strict';
const path = require('path');
const { route } = require(path.join(__dirname, '..', 'hooks', 'skill-router.js'));

const CASES = [
  // [prompt, expectedFirstOrAny, forbiddenList, mode: 'first'|'any'|'none']
  ['màn này xấu quá, làm lại giao diện giúp', 'ui-design-logic', ['ui-ux-triage'], 'first'],
  ['cải thiện frontend và CSS hiện đại hơn', 'ui-design-logic', ['review-lenses'], 'first'],
  ['review my project and improve the frontend', 'ui-design-logic', [], 'first'],
  ['nút lưu bấm không được, số liệu bị lệch', 'ui-ux-triage', ['ui-design-logic'], 'first'],
  ['app bị crash, tìm nguyên nhân gốc', 'diagnosing-bugs', ['ui-ux-triage'], 'any'],
  ['review this diff', 'review-lenses', ['ui-design-logic', 'system-audit'], 'first'],
  ['soát PR này giúp tôi', 'review-lenses', ['ui-design-logic', 'system-audit'], 'first'],
  ['check security of login and auth tokens', 'security-logic', ['system-audit'], 'first'],
  ['run a security audit on payment flow', 'security-logic', ['system-audit'], 'first'],
  ['run a full system audit before launch', 'system-audit', [], 'first'],
  ['kiểm thử toàn bộ và đánh giá toàn diện hệ thống', 'system-audit', [], 'first'],
  ['phân tích nghiệp vụ tính năng hoàn tiền', 'ba-flow-logic', ['sdd-'], 'any'],
  ['tôi muốn thêm tính năng báo cáo tuần', 'ba-flow-logic', ['decision-log'], 'any'],
  ['báo cáo tuần này', 'decision-log', ['ba-flow-logic'], 'first'],
  ['bao cao tuan', 'decision-log', [], 'first'],
  ['lên kế hoạch tuần tới', 'decision-log', [], 'first'],
  ['weekly report', 'decision-log', [], 'first'],
  ['what got done this week', 'decision-log', [], 'first'],
  ['tiếp tục task hôm qua', 'decision-log', [], 'first'],
  ['code đã khớp spec chưa', 'sdd-converge', ['system-audit'], 'first'],
  ['does the code match the spec', 'sdd-converge', ['system-audit'], 'first'],
  ['làm đi', 'work-order', [], 'first'],
  ['build it now', 'work-order', [], 'first'],
  ['bàn giao sang session mới', 'handoff', [], 'first'],
  ['viết mô tả PR', 'pr', [], 'first'],
  ['viết test trước rồi code', 'tdd', [], 'first'],
  ['đổi hướng, cách này không ổn', 'course-correct', [], 'first'],
  ['phản biện kế hoạch này', 'elicit', [], 'first'],
  ['bí đường rồi, thử hướng khác', 'reframe', [], 'first'],
  ['docs lệch code ở repo mới', 'atelier-core', [], 'first'],
  // Should stay quiet
  ['rename variable foo to bar', '', [], 'none'],
  ['hôm nay trời đẹp không', '', [], 'none'],
  ['what time is it', '', [], 'none'],
];

let failed = 0;
for (const [prompt, expect, forbidden, mode] of CASES) {
  const got = route(prompt, '').slice(0, 3);
  let ok = true;
  if (mode === 'none') ok = got.length === 0;
  else if (mode === 'first') ok = got[0] === expect;
  else if (mode === 'any') ok = got.includes(expect);
  for (const bad of forbidden) {
    if (got.some(s => s === bad || (bad.endsWith('-') && s.startsWith(bad)))) ok = false;
  }
  if (!ok) {
    failed++;
    console.log(`FAIL [${mode}] "${prompt}" -> got ${JSON.stringify(got)} (want=${expect}, forbid=${JSON.stringify(forbidden)})`);
  }
}

const passed = CASES.length - failed;
console.log(`eval-router: ${passed}/${CASES.length} PASS`);
process.exit(failed === 0 ? 0 : 1);
