# 09 — Vị trí, trigger, defer, reverse handoff, anti-patterns

Chứa §0, §1, §6, §7, §9 và §10 của SKILL.md. Đọc khi phân vân việc này có phải BA không, hoặc khi tự soát trước khi báo xong.

## 0. Vị trí trong hệ 5-skill (ĐỌC TRƯỚC)

```
[ba-flow-logic] (nhu cầu→ba-spec) → ui-design-logic (→design-spec) → build → ui-ux-triage (vận hành/sửa)
        │←──────────── security-logic rà soát CẮT NGANG mọi pha (code/doc/dep — NT14) ────────────→│
        └──────────────── tất cả trên nền ai-simple (rail + truth + tier + memory + verify) ────────────┘
```

- **Skill này = pha PHÂN TÍCH.** Chưa có code; biến nhu cầu thành **oracle hành vi** (`ba-spec`).
- **Output `ba-spec` là canonical app-map doc** — sống ở `docs/app-map/*ba-spec*.md`, đủ frontmatter coupling. `ui-design-logic` đọc nó (user-ladder + flow), `ui-ux-triage` đọc AC làm oracle.
- **Defer sang ai-simple** (§Defer): risk-tier #06, memory #07, coupling/verify #12, doc+test #04 — KHÔNG tự chế lại.
- **Nhận handoff NGƯỢC từ triage** (§Reverse): "code khớp spec mà vẫn sai" = spec sai/thiếu → sửa AC, KHÔNG sửa code.
- **Độc lập được**: chạy riêng cho app chỉ cần spec hành vi. Vắng ai-simple → degrade: tier áp cục bộ, ba-spec để root tạm.

## 1. Trigger / non-trigger / tie-breaker

Kích hoạt khi user:
- "làm BA", "phân tích nghiệp vụ", "viết yêu cầu / spec / SRS", "vẽ flow", "tối ưu flow/quy trình"
- Mô tả một nhu cầu/tính năng MỚI còn mơ hồ ("tôi muốn làm app X", "thêm mảng Y cho hệ thống")
- "acceptance criteria", "định nghĩa đúng-sai cho tính năng"
- Nhận **handoff ngược** từ `ui-ux-triage` (code khớp spec mà HÀNH VI vẫn sai), từ
  `ui-design-logic` (06 §3 case C — đang design phát hiện spec THIẾU hành vi; xem ref 04),
  hoặc từ `security-logic` (AC cho phép hành vi KHÔNG AN TOÀN — vd thiếu ràng buộc quyền/xác thực
  trong flow → sửa AC theo §7, không chỉ vá code; format HANDOFF như W3)

KHÔNG kích hoạt (→ skill khác):
- Thiết kế màn, layout, "làm đẹp", chọn component/màu → **ui-design-logic**
- Defect trên UI đã chạy, "màn này sai", test+fix → **ui-ux-triage**
- Đổi nhỏ ĐÃ RÕ (sửa 1 rule có sẵn, đổi text) → **build thẳng**, không cần BA
- DB migration / schema → ASK + gate (ai-simple #06 RED)

Tie-breaker: cùng trigger "rà soát" → BA = phân tích nhu cầu/flow TRƯỚC khi có code; triage = sửa code ĐÃ có; ui-design-logic = quyết giao diện. Nghi ngờ "đây là WHAT hay HOW?" → WHAT (user/flow/rule) là BA, HOW (screen/pixel) là design.

## 6. Defer sang ai-simple (KHÔNG tự chế lại nếu skill đó có mặt)

| Việc | Chủ sở hữu | BA làm gì |
|---|---|---|
| Risk-tier GREEN/YELLOW/RED | ai-simple #06 | Phân loại thay đổi AC/flow theo tier; chỉ RED → 1 ASK gộp |
| Memory format + luật ≥2x | ai-simple #07 | Ghi preference theo format đó (vd: user luôn muốn flow ngắn hơn an toàn) |
| Coupling `covers/last_verified/ttl`, verify-on-use, /audit | ai-simple #12 | ba-spec mang frontmatter; verify oracle trước khi triage tin |
| doc+test sync | ai-simple #04 | AC = test → ba-spec đổi CÙNG COMMIT với code |
| design-spec, screen/layout/token | ui-design-logic | Gửi user+flow làm input, KHÔNG tự định nghĩa UI |
| Triage defect, fix loop | ui-ux-triage | Nhận handoff ngược (§7), không tự triage |

## 7. Reverse handoff từ triage

Triage đẩy về "code KHỚP ba-spec mà vẫn sai" → BA phân loại, **sửa spec không sửa code** (định nghĩa tier: `references/04` + ai-simple #06 — KHÔNG tự chế lại):

| Tình huống | Hành động | Tier |
|---|---|---|
| **Spec sai** — AC viết sai hành vi | Sửa AC/flow | sửa AC downstream phụ thuộc = **RED** (1 ASK) |
| **Nhu cầu thiếu** — chưa có AC cho ca này | Thêm AC/flow mới | GREEN/YELLOW |
| **Nhu cầu mới** — ngoài scope gốc | Quyết scope (B3 Priority); thêm hoặc hoãn | YELLOW |
| **Chủ dự án sửa một quyết định** | Ghi §Sổ đã chốt: ngày, lời nguyên văn, luật, thứ canh (test/grep) để lần sau không hỏng lại | GREEN |

Sửa xong → bump `last_verified`, kích lại design/build nếu cần. Format 2: THAY câu cũ, lịch sử để git; format cũ: ghi 1 dòng vào History của ba-spec.

## 9. Anti-patterns
| Anti-pattern | Đúng |
|---|---|
| Viết yêu cầu theo feature, không theo user | User-first: registry → nghiệp vụ → owner |
| Nghiệp vụ không owner, cross ngầm | Mỗi nghiệp vụ 1 owner; cross khai tường minh (§B3) |
| Bịa persona/vai/luật chặn khi thiếu nguồn; spec thành nhật ký sửa lỗi | Nhãn nguồn, mặc định nhẹ lên §0, lịch sử để git (§2b) |
| Flow "xử lý xong" mơ hồ | Input/Output cụ thể, quan sát được |
| Flow treo, không điểm kết | start/end rõ, no dead-end (rubric §4) |
| Tự nhận flow "tối ưu" không đánh giá | Qua Optimizer + Domain-Specialist nếu chuyên |
| AC mô tả nút/màn | AC là hành vi G/W/T, anti-UI (§5) |
| Hỏi user lặt vặt từng câu | 1 lượt gộp, fail-closed, chỉ RED mới hỏi |
| Tự chế risk-tier/memory/coupling | Defer ai-simple (§6) |
| Sửa code khi triage handoff về | Sửa SPEC, không sửa code (§7) |

## 10. Cross-reference
- **Nền**: `ai-simple-product-dev` (#04 sync, #05 LOGIC/REQUEST, #06 tier, #07 memory, #12 coupling) — defer.
- **Pha sau**: `ui-design-logic` đọc ba-spec (user-ladder + flow) → design-spec.
- **Pha vận hành**: `ui-ux-triage` đọc AC làm oracle; đẩy reverse handoff về đây.
- Tài liệu chi tiết: `references/01..05`; `references/06` = nguồn sự thật + từ điển đại lượng + thang mặc định nhẹ. Template: `templates/ba-spec.md.template`. **Cổng máy: `ba-verify.sh`** (chặn ba-spec thiếu test — wire vào pre-commit).
