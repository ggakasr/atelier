---
name: ba-flow-logic
description: "Turn a vague need into a ba-spec (user, nghiệp vụ, handoff, Input/Output flow, acceptance criteria); stops at WHAT+WHY, no UI or code. Use when asked to làm BA, phân tích nghiệp vụ, write requirements/spec, optimise a flow, or for a fuzzy new feature; also on handoff back from ui-ux-triage (code matches spec, behaviour wrong), ui-design-logic or security-logic. Not for UI design (ui-design-logic), running-app defects (ui-ux-triage), small clear changes."
---

# BA Flow Logic — phân tích nghiệp vụ hướng người dùng (team-agent)

> **Atelier notes** (English, added by atelier)
> - **Who runs it.** The main session leads, because BA needs the user. Spawn `explorer` (haiku, low) to read existing code and docs, and `architect` (opus, high) for flow optimization and the domain-expert critique. The team-agent "suggest" roles can run as `general-purpose` (sonnet, medium).
> - **Mapping to atelier.** The Vietnamese text is upstream ai-simple, kept as written. "ai-simple", `ai-simple-product-dev`, `#NN` / `NTNN` / "nguyên tắc NN" and `methodology/NN` mean the `atelier-core` skill and its `methodology/` folder. Not shipped (optional upstream tooling): the Node CLI (`npx ai-simple ...`), the large pre-commit hook template (items `1d`/`1e`/`1f`), `evals/`, and principles 09, 10 and 13.
> - **Related atelier skills.** `work-order`, `review-lenses`, `decision-log`, `course-correct`, `elicit`.
> - **Machine gate (opt-in).** `ba-verify.sh` is a read-only POSIX linter for ba-spec files. Atelier never runs it for you.
> - **Moved sections.** Section numbers are unchanged. "→ file" means: read that file before the step that needs it.

BA KHÔNG phải viết một đống yêu cầu chung chung. BA là **chuỗi quyết định đi từ NGƯỜI DÙNG xuống**: ai dùng → họ có những nghiệp vụ gì → nghiệp vụ nào bắt tay với user khác → mỗi nghiệp vụ chạy theo flow nào (vào gì / ra gì) → flow nào là **tối ưu** → nghiệm thu bằng acceptance criteria.

```
SỰ THẬT (có nguồn) → USER → nghiệp vụ của user → cross-user handoff → flow (Input→Output)
→ tối ưu flow (team-agent suggest + đánh giá) → Acceptance Criteria → ba-spec.md
```

**Vị trí** (§0, §1 → [references/09-boundaries.md](references/09-boundaries.md)): pha PHÂN TÍCH, chưa có code. `ba-spec` sống ở `docs/app-map/*ba-spec*.md`, đủ frontmatter coupling; design đọc user + flow, triage đọc AC làm oracle. WHAT (user/flow/rule) là BA, HOW (screen/pixel) là design; đổi nhỏ đã rõ thì build thẳng.

---

## 2. Pipeline 7 bước — BẮT BUỘC theo thứ tự, không nhảy cóc

```
B0 Sàng        → LOGIC vs REQUEST (ai-simple #05); need mơ hồ/mới → chạy; đổi nhỏ rõ → trả về build
B0b Sự thật    → ĐỌC trước khi viết: lời chủ dự án (chat, memory, thân commit), code + màn đang chạy, dữ liệu thật, văn bản luật/quy chế, Sổ đã chốt của spec cũ; ghi nguồn + chốt bảng Từ vựng (§2b). Chưa đọc thì không viết
B1 User registry → liệt kê MỌI actor (loại user/role/tier, cả external system, cron, admin) = ĐIỂM XUẤT PHÁT; mỗi vai có nguồn + 3 câu tiền/trách nhiệm/bảo lãnh
B2 User×Nghiệp vụ → mỗi user có nghiệp vụ gì; mỗi nghiệp vụ buộc đúng 1 OWNER-USER
B3 Cross-user map → nghiệp vụ dính nhiều user: ai bàn giao ai · điều kiện chuyển · KHÔNG dead-end
B4 Flow/nghiệp vụ → Input → Steps → Output; owner-user; điểm cross; START rõ + END rõ
B5 Tối ưu flow  → TEAM-AGENT: suggest biến thể → chấm rubric → flow tối ưu + lý do (+ chuyên gia nếu nghiệp vụ chuyên)
B6 AC từ flow tối ưu → Given/When/Then dựa Input/Output = ORACLE; Từ điển đại lượng cho mọi con số; viết §0 ≤7 dòng → ba-spec.md   ← CHỐT CHẶN
```

**`ba-spec` là chốt chặn**: chưa có ba-spec (B6) thì CHƯA chuyển sang design. Spec nhỏ cho việc nhỏ — thêm 1 nghiệp vụ thì spec ngắn, nhưng phải có, vì nó ép trả lời "nghiệp vụ này của USER nào, vào gì ra gì, đúng là gì" trước khi vẽ màn.

Template đầy đủ (format 2): `templates/ba-spec.md.template`. Chi tiết từng bước trong `references/`: B0b → 06 · B1–B3 → 01 · B4–B5 → 02 · B6 → 03 và 06 · bàn giao, đổi spec → 04.

---

## 2b. Chống đoán mò [INV] → [references/07-chong-doan-mo.md](references/07-chong-doan-mo.md)

Đọc file trên ở B0b. Sáu điều kiểm trước từng dòng spec:

- **Nguồn**: mỗi khẳng định gắn 1 nhãn `[chủ dự án <ngày>]` · `[code: path]` · `[dữ liệu]` · `[văn bản]` · `[GIẢ ĐỊNH]`; `[GIẢ ĐỊNH]` không thành rule. Không ai đòi thì bỏ.
- **Vai**: ai trả tiền · ai chịu trách nhiệm · ai bảo lãnh danh tính. Ít vai nhất.
- **Đại lượng**: đủ 6 ô trong Từ điển, null không bao giờ là 0, ≥1 AC trên số thật.
- **Mơ hồ**: mặc định NHẸ, đảo ngược được, ghi §0. CẤM tự chốt luật chặn/xoá/điểm/tiền/quyền.
- **Từ vựng**: 1 khái niệm = 1 tên.
- **Spec ngắn**: trạng thái hiện tại, §0 ≤7 dòng, lịch sử để git.

---

## 3. Roster · 4. Rubric "flow tối ưu" → [references/08-team-roster.md](references/08-team-roster.md)

App nhỏ, 1 user hoặc nghiệp vụ đơn giản: chạy tuần tự, không spawn. Mỗi nghiệp vụ có ≥2 biến thể flow; nghiệp vụ chuyên thì kiểm chuẩn nghiệp vụ TRƯỚC (có quyền veto), rồi mới chấm. Flow đạt khi: 1 nghiệp vụ + 1 owner-user trong scope · Input đủ, Output quan sát được · không dead-end · cross-user tối thiểu và tường minh · ít bước nhất mà vẫn đủ · có success metric đo được. Trượt 1 tiêu chí thì sửa, không đưa vào ba-spec.

---

## 5. Quy tắc cứng (vi phạm là bug, không phải ý kiến)

**Ranh giới WHAT/HOW (luật vàng):**
- BA chỉ nói **WHAT + WHY**: user, nghiệp vụ, flow, input/output, rule, acceptance. **KHÔNG** nói HOW-nhìn (màn/layout/màu/nút → ui-design-logic) hay HOW-chạy (code → build).
- AC/flow nhắc tới `màu | nút | góc | màn hình | sidebar | button | popup` = **sai tầng**, viết lại bằng hành vi.

**User-first:**
- Không có "user chung chung": **User registry** liệt kê từng loại; mỗi nghiệp vụ buộc đúng 1 **owner-user**. Nghiệp vụ không gắn được owner = nghiệp vụ mồ côi → xoá hoặc gán lại.
- Nghiệp vụ dính nhiều user → khai **cross-user handoff** (ai→ai, điều kiện); cấm để cross ngầm.

**Flow:**
- Mỗi flow có **Input** (cần gì để bắt đầu) + **Output** (kết quả quan sát được) + **start/end rõ**. Flow kết thúc lơ lửng = chưa xong.
- Mỗi flow tối ưu phải qua **≥1 đánh giá** (Optimizer; + Domain-Specialist nếu chuyên) — không tự nhận "tối ưu".

**Acceptance Criteria — mỗi AC PHẢI test được (ai-simple #04):**
- AC dạng **Given / When / Then**, atomic, map tới đúng 1 flow.
- **Mỗi AC khai `Test:` (e2e | integration | unit | manual) + `Assert` đo được bằng máy.** Then không quan sát được → viết lại, CẤM để AC "không test được". User flow mới → mặc định E2E (#04 bảng test). BA khai test INTENT, build viết test CODE. Spec vẽ ra mà không test được = chưa xong.
- **`Assert` phải ĐỊNH LƯỢNG**: chứa ≥1 giá trị/ngưỡng cụ thể (`==`/`<=`/`>=`, count, hoặc trạng-thái-đặt-tên). "đúng / hợp lệ / như mong đợi" = chưa đo được, viết lại. (cổng `ba-verify.sh` WARN nếu Assert thiếu định lượng; BLOCK nếu thiếu hẳn.)

**Elicitation (solo+AI)** (đủ chữ: `references/07-chong-doan-mo.md`): hỏi 1 lượt gộp, thiếu thì chọn mặc định nhẹ + ghi Assumptions và §0; chỉ RED mới dừng hỏi đúng 1 câu. Tối đa 3 `[NEEDS CLARIFICATION]` còn mở. Requirement mang ID `FR-###`, success criterion `SC-###`, không đánh số lại.

---

## 6. Defer · 7. Reverse handoff từ triage → [references/09-boundaries.md](references/09-boundaries.md)

Triage báo "code KHỚP ba-spec mà vẫn sai" → sửa SPEC, không sửa code. Sửa AC mà downstream đang phụ thuộc = RED (1 câu hỏi).

---

## 8. Exit gates (tự tick khi CHẠY xong, không pre-tick)
- [ ] **CỔNG MÁY**: `bash ba-verify.sh --staged` exit 0 — chặn ba-spec 0 AC / AC thiếu `Test:`/`Assert`. Wire vào pre-commit để CHẶN THẬT (không chỉ honor-system). Đây là cơ giới hoá luật "nghiệp vụ vẽ ra mà không test được = chưa xong".
- [ ] §2b đủ: nhãn nguồn, vai 3 câu, từ điển 6 ô + AC số thật, mặc định nhẹ nằm trong §0 ≤7 dòng, 1 khái niệm = 1 tên, không tường `re-verified`. Spec có dấu `spec-format: 2` bị `ba-verify` BLOCK nếu thiếu §0 / Từ vựng / Từ điển đại lượng / Sổ đã chốt
- [ ] Mọi nghiệp vụ có đúng 1 owner-user; không nghiệp vụ mồ côi
- [ ] Mọi cross-user handoff có người nhận + điều kiện; Cross-User-Integrity báo 0 điểm gãy
- [ ] Mọi flow có Input/Output + start/end; không dead-end
- [ ] Mỗi flow tối ưu có ≥1 đánh giá; Flow optimization log ghi candidate bị loại + lý do
- [ ] Mọi AC dạng G/W/T, map tới 1 flow, KHÔNG chứa từ UI, **có `Test:` + `Assert` đo được** (không AC nào "không test được"; flow mới → E2E)
- [ ] `ba-spec` đủ frontmatter `covers/last_verified/ttl_days`; nằm trong app-map
- [ ] Assumptions ghi đủ; chỉ RED mới ASK
- [ ] TeamDelete sau khi user confirm done · KHÔNG viết code · KHÔNG đụng DB

---

## 9, 10. Anti-patterns, cross-reference → `references/09-boundaries.md`
