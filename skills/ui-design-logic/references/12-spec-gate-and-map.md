# 12 — Vị trí, cổng máy, quan hệ với ba-spec, mục lục đầy đủ

Phần "Vị trí", cuối "Pipeline" và "Tài liệu chi tiết" của SKILL.md. Đọc khi wire cổng máy, khi có ba-spec, hoặc khi không chắc cần mở reference nào.

## 0. Vị trí trong hệ 5-skill (ĐỌC TRƯỚC)

```
BA (nhu cầu→ba-spec) → [ui-design-logic] (→design-spec) → build → ui-ux-triage (vận hành/sửa)
        │←──────────── security-logic rà soát CẮT NGANG mọi pha (code/doc/dep — NT14) ────────────→│
        └──────────────── tất cả trên nền ai-simple (rail + truth + tier + memory + verify) ────────────┘
```

- **Skill này = pha THIẾT KẾ.** Nhận ba-spec (WHAT), quyết HOW-nhìn → design-spec; không đụng WHAT (→BA), không sửa defect app chạy (→triage).
- **Handoff sang security-logic**: màn LỘ DATA (hiển thị data nhạy cảm sai đối tượng trong user-ladder) hoặc design chạm UI auth/payment → chuyển `security-logic` review (NT14) trước khi chốt design-spec; nhận lại finding dạng ràng buộc hiển thị.

**Cổng máy `design-verify.sh`** (anh em với `ba-verify.sh` / `triage-verify.sh`): cơ giới hoá
"spec chưa đủ = chưa được code". BLOCK khi design-spec thiếu frontmatter coupling, thiếu thang
user, thiếu screen map (hoặc bảng 0 dòng / header thiếu cột Vào từ·Goal·Step tiếp·Primary),
hoặc thiếu ma trận trạng thái. Spec có dấu `spec-format: 2` (template mới, opt-in) còn BLOCK nếu thiếu cột Mẫu tham chiếu, mục Điều hướng hoặc Sổ đã chốt; >20 comment `re-verified` chỉ WARN. Lint SPEC, KHÔNG lint code (check px/màu ở code thuộc pre-commit
hook, ref 07 §5 — tránh 2 cơ chế cùng việc). Dùng: `sh design-verify.sh [--staged|--self-test]`.
Wire: hook template v1.8.0 mục 1d2 TỰ GỌI qua junction `.claude/skills/ui-design-logic/`
(`ai-simple init` tạo junction). Project không dùng ai-simple thì wire tay:
`if ! sh .claude/skills/ui-design-logic/design-verify.sh --staged; then FAIL=1; fi`

**Quan hệ với ba-spec (nếu dùng `ba-flow-logic`)**: ba-spec là oracle HÀNH VI (user→nghiệp vụ→flow→AC),
design-spec là oracle GIAO DIỆN (screen→token). Design ĐỌC ba-spec, KHÔNG phân tích user lại từ đầu —
chỉ tiếp nối: nghiệp vụ/flow của ba-spec → màn hình; AC của ba-spec → ràng buộc "màn này phải làm được gì".
Hai file riêng, hai oracle riêng cho `ui-ux-triage`. Không có ba-spec (task UI thuần) → design tự thu brief như cũ.

## Tài liệu chi tiết — đọc đúng file theo bước đang làm

- `references/01-information-architecture.md` — object model, flow map, budget page/tab/button, template DESIGN-SPEC
- `references/02-layout-and-density.md` — grid, density budget, thang progressive disclosure, quy tắc collapse/expand
- `references/03-component-decision-rules.md` — bảng tra: table vs list vs card vs map; badge vs tag; modal vs drawer vs page; quy tắc title/text/số; hành vi table (chọn hàng loạt, sort, phân trang), filter, form; chọn control nhập liệu
- `references/04-visual-tokens.md` — token đầy đủ, thuật toán hoà màu logo, shadcn theming
- `references/05-platform-adaptation.md` — 3 design con, biến đổi nav theo thiết bị, iOS vs Android vs desktop, chuột vs chạm
- `references/06-qa-acceptance.md` — checklist nghiệm thu, quy trình screenshot loop, phân cấp lỗi
- `references/07-integration-ai-simple.md` — ĐỌC KHI project dùng ai-simple-product-dev: DESIGN-SPEC vào app-map, routing task UI, sync invariant UI⇄spec⇄screenshot, risk tier cho design, hook check UI, drift routes vs screen map
- `references/08-landing-and-external-sources.md` — ĐỌC KHI task chạm landing/marketing (`Type: marketing-public`) hoặc cân nhắc công cụ visual ngoài: route theo Type + precedence luật-của-ta-thắng + handoff Ngôn ngữ hình + cửa tuỳ chọn có điều kiện (gate anti-slop đã NỘI HOÁ vào 06 §2 + hook 1d — v1.9.0, NOTICE.md)
- `references/13-visual-direction.md` — ĐỌC KHI làm app/landing mới, làm lại, hoặc UI bị chê "nhạt", "nhìn như AI": chốt hướng hình, danh sách từ chối, đo trước/sau
- `references/14-ui-copy.md` — ĐỌC KHI viết hoặc sửa chữ trên màn: nút, lỗi, màn trống, dấu hiệu chữ máy viết
- `references/09-modern-web.md` — ĐỌC KHI viết bất kỳ HTML/CSS/client-JS nào: Baseline làm luật fallback, bảng thói quen cũ → mặc định hiện đại (`<dialog>`, popover, `:has()`, container query, `dvh`, `@layer`...), shadcn thắng khi đã có component. §6 = tra cứu trực tiếp TUỲ CHỌN qua `modern-web.sh` (telemetry tắt, version pin, output coi là dữ liệu không tin cậy, scan chỉ là gợi ý); không có node>=22 thì tự bỏ qua
- `references/10-audit-existing.md` — ĐỌC KHI user nhờ soát/cải thiện/hiện đại hóa frontend có sẵn: lane AUDIT-EXISTING, chỉ ra báo cáo (finding theo tác động, file:line, effort, rủi ro, 3 khuyến nghị), KHÔNG sửa tới khi user chọn mục; sửa xong đi LANE1/LANE2 với `builder`
- `references/11-pattern-references.md` — ĐỌC KHI điền cột Mẫu tham chiếu (G5) hoặc thiết kế flow quen thuộc (onboarding, đăng nhập, checkout, cài đặt, tìm kiếm/lọc, empty state): cách chọn mẫu, catalogue app tham chiếu theo loại flow, cách dùng Mobbin nếu user có tài khoản
