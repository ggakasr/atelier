#!/usr/bin/env node
// Measures the "AI look" of UI code across a folder: gradients, default purple, glass, heavy shadows, emoji, stray hex
// colours, and how many different sizes, radii, shadows and weights are in use. Compare the numbers before and after a redesign.
//
//   node ui-fingerprint.js [folder] [--json]      |      node ui-fingerprint.js --self-test
//
// A report, not a gate: it exits 0 whatever it finds (2 = bad arguments). It only reads files. The patterns are
// text matches on .tsx/.jsx/.vue/.svelte/.html, mostly Tailwind classes, and 0 does not mean good. Plain CSS (.css/.scss/.less files and
// <style> blocks) is counted apart; values set through var(--…) and the `font:` shorthand are not.
// Limits come from references/04-visual-tokens.md. Adapted from ai-simple v1.42.0 lib/ui-fingerprint.js (MIT, see NOTICE.md).
'use strict';
const fs = require('fs');
const path = require('path');

const SKIP = /^(node_modules|\.git|dist|build|out|\.next|\.nuxt|android|ios|_generated|coverage|test-reports|\.vercel)$/; // plus vendor/ at the root
const UI_EXT = /\.(tsx|jsx|vue|svelte|html)$/;
const CSS_EXT = /(?<!\.min)\.(css|scss|less)$/;
const NOT_UI = /\.(test|spec|stories)\./;
// Số GIÁ TRỊ KHÁC NHAU đang dùng, càng ít càng nhất quán. Mốc theo 04: 8 bậc chữ (§3), 4 bo góc = control, card, modal,
// pill (§4), 2 mức bóng = card, overlay (§4), 3 độ đậm 400/500/600 (§3), 0 khoảng cách tự đặt (§5).
const VARIETY = [
  ['coChu', /\btext-(?:xs|sm|base|lg|[2-9]?xl|\[[\d.]+(?:px|rem)\])(?![-\w])/g, 8, 'cỡ chữ'],
  ['boGoc', /(?<![-\w])rounded(?:-(?:[trblse]|tl|tr|bl|br|ss|se|es|ee))?-(?:none|xs|sm|md|lg|xl|2xl|3xl|4xl|full|\[[^\]]+\])(?![-\w])|(?<=["'`][^"'`=;<>\n]*(?<![-\w]))rounded(?![-\w:=(])/g, 4, 'bo góc'],
  ['noiKhoi', /(?<![-\w])shadow-(?:2xs|xs|sm|md|lg|xl|2xl|inner|\[[^\]]+\])(?![-\w])|(?<=["'`][^"'`=;<>\n]*(?<![-\w]))shadow(?![-\w:=(])/g, 2, 'kiểu nổi khối'],
  ['doDam', /\bfont-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)(?![-\w])/g, 3, 'độ đậm'],
  ['khoangTuDat', /(?<![-\w])-?(?:p[xytblrse]?|m[xytblrse]?|gap(?:-[xy])?|space-[xy])-\[(?!env\(|var\()[^\]]+\]/g, 0, 'khoảng cách tự đặt ngoài thang'],
];
// CSS thuần: thuộc tính → [khoá, mốc ở 04, tên]. Màu không có mốc vì gồm cả nơi khai token.
const CSS_VARIETY = [['font-size', 8, 'cỡ chữ'], ['border-radius', 4, 'bo góc'], ['box-shadow', 2, 'kiểu nổi khối'], ['font-weight', 3, 'độ đậm'], ['mau', null, 'màu viết thẳng']];
const NEUTRAL = new Set(['slate', 'gray', 'zinc', 'neutral', 'stone']);
const FAMILY = /(?<![-\w])(?:bg|text|border(?:-[trblxyse])?|ring|from|to|via|fill|stroke|shadow|divide|outline|decoration|accent|caret|placeholder)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/g;

// Mỗi mẫu: [khoá, regex, luật gốc]. Đếm số lần xuất hiện / 1000 dòng code UI.
const PATTERNS = [
  ['gradient-nen', /bg-gradient-to-|bg-linear-|\bbg-(?:radial|conic)(?!\w)|(?:linear|radial|conic)-gradient\(/g, 'gradient trang trí vô cớ — 06 §2'],
  ['gradient-chu', /text-transparent/g, 'gradient trên chữ, không đo được contrast — 04 §1'],
  ['ho-tim', /(?<![-\w])(?:bg|text|border(?:-[trblxyse])?|ring|from|to|via|fill|stroke|shadow|divide|outline|decoration|accent|caret|placeholder)-(?:purple|violet|indigo|fuchsia)-\d{2,3}\b/g, 'họ tím/chàm mặc định của công cụ sinh UI — chỉ hợp lệ khi là accent đã chốt'],
  ['bo-goc-lon', /(?<![-\w])rounded(?:-(?:[trblse]|tl|tr|bl|br|ss|se|es|ee))?-(?:2xl|3xl|4xl)\b/g, 'bo góc từ 16px, chỉ hợp cho modal/sheet — 04 §4'],
  ['bong-nang', /(?<![-\w])shadow-(?:xl|2xl)\b/g, 'bóng nặng hơn mức overlay shadow-lg — 04 §4'],
  ['kinh-mo', /\bbackdrop-blur/g, 'kính mờ trang trí — 04 §6'],
  ['phong-khi-re', /\bhover:scale-/g, 'phóng to khi rê chuột: chuyển động phải có nghĩa — 04 §6'],
  ['emoji', /(?![©®™\u2190-\u21FF])\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*/gu, 'emoji làm icon/trang trí — 04 §3'],
  ['mau-roi', /-\[[^\]\s]*#[0-9a-fA-F]{3,8}[^\]\s]*\]|style=\{\{[^}]*#[0-9a-fA-F]{3,8}|style="[^"]*(?<!url\()#[0-9a-fA-F]{3,8}\b/g, 'màu hex rời ngoài token — 07 §5'],
];

function cssValues(text, sets) {
  const t = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/url\([^)]*\)/g, '');
  for (const m of t.matchAll(/([-\w]+)\s*:\s*([^;{}]+)(?=[;}])/g)) {
    const v = m[2].replace(/!important/, '').trim().toLowerCase().replace(/\s+/g, ' ');
    for (const c of v.match(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab)a?\([^()]*\)/g) || []) sets.mau.add(c);
    if (sets[m[1]] && !/var\(|^(?:inherit|initial|unset|revert|none|0)$/.test(v)) sets[m[1]].add({ normal: '400', bold: '700' }[v] || v);
  }
}

function walk(dir, out, skipped, top = true) {
  let ents;
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { skipped.push(dir); return out; }
  for (const e of ents) {
    if (SKIP.test(e.name) || (top && e.name === 'vendor')) continue;
    const p = path.join(dir, e.name);
    if (e.isSymbolicLink()) skipped.push(p); else if (e.isDirectory()) walk(p, out, skipped, false); else out.push(p);
  }
  return out;
}

function measure(root) {
  const skipped = []; // liên kết và thứ không đọc được: báo ra để số 0 không bị hiểu nhầm là sạch
  const files = walk(root, [], skipped);
  const ui = files.filter((f) => UI_EXT.test(f) && !NOT_UI.test(path.basename(f)));
  const counts = Object.fromEntries(PATTERNS.map(([k]) => [k, 0]));
  const fam = new Set();
  const vari = Object.fromEntries(VARIETY.map(([k]) => [k, new Set()]));
  const css = files.filter((f) => CSS_EXT.test(f));
  const cssSets = Object.fromEntries(CSS_VARIETY.map(([k]) => [k, new Set()]));
  for (const f of css) { try { cssValues(fs.readFileSync(f, 'utf8'), cssSets); } catch { skipped.push(f); } }
  let loc = 0;
  for (const f of ui) {
    let t; try { t = fs.readFileSync(f, 'utf8'); } catch { skipped.push(f); continue; }
    loc += t.split('\n').length;
    for (const m of t.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) cssValues(m[1], cssSets);
    for (const [k, re] of PATTERNS) counts[k] += (t.match(re) || []).length;
    for (const m of t.matchAll(FAMILY)) fam.add(m[1]);
    for (const [k, re] of VARIETY) for (const m of t.match(re) || []) vari[k].add(m);
  }
  const neutral = [...fam].filter((x) => NEUTRAL.has(x)).sort();
  const chroma = [...fam].filter((x) => !NEUTRAL.has(x)).sort();
  const per = (n) => (loc ? +(1000 * n / loc).toFixed(2) : 0);
  return {
    root, uiFiles: ui.length, cssFiles: css.length, loc, skipped,
    neutralFamilies: neutral, chromaFamilies: chroma,
    perKloc: Object.fromEntries(PATTERNS.map(([k]) => [k, per(counts[k])])),
    counts,
    variety: Object.fromEntries(VARIETY.map(([k]) => [k, [...vari[k]].sort()])),
    cssVariety: Object.fromEntries(CSS_VARIETY.map(([k]) => [k, [...cssSets[k]].sort()])),
  };
}

function cssReport(m) {
  if (!CSS_VARIETY.some(([k]) => m.cssVariety[k].length)) return [];
  return [`  CSS thuần, ${m.cssFiles} file và khối <style> (số giá trị khác nhau / mốc ở 04):`, ...CSS_VARIETY.map(([k, max, name]) => {
    const v = m.cssVariety[k];
    return `    ${name.padEnd(31)} ${String(v.length).padStart(3)}${max ? ` / ${max}${v.length > max ? '  vượt' : ''}` : ''}${v.length && v.length <= 12 ? '  — ' + v.join(' · ') : ''}`;
  })];
}

function report(m) {
  const L = [];
  L.push(`── ui-fingerprint ${m.root}`);
  if (m.skipped.length) L.push(`  KHÔNG đọc ${m.skipped.length} mục (liên kết hoặc lỗi đọc): ${m.skipped.slice(0, 3).join(', ')}${m.skipped.length > 3 ? '…' : ''}`);
  if (m.uiFiles === 0) { L.push('  không thấy file giao diện (.tsx/.jsx/.vue/.svelte/.html) — bỏ qua', ...cssReport(m)); return L.join('\n'); }
  L.push(`  ${m.uiFiles} file giao diện · ${m.loc} dòng`);
  // Luật 04 §1: 1 neutral ramp + 1 accent + 4 màu semantic (+ 1 palette riêng nếu có chart nhiều series).
  L.push(`  họ màu neutral: ${m.neutralFamilies.length} (luật: 1)${m.neutralFamilies.length ? ' — ' + m.neutralFamilies.join(', ') : ''}`);
  L.push(`  họ màu có sắc: ${m.chromaFamilies.length} (luật: 1 accent + 4 semantic = 5, chưa tính palette chart)${m.chromaFamilies.length ? ' — ' + m.chromaFamilies.join(', ') : ''}`);
  L.push('  độ phức tạp (số giá trị khác nhau đang dùng / mốc ở 04):');
  for (const [k, , max, name] of VARIETY) {
    const v = (m.variety && m.variety[k]) || [];
    L.push(`    ${name.padEnd(31)} ${String(v.length).padStart(3)} / ${max}${v.length > max ? '  vượt' : ''}${v.length && v.length <= 12 ? '  — ' + v.join(' ') : ''}`);
  }
  L.push(...cssReport(m));
  L.push('  mẫu / 1000 dòng (0 là sạch):');
  for (const [k, , rule] of PATTERNS) if (m.counts[k]) L.push(`    ${k.padEnd(13)} ${String(m.perKloc[k]).padStart(6)}  (${m.counts[k]} chỗ) — ${rule}`);
  if (PATTERNS.every(([k]) => !m.counts[k])) L.push('    (không mẫu nào xuất hiện)');
  L.push('  Báo cáo, không phải cổng: họ màu đặt qua token CSS (var(--…)) không được đếm ở đây — repo dùng token thuần ra 0 họ là ĐÚNG.');
  return L.join('\n');
}

function selfTest() {
  const os = require('os');
  let rc = 0;
  const ok = (n, c) => { console.log(`${c ? 'PASS' : 'FAIL'}: ${n}`); if (!c) rc = 1; };
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'uifp-'));
  const w = (rel, c) => { const p = path.join(d, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c); };
  // repo không có UI → không đếm gì, không throw
  let m = measure(d);
  ok('repo không có file giao diện → 0 file, báo "bỏ qua" (chống-oan repo backend)', m.uiFiles === 0 && /bỏ qua/.test(report(m)));
  // UI sạch dùng token thuần → mọi số 0 (chống-oan quan trọng nhất)
  w('src/Clean.tsx', '<button type="button" className="bg-primary text-foreground rounded-md shadow-sm">Lưu</button>\n');
  m = measure(d);
  ok('UI dùng token thuần → 0 họ màu, 0 mẫu (không bắt oan)', m.chromaFamilies.length === 0 && m.neutralFamilies.length === 0 && PATTERNS.every(([k]) => m.counts[k] === 0));
  // UI kiểu AI mặc định
  w('src/Slop.tsx', '<div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-3xl shadow-2xl backdrop-blur hover:scale-105">\n<h1 className="text-transparent bg-clip-text">✨ Xin chào</h1>\n<p className="text-gray-500 text-slate-400 text-[#ff0000]">x</p>\n</div>\n');
  m = measure(d);
  ok('đếm đúng: gradient nền + chữ, họ tím, bo góc, bóng, kính mờ, phóng, emoji, màu rời',
    m.counts['gradient-nen'] === 1 && m.counts['gradient-chu'] === 1 && m.counts['ho-tim'] === 2 && m.counts['bo-goc-lon'] === 1
    && m.counts['bong-nang'] === 1 && m.counts['kinh-mo'] === 1 && m.counts['phong-khi-re'] === 1 && m.counts['emoji'] === 1 && m.counts['mau-roi'] === 1);
  ok('đếm họ màu: 2 neutral (gray, slate) + 2 có sắc (indigo, purple)', m.neutralFamilies.join() === 'gray,slate' && m.chromaFamilies.join() === 'indigo,purple');
  // thư mục bị bỏ qua + file test
  w('node_modules/x/Bad.tsx', '<div className="from-purple-500 rounded-3xl" />\n');
  w('src/Slop.test.tsx', '<div className="from-pink-500" />\n');
  const m2 = measure(d);
  ok('bỏ qua node_modules và file *.test.* (số không đổi)', m2.counts['ho-tim'] === 2 && !m2.chromaFamilies.includes('pink'));
  ok('đếm độ phức tạp: bắt bo góc rounded-3xl, nổi khối shadow-2xl; không đếm cỡ chữ không có', m2.variety.boGoc.includes('rounded-3xl') && m2.variety.noiKhoi.includes('shadow-2xl') && m2.variety.coChu.length === 0);
  w('v4/New.tsx', '<div className="bg-linear-to-r from-sky-500 to-sky-700 shadow-lg rounded-xs" />\n');
  const m3 = measure(path.join(d, 'v4'));
  ok('Tailwind v4: đếm bg-linear-to-*; shadow-lg của overlay không bị tính là bóng nặng', m3.counts['gradient-nen'] === 1 && m3.counts['bong-nang'] === 0 && m3.variety.boGoc.join() === 'rounded-xs');
  w('app.test.local/vendor/Edge.vue', `<template><p style="color:#ff0000" class="border-l-violet-500 rounded-t-3xl drop-shadow-lg scroll-mt-[80px] pb-[env(safe-area-inset-bottom)] ps-[13px]">👍🏽 👨‍💻 ⚡ ©</p></template>\n<script>const rounded = Math.round(x); // shadow\n</script>\n`);
  const m4 = measure(path.join(d, 'app.test.local'));
  ok('vendor/ ở gốc bị bỏ qua', m4.uiFiles === 0);
  const m5 = measure(path.join(d, 'app.test.local', 'vendor'));
  ok('ca biên: thư mục tên *.test.*, hex trong style, viền và bo góc một cạnh, emoji ghép; không đếm chữ thường, drop-shadow, scroll-mt, env()',
    m5.uiFiles === 1 && m5.counts['mau-roi'] === 1 && m5.counts['ho-tim'] === 1 && m5.counts['bo-goc-lon'] === 1 && m5.counts['emoji'] === 3
    && m5.variety.boGoc.join() === 'rounded-t-3xl' && m5.variety.noiKhoi.length === 0 && m5.variety.khoangTuDat.join() === 'ps-[13px]');
  w('css/a.css', '/* font-size: 99px; */\n#add:hover { font-size: 14px; font-weight: bold; color: #FFF; background: url(#abc) }\n@media (min-width: 600px) { a { font-size: 14px; font-weight: 700; font-size: var(--x); border-radius: 0; box-shadow: 0 1px 2px rgba(0,0,0,.2) } }\n');
  w('css/b.min.css', 'a{font-size:77px}');
  w('css/c.html', '<style>p { font-size: 1rem }</style><p>font-size: 55px;</p>');
  const m6 = measure(path.join(d, 'css'));
  ok('CSS thuần: đếm file .css và <style>; bỏ chú thích, selector, url(), var(), .min.css; bold = 700',
    m6.cssFiles === 1 && m6.cssVariety['font-size'].join() === '14px,1rem' && m6.cssVariety['font-weight'].join() === '700'
    && m6.cssVariety['border-radius'].length === 0 && m6.cssVariety['box-shadow'].length === 1 && m6.cssVariety.mau.join() === '#fff,rgba(0,0,0,.2)' && /CSS thuần/.test(report(m6)));
  ok('báo cáo không in BLOCK/WARN (là báo cáo thuần)', !/BLOCK|WARN/.test(report(m2)));
  fs.rmSync(d, { recursive: true, force: true });
  console.log(rc ? 'ui-fingerprint self-test: CÓ FAIL' : 'ui-fingerprint self-test: ALL PASS');
  process.exit(rc);
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const dirs = argv.filter((a) => !a.startsWith('-'));
  if (dirs.length > 1 || argv.some((a) => a.startsWith('-') && a !== '--json')) { console.error('usage: node ui-fingerprint.js [folder] [--json] | --self-test'); process.exit(2); }
  const dir = dirs[0] || '.';
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) { console.error(`ui-fingerprint: không phải thư mục: ${dir}`); process.exit(2); }
  const m = measure(dir);
  console.log(argv.includes('--json') ? JSON.stringify(m, null, 1) : report(m));
  process.exit(0);
}

module.exports = { measure, report, main };
if (require.main === module) main(process.argv.slice(2));
