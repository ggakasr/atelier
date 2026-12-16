---
name: ui-design-logic
description: "Top-down user-centred UI/UX design: produces a design-spec (screen map, state matrix, IA/density budget, components), builds the UI, ends with screenshot QA. Use when designing or building any web/app UI, e.g. 'make it pretty', 'thêm màn hình', 'màn này xấu/rối', redesign keeping function. Not for running-app defects (ui-ux-triage), fuzzy business needs (ba-flow-logic), tiny text edits; screens with sensitive data or auth/payment need security-logic first."
---

# UI Design Logic

> **Atelier notes** (English, added by atelier)
> - **Foreman rule (threshold, see global rules).** Small UI edits and a quick look are done directly. Wide surveys, repeated screenshots or browser measuring, and QA go to an apprentice that returns a short report; the main session talks to the user, routes and decides.
> - **Who runs it.** New screens and LANE2/LANE3 changes: `architect` (opus, high) writes or updates the design-spec, then `builder` (sonnet, medium) builds from it. LANE1 small tweaks: `builder` (sonnet, low to medium) directly. Screenshot QA: `reviewer` (sonnet, medium).
> - **Mapping to atelier.** The Vietnamese text below is upstream ai-simple, kept as written. Mentions of "ai-simple", `ai-simple-product-dev`, `#NN` / `NTNN` / "nguyên tắc NN" and `methodology/NN` mean the `atelier-core` skill and its `methodology/` folder. Not shipped in atelier (treat as optional upstream tooling): the Node CLI (`npx ai-simple ...`, `ai-simple init/parallel/doctor`), the large pre-commit hook template (items `1d`/`1e`/`1f`), `evals/`, and principles 09, 10 and 13.
> - **Related atelier skills.** Hand a finished spec to `work-order`; review diffs with `review-lenses`; log decisions in `decision-log`; when reality breaks the plan use `course-correct`; pressure-test any artifact with `elicit`.
> - **Machine gate (opt-in).** `design-verify.sh` and `ui-lane.sh` are read-only POSIX scripts. Atelier never runs them for you. Wire them into a project pre-commit hook only if you want them.

## Triết lý

Design KHÔNG phải trang trí. Design là **chuỗi quyết định có logic, đi từ trên xuống**:

```
Ai dùng → họ đến để làm gì → cần bao nhiêu màn hình/flow
→ mỗi màn hình chứa gì (density budget) → dùng component nào (decision table)
→ trông ra sao (tokens, hoà màu logo) → chạy trên thiết bị nào (3 design con)
→ nghiệm thu bằng mắt (screenshot QA loop)
```

Cái đẹp là **hệ quả** của tính nhất quán + mật độ đúng + quyết định có lý do.
Cái xấu "lệch lệch khó tả" đến từ quyết định tuỳ hứng: title lúc dài lúc ngắn,
badge dùng bừa, popup vô tội vạ, logo chỏi màu. Skill này diệt sự tuỳ hứng.

## 0. Vị trí trong hệ 5-skill (ĐỌC TRƯỚC)

```
BA (nhu cầu→ba-spec) → [ui-design-logic] (→design-spec) → build → ui-ux-triage (vận hành/sửa)
        │←──────────── security-logic rà soát CẮT NGANG mọi pha (code/doc/dep — NT14) ────────────→│
        └──────────────── tất cả trên nền ai-simple (rail + truth + tier + memory + verify) ────────────┘
```

- **Skill này = pha THIẾT KẾ.** Nhận ba-spec (WHAT), quyết HOW-nhìn → design-spec; không đụng WHAT (→BA), không sửa defect app chạy (→triage).
- **Handoff sang security-logic**: màn LỘ DATA (hiển thị data nhạy cảm sai đối tượng trong user-ladder) hoặc design chạm UI auth/payment → chuyển `security-logic` review (NT14) trước khi chốt design-spec; nhận lại finding dạng ràng buộc hiển thị.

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

## Khi nào kích hoạt

- User yêu cầu build/design bất kỳ UI nào (web, app, dashboard, landing, form, report)
- User chê UI hiện tại "xấu", "rối", "không đồng nhất", "chỏi" → diagnose bằng checklist 06
- Thêm màn hình/feature vào app đã có → đọc DESIGN-SPEC.md hiện có trước, tuân theo budget
- User đưa logo/brand color → chạy quy trình hoà màu (04)
- Landing/marketing page (`Type: marketing-public`), UI bị chê "nhìn như AI", user đưa
  screenshot/URL tham khảo → đọc 08 (route theo Type; gate anti-slop đã nội hoá trong 06 §2 +
  hook 1d; màn `product` thì công cụ visual ngoài KHÔNG được đụng, xử lý bằng 06 §3)

## Pipeline 7 bước — BẮT BUỘC theo thứ tự, không nhảy cóc

```
0. Sự thật      → ĐỌC: Sổ đã chốt (design-spec + ba-spec), lời chủ dự án (chat/memory/thân commit vùng này), màn + component ĐANG CÓ (tái dùng trước, G5), ba-spec nếu app-map có (do ba-flow-logic sinh): user-ladder seed từ §User registry, flow/screen từ §Flows, AC làm ràng buộc hành vi, Từ vựng + Từ điển đại lượng → KHÔNG hỏi lại user/job. KHÔNG có ba-spec → tự thu brief: ai dùng, làm gì, platform, logo/brand; mọi khẳng định về user gắn nguồn, `[GIẢ ĐỊNH]` không thành luật (G1)
1. IA + hành vi → THANG USER (loại × 3 câu — TIẾP NỐI từ ba-spec nếu có, không dựng lại) → object model, flow map, screen map + BUDGET, entry/step-tiếp/trạng thái/action→expectation → viết DESIGN-SPEC.md
2. Layout       → grid, density budget từng màn hình, quy tắc collapse/expand
3. Components   → tra decision table: component nào, text viết sao
4. Tokens       → màu (hoà logo), font, spacing — stack khoá React+Tailwind+shadcn
5. Platforms    → desktop/tablet/mobile = 3 design con; iOS theo HIG, Android theo Material
6. QA loop      → chạy preview, screenshot từng màn hình ở 3 kích thước, check, sửa, lặp. Trước khi báo xong soi từng screenshot theo §0b: phần tử nào không truy được nguồn (G3)? chỗ nào bắt user làm việc máy làm được (G4)? lộ id/enum/mã lỗi (G11)? Back đóng lớp trên cùng và giữ chữ đang gõ (G13)? có đổi gì ngoài yêu cầu (G10)?
```

**DESIGN-SPEC.md là chốt chặn**: chưa có spec (bước 1) thì CHƯA được viết code UI.
Spec nhỏ cho task nhỏ — thêm 1 màn hình thì spec là 10 dòng, nhưng phải có,
vì nó ép trả lời "màn hình này tồn tại để user làm gì" trước khi vẽ.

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

## Quy tắc — 3 mức, xử theo nhãn (hội đồng 2026-08-13: hết trộn invariant với gu với stack)

Mỗi quy tắc mang đúng 1 nhãn. Vi phạm xử THEO NHÃN, không theo cảm giác:

- **[INV]** — bất biến usability/cấu trúc. Vi phạm là bug, BLOCK, không ngoại lệ.
- **[DEF]** — mặc định có căn cứ. Làm khác ĐƯỢC, nhưng phải có dòng trong design-spec mục
  `## Ngoại lệ đã duyệt` (template 01 §7) với lý do **AUDIENCE** hoặc **KỸ THUẬT**
  ("user thích/thấy gớm" không phải lý do — gu cấp project sống ở mục Anti-references của spec).
  Không có dòng ngoại lệ = vi phạm.
- **[STACK]** — convention của stack đã chọn. Chỉ áp khi project dùng stack đó.

**Kiến trúc & hành vi:**
- [INV] 1 màn hình = 1 nhiệm vụ chính = đúng 1 primary button
- [INV] Không design cho "user chung chung": spec khai báo **thang user** (public / mới / quen / power × role/tier), mỗi loại trả lời đủ 3 câu — *muốn thấy gì / sản phẩm truyền tải gì / thúc đẩy action tiếp theo gì*. Màn hình phục vụ ≥ 2 loại → có biến thể, cấm bản "trung bình cộng"
- [INV] Mỗi màn hình tối đa 1 nudge thăng cấp (upsell/mời đăng ký); cái USER CẦN luôn đứng trước cái SẢN PHẨM MUỐN
- [DEF] Phân bố info khi màn phục vụ ≥ 2 loại user: dùng công thức trọng số 0–3 của 01 §1b làm **công cụ tư duy** sinh biến thể — không phải gate; gate đo được là density budget (02 §1) và checklist 06
- [INV] Mỗi màn hình khai báo trong spec: **vào từ đâu → muốn gì → step tiếp theo mong muốn** — và step tiếp theo đó phải là element nổi bật nhất màn hình
- [INV] Màn hình chưa định nghĩa đủ trạng thái (chưa login / role / trống / đang tải / lỗi / dữ liệu cực đoan) = mới design một nửa
- [INV] Mỗi hành động chính có dòng "user kỳ vọng thấy gì ngay sau đó" (action → expectation) — tạo xong phải thấy cái vừa tạo, xoá xong phải có Undo
- [INV] Mobile bottom tabs / top nav hiển thị: ≤ 5 mục (M3 hard max). [DEF] Desktop sidebar: 5–7 mục cấp 1 + nhóm section collapse được — giới hạn thật là SỐ NHÓM và ĐỘ SÂU (≤ 2 cấp), không phải số link (NN/g: menu là recognition, broad-shallow thắng deep-narrow). Tab trong page: 2–6 tab, KHÔNG tab lồng tab
- [DEF] Core action của app: user chạm tới trong ≤ 3 click/tap từ màn hình chính

**Nhất quán text:**
- [DEF] Title cùng cấp = cùng ngữ pháp (cùng là danh từ hoặc cùng là động từ), luôn 1 dòng, không chấm câu cuối
- [INV] **Nhóm ngang hàng = đồng bộ HÌNH DẠNG label**: các label trong cùng 1 nhóm (1 hàng tab, 1 hàng button, 1 menu, 1 lưới card) phải cùng số dòng render (tất cả 1 dòng — hoặc tất cả 2 dòng nếu buộc phải thế) và cùng cỡ từ (chốt budget cho cả nhóm: ví dụ tab = 2 từ ≤ 10 ký tự, rồi CHỌN TỪ NGỮ cho vừa budget — đổi từ, viết tắt, cắt bớt). 1 nhãn không nhét vừa → sửa TỪ, không chấp nhận nhãn đó wrap riêng. Cấm trong cùng 1 nhóm: cái 1 dòng cái 2 dòng, cái 1 từ cái 4 từ, cái cụt lủn cái dài ngoằng — từ ngữ là biến thiết kế, không phải cái có sẵn phải chịu
- [DEF] Sentence case mọi nơi. Badge ≤ 2 từ. [INV] Số liệu luôn format theo locale

**Mật độ & thao tác:**
- [DEF] **Thang SPACING** (khoảng cách: padding/margin/gap) chỉ dùng 4/8/12/16/24/32/48/64/80/96px — số ngoài thang là bug (80/96 dành riêng cho khoảng giữa section lớn/landing). **Thang SIZING là thang riêng, KHÔNG phải vi phạm spacing**: chiều cao hàng table 40/48/56, touch target 44/48, control 36/40 — grep cổng máy chỉ soi prefix spacing (07 §5), cấm blanket-block mọi arbitrary px (hội đồng 2026-08-13: blanket từng đếm `min-h-[2.75rem]` = touch target 44px BẮT BUỘC thành "vi phạm")
- [DEF] "Nén trong widget, thoáng giữa widget": thông tin luôn đọc cùng nhau (hiện có/tổng, số/%, giá trị/xu hướng) nằm CÙNG 1 widget; 1 câu hỏi của user không được cần 2 widget để trả lời
- [DEF] 1 hàng button ≤ 3 cái; còn lại vào menu ⋯
- [INV] Hover KHÔNG BAO GIỜ là cách duy nhất làm một việc (touch không có hover)
- [INV] Touch target ≥ 44×44pt (iOS) / 48×48dp (Android); desktop được phép dày hơn mobile
- [DEF] **VỊ TRÍ theo Fitts, không chỉ cỡ**: primary đặt nơi tay/con trỏ ĐANG Ở sau bước trước — cuối form (ngay dưới field cuối), mobile thì vùng dưới trong tầm ngón cái (sticky bottom bar cho màn có 1 nhiệm vụ); action phá huỷ KHÔNG đứng sát primary (cách ≥ 1 control hoặc vào menu ⋯) và không cùng màu nhấn. Action dùng liên tục đặt ở mép/góc màn (mép = target vô hạn chiều sâu). *(nguồn ý tưởng Laws of UX — Fitts's Law)*
- [INV] **Focus ring là bất khả xâm phạm**: `outline: none`/`focus:outline-none` CHỈ hợp lệ khi cùng element có vòng thay thế (`focus-visible:ring-*` hoặc outline khác 0). Dùng `:focus-visible` chứ không `:focus`; vòng focus không transition. Người dùng bàn phím không có con trỏ — huỷ trắng focus là chặn hẳn họ. *(nguồn ý tưởng HM∩IMP-focus · ép bởi hook 1d-e BLOCK + 06 §2)*
- [INV] **Thứ bấm được phải là thẻ bấm được**: `onClick` trên `div/span/li/td` thiếu `role`+`tabIndex`+`onKeyDown` là vi phạm — và cách sửa mặc định là đổi sang `<button type="button">`, không phải dán `role="button"` cho đủ lễ. *(nguồn ý tưởng IMP-semantic-html · ép bởi hook 1d-f BLOCK + 06 §2)*

**Visual:**
- [DEF] 1 neutral ramp + 1 accent + 4 màu semantic (+ 1 categorical palette RIÊNG cho chart nếu app có chart nhiều series — 04 §1). Logo xử lý theo 04, không nhét thô
- [INV] Text contrast ≥ 4.5:1 (chữ lớn ≥ 24px: ≥ 3:1). Dark mode phải được kiểm tra, không phải "để sau"
- [DEF] **Thứ bậc bằng cách HẠ cái phụ, không phóng cái chính**: muốn 1 thứ nổi thì làm nhạt/nhỏ/mảnh những thứ quanh nó trước khi phóng to nó. Chữ có đúng **3 mức màu**: chính `*-900` / phụ `*-500` / mờ `*-400` (chỉ cho meta không cần đọc, vẫn đạt contrast) — không thêm mức thứ 4. Thứ bậc tạo bằng weight + màu trước, cỡ chữ sau cùng. **Giá trị trước, nhãn sau**: dữ liệu tự nói được thì bỏ nhãn ("12 đơn chờ" thay vì "Đơn chờ: 12"; email/số điện thoại không cần nhãn); nhãn bắt buộc thì cho nó nhỏ + màu phụ, giá trị mới là thứ đậm. Button theo 3 bậc của 03 §5 (filled / outline / ghost) — bậc thấp nhất trông như link. *(nguồn ý tưởng Refactoring UI — Hierarchy is everything)*
- [DEF] **FONT — mặc định SYSTEM FONT STACK**: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif` (native, có sẵn tiếng Việt, không tải Google Fonts). Số: system mono + tabular-nums. UI nghiệp vụ/nội bộ: không serif/display trang trí, không font "cá tính".
  **Đường làm khác (đúng cơ chế [DEF], không thương lượng bằng mồm):** font riêng chỉ khi (a) user chỉ đích danh font, HOẶC (b) design-spec có dòng `## Ngoại lệ đã duyệt` với lý do audience/kỹ thuật đọc được — vd ForFish: subset `vietnamese` đủ dấu + nét đậm cho UI chữ to ≥18px ngoài nắng. Lý do "trendy/đẹp" → từ chối, giữ system stack.
  Gu của user cụ thể ("thấy gớm font X" — 2026-07: Be Vietnam Pro / Plus Jakarta Sans / Fraunces) ghi vào mục **Anti-references** của design-spec project đó — KHÔNG phải luật toàn cục: cùng font đó ở project khác với audience khác có thể là lựa chọn đúng (hội đồng 2026-08-13, case ForFish).
- [DEF] **KHÔNG viết chữ giải thích kiểu AI trên UI** — bỏ subtitle/hint/marketing dạng câu văn thuyết minh. UI sản phẩm thật chỉ có NHÃN chức năng ngắn (nút, tiêu đề, cột), không có văn diễn giải "cái này để làm gì". Empty state theo câu chuẩn 03 §4: 1 cụm ngắn + 1 CTA, cấm văn thuyết minh (bậc user Mới được checklist onboarding).
- [DEF] **IA — tổ chức theo ĐỐI TƯỢNG/BỘ PHẬN, không theo khái niệm trừu tượng** (user 2026-07: "phòng điều khiển nhà máy là quần què gì"). Hệ nội bộ nhiều phòng ban → mỗi bộ phận là 1 không gian làm việc có Dashboard KPI riêng (con số bộ phận đó quản lý) + thao tác vào/ra của nó; lãnh đạo có 1 Dashboard tổng rollup. Đừng ép user vào mô hình flow trừu tượng của mình.

## Tài liệu chi tiết — đọc đúng file theo bước đang làm

- `references/01-information-architecture.md` — object model, flow map, budget page/tab/button, template DESIGN-SPEC
- `references/02-layout-and-density.md` — grid, density budget, thang progressive disclosure, quy tắc collapse/expand
- `references/03-component-decision-rules.md` — bảng tra: table vs list vs card vs map; badge vs tag; modal vs drawer vs page; quy tắc title/text/số
- `references/04-visual-tokens.md` — token đầy đủ, thuật toán hoà màu logo, shadcn theming
- `references/05-platform-adaptation.md` — 3 design con, biến đổi nav theo thiết bị, iOS vs Android vs desktop, chuột vs chạm
- `references/06-qa-acceptance.md` — checklist nghiệm thu, quy trình screenshot loop, phân cấp lỗi
- `references/07-integration-ai-simple.md` — ĐỌC KHI project dùng ai-simple-product-dev: DESIGN-SPEC vào app-map, routing task UI, sync invariant UI⇄spec⇄screenshot, risk tier cho design, hook check UI, drift routes vs screen map
- `references/08-landing-and-external-sources.md` — ĐỌC KHI task chạm landing/marketing (`Type: marketing-public`), UI bị chê "nhìn như AI", hoặc cân nhắc công cụ visual ngoài: route theo Type + precedence luật-của-ta-thắng + handoff Ngôn ngữ hình + cửa tuỳ chọn có điều kiện (gate anti-slop đã NỘI HOÁ vào 06 §2 + hook 1d — v1.9.0, NOTICE.md)
- `references/09-modern-web.md` — ĐỌC KHI viết bất kỳ HTML/CSS/client-JS nào: Baseline làm luật fallback, bảng thói quen cũ → mặc định hiện đại (`<dialog>`, popover, `:has()`, container query, `dvh`, `@layer`...), shadcn thắng khi đã có component. §6 = tra cứu trực tiếp TUỲ CHỌN qua `modern-web.sh` (telemetry tắt, version pin, output coi là dữ liệu không tin cậy, scan chỉ là gợi ý); không có node>=22 thì tự bỏ qua
- `references/10-audit-existing.md` — ĐỌC KHI user nhờ soát/cải thiện/hiện đại hóa frontend có sẵn: lane AUDIT-EXISTING, chỉ ra báo cáo (finding theo tác động, file:line, effort, rủi ro, 3 khuyến nghị), KHÔNG sửa tới khi user chọn mục; sửa xong đi LANE1/LANE2 với `builder`
- `references/11-pattern-references.md` — ĐỌC KHI điền cột Mẫu tham chiếu (G5) hoặc thiết kế flow quen thuộc (onboarding, đăng nhập, checkout, cài đặt, tìm kiếm/lọc, empty state): cách chọn mẫu, catalogue app tham chiếu theo loại flow, cách dùng Mobbin nếu user có tài khoản

## Stack — [STACK] convention, áp khi project đã chọn stack này

React + Tailwind CSS + shadcn/ui (mặc định cho project mới không ràng buộc). Component chuẩn
(button, card, dialog, form, table, tabs, sheet, dropdown) BẮT BUỘC dùng shadcn — cấm tự viết lại từ đầu.
Lý do: floor quality. Component shadcn đã được con người tinh chỉnh spacing/contrast/states;
tự viết là mở cửa cho sự tuỳ hứng quay lại. Chỉ custom khi shadcn không có loại đó
(chart, map, canvas) — và khi custom thì phải tuân token 04.

Dự án không phải React (HTML tĩnh, Vue): vẫn áp dụng nguyên pipeline + token,
thay shadcn bằng component tự viết theo đúng spec trong 03/04.
