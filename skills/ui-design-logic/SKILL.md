---
name: ui-design-logic
description: "Top-down user-centred UI/UX design: produces a design-spec (screen map, state matrix, IA/density budget, components), builds the UI, ends with screenshot QA. Use when designing, building, improving or auditing the look of any web/app/game UI, e.g. 'make it pretty', 'thêm màn hình', 'màn này xấu/rối', 'audit giao diện', redesign keeping function. Not for running-app defects (ui-ux-triage), fuzzy business needs (ba-flow-logic), tiny text edits; screens with sensitive data or auth/payment need security-logic first."
---

# UI Design Logic

> **Atelier notes** (English, added by atelier)
> - **Who runs it.** The main session works directly by default. Use a subagent only when it helps (`atelier-core` §2): a wide survey, repeated screenshots or browser measuring, or a fresh-eyes screenshot QA. For new screens and LANE2/LANE3 changes, `architect` (opus, high) can write the design-spec and `builder` (sonnet, medium) build from it; screenshot QA: `reviewer` (sonnet, medium).
> - **Mapping to atelier.** The Vietnamese text is upstream ai-simple, kept as written. "ai-simple", `ai-simple-product-dev`, `#NN` / `NTNN` / "nguyên tắc NN" and `methodology/NN` mean the `atelier-core` skill and its `methodology/` folder. Not shipped (optional upstream tooling): the Node CLI (`npx ai-simple ...`), the large pre-commit hook template (items `1d`/`1e`/`1f`), `evals/`, and principles 09, 10 and 13.
> - **Related atelier skills.** `work-order`, `review-lenses`, `decision-log`, `course-correct`, `elicit`.
> - **Machine gate (opt-in).** `design-verify.sh` and `ui-lane.sh` are read-only POSIX scripts. Atelier never runs them for you. Wire them into a project pre-commit hook only if you want them.
> - **Moved text.** The full rules are in [references/00-rules.md](references/00-rules.md): read it before step 1.

Design là chuỗi quyết định từ trên xuống: ai dùng → để làm gì → màn nào → component nào → trông ra sao → thiết bị nào → nghiệm thu bằng mắt. Pha THIẾT KẾ: nhận ba-spec (WHAT), quyết HOW-nhìn; đổi WHAT → `ba-flow-logic`, defect app đang chạy → `ui-ux-triage`, màn lộ data hoặc chạm auth/payment → `security-logic` trước khi chốt design-spec.

## 0b. Tám lỗi gốc của UI — kiểm TRƯỚC khi vẽ [INV] (ai-simple v1.26 G1/G3/G4/G5/G10–G13)

Phần lớn công sửa UI thật không đến từ màu hay token mà từ 8 thói quen này; kiểm chúng trước các luật bên dưới.

- **G1 Không persona tưởng tượng**: cỡ chữ/nút/mật độ theo mặc định nền tảng (M3/HIG). CẤM luật "chữ to cho người lớn tuổi, tay ướt" nếu không có `[chủ dự án]` chốt; muốn hỗ trợ thì làm tuỳ chọn trong Cài đặt.
- **G3 Mỗi phần tử truy được nguồn**: nút, tab, chip lọc, số đếm, badge, dòng chữ, hộp hỏi đều chỉ ra được 1 AC, 1 câu chủ dự án hoặc 1 nhu cầu điều hướng bắt buộc; không thì không vẽ. Mặc định: tab/chip không kèm số đếm, feed không bộ lọc, không dòng giải thích.
- **G4 Tự làm thay vì bắt user làm**: suy được thì tự suy (cho sửa); tải được thì tự tải; đảo ngược được thì làm luôn kèm Undo, không hộp xác nhận. Chỉ hỏi khi không đảo ngược được.
- **G5 Chép MẪU QUEN, không chế tương tác**: mỗi màn trong Screen map khai **Mẫu tham chiếu** (app user mở hằng ngày + chép gì; tìm mẫu theo `references/11-pattern-references.md`); lệch mẫu phải có lý do. Trước khi tạo màn/component mới, `grep` route và component để tái dùng.
- **G10 Chỉ đổi ĐÚNG thứ được yêu cầu**: "sắp xếp lại" thì không đổi viền, mật độ, menu. Mockup tham khảo: tách ý chính (user nói thành lời) khỏi minh hoạ, chỉ làm ý chính. Đổi lớn: lát mỏng + screenshot trước.
- **G11 Không lộ ruột hệ thống**: không id, uuid, enum, mã lỗi, tên bảng, `[object Object]`, `undefined`, `NaN`. Enum qua 1 bảng nhãn, lỗi qua 1 hàm thông báo chung; sửa ở hàm chung, không vá từng màn.
- **G12 Mỗi con số/màu/khuyến nghị khai "đọc xong user LÀM gì"**: không có dữ liệu chống lưng thì không hiện; không % hay điểm giả chính xác; xếp hạng/đỏ chỉ khi có ngưỡng chủ dự án chốt, mặc định màu trung tính.
- **G13 Đường về bắt buộc**: design-spec có bảng **Điều hướng** (Back làm gì + đường về gốc). Back đóng lớp trên cùng trước và giữ chữ đang gõ; màn đầu không có Back; hành động phá huỷ có Undo hoặc xác nhận.
- **Sổ đã chốt**: mỗi lần chủ dự án sửa UI ("bỏ X", "đừng Y") ghi 1 dòng vào `## Sổ đã chốt` của design-spec (ngày, lời nguyên văn, luật, thứ canh); đọc sổ trước khi đụng vùng đó. Spec ghi TRẠNG THÁI HIỆN TẠI, lịch sử để git, không tường `re-verified`.

## Pipeline 7 bước — BẮT BUỘC theo thứ tự, không nhảy cóc

```
0. Sự thật      → ĐỌC: Sổ đã chốt (design-spec + ba-spec), lời chủ dự án (chat/memory/thân commit vùng này), màn + component ĐANG CÓ (tái dùng trước, G5), ba-spec nếu app-map có (do ba-flow-logic sinh): user-ladder seed từ §User registry, flow/screen từ §Flows, AC làm ràng buộc hành vi, Từ vựng + Từ điển đại lượng → KHÔNG hỏi lại user/job. KHÔNG có ba-spec → tự thu brief: ai dùng, làm gì, platform, logo/brand; mọi khẳng định về user gắn nguồn, `[GIẢ ĐỊNH]` không thành luật (G1)
1. IA + hành vi → THANG USER (loại × 3 câu — TIẾP NỐI từ ba-spec nếu có, không dựng lại) → object model, flow map, screen map + BUDGET, entry/step-tiếp/trạng thái/action→expectation → viết DESIGN-SPEC.md
2. Layout       → grid, density budget từng màn hình, quy tắc collapse/expand
3. Components   → tra decision table: component nào, text viết sao (14)
4. Hướng + token → đổi hình lớn: DỪNG cho user chọn hướng hình bằng ảnh (13 §2) trước; rồi màu (hoà logo), font, spacing — stack khoá React+Tailwind+shadcn
5. Platforms    → desktop/tablet/mobile = 3 design con; iOS theo HIG, Android theo Material
6. QA loop      → chạy preview, screenshot từng màn hình ở 3 kích thước, check, sửa, lặp. Trước khi báo xong soi từng screenshot theo §0b: phần tử nào không truy được nguồn (G3)? chỗ nào bắt user làm việc máy làm được (G4)? lộ id/enum/mã lỗi (G11)? Back đóng lớp trên cùng và giữ chữ đang gõ (G13)? có đổi gì ngoài yêu cầu (G10)?
```

**Đợt mới, đọc lại**: mỗi yêu cầu mới về hình ("vẫn xấu", "làm hết đi") chạy lại từ bước 0, dù skill đã nạp trước đó.

**DESIGN-SPEC.md là chốt chặn**: chưa có spec (bước 1) thì CHƯA được viết code UI.
Spec nhỏ cho task nhỏ — thêm 1 màn hình thì spec là 10 dòng, nhưng phải có,
vì nó ép trả lời "màn hình này tồn tại để user làm gì" trước khi vẽ.

Cổng máy `design-verify.sh`, quan hệ với ba-spec: [references/12-spec-gate-and-map.md](references/12-spec-gate-and-map.md).

## Quy tắc — 3 mức, xử theo nhãn (hội đồng 2026-08-13: hết trộn invariant với gu với stack)

Mỗi quy tắc mang đúng 1 nhãn. Vi phạm xử THEO NHÃN, không theo cảm giác:

- **[INV]** — bất biến usability/cấu trúc. Vi phạm là bug, BLOCK, không ngoại lệ.
- **[DEF]** — mặc định có căn cứ. Làm khác ĐƯỢC, nhưng phải có dòng trong design-spec mục
  `## Ngoại lệ đã duyệt` (template 01 §7) với lý do **AUDIENCE** hoặc **KỸ THUẬT**
  ("user thích/thấy gớm" không phải lý do — gu cấp project sống ở mục Anti-references của spec).
  Không có dòng ngoại lệ = vi phạm.
- **[STACK]** — convention của stack đã chọn. Chỉ áp khi project dùng stack đó.

**[INV] phải luôn nhớ** (đủ câu chữ, mọi [DEF] và nguồn: [references/00-rules.md](references/00-rules.md)):

- 1 màn = 1 nhiệm vụ chính = 1 primary button; khai vào từ đâu → muốn gì → step tiếp (nổi bật nhất). Tối đa 1 nudge.
- Có thang user, không "user chung chung". Đủ trạng thái: chưa login / role / trống / đang tải / lỗi / dữ liệu cực đoan. Mỗi action có "user kỳ vọng thấy gì ngay sau đó".
- Bottom tabs / top nav ≤ 5 mục. Label ngang hàng cùng số dòng, cùng cỡ từ. Số liệu format theo locale.
- Hover không bao giờ là cách duy nhất. Touch target ≥ 44pt / 48dp. Giữ focus ring. Thứ bấm được là `<button>`/`<a>`.
- Contrast ≥ 4.5:1 (chữ lớn ≥ 3:1), kiểm cả dark mode.

## Reference — đọc đúng file theo bước đang làm

- Bước 1: `references/00-rules.md`, `references/01-information-architecture.md` (kèm template DESIGN-SPEC), `references/11-pattern-references.md` (mẫu tham chiếu)
- Bước 2–5: `references/02-layout-and-density.md` · `references/03-component-decision-rules.md` · `references/04-visual-tokens.md` · `references/05-platform-adaptation.md`
- Bước 4, 6: `references/13-visual-direction.md` (hướng hình, mặt AI mặc định, đo bằng `ui-fingerprint.js`) · Viết chữ trên màn: `references/14-ui-copy.md`
- Bước 6: `references/06-qa-acceptance.md`
- Viết HTML/CSS/client-JS: `references/09-modern-web.md` · Landing: `references/08-landing-and-external-sources.md`
- Soát/hiện đại hoá frontend có sẵn (chỉ báo cáo, KHÔNG sửa tới khi user chọn): `references/10-audit-existing.md` · Project dùng ai-simple: `references/07-integration-ai-simple.md`

**[STACK]** Mặc định React + Tailwind + shadcn/ui; component chuẩn BẮT BUỘC dùng shadcn. Chi tiết: 00.
