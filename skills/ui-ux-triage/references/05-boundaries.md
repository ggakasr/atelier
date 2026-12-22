# 05 — Defer, anti-patterns, tie-breaker

Chứa §7, §10 và §11 của SKILL.md. Đọc khi phân vân việc này thuộc skill nào, hoặc khi tự soát trước khi báo xong.

## 7. Defer sang ai-simple (KHÔNG tự chế lại nếu skill đó có mặt)

| Việc | Chủ sở hữu | Triage làm gì |
|---|---|---|
| Escalation GREEN/YELLOW/RED | ai-simple #06 | Phân loại action theo tier; chỉ RED → 1 ASK gộp (no-petty-confirms) |
| no-DB / no-commit | ai-simple #08 + memory | Là GATE của nó, không tự định nghĩa |
| Memory format + luật ≥2x | ai-simple #07 | Ghi pattern theo format đó |
| Coupling/verify-on-use, /audit | ai-simple #12 | Gate §2 + triage-log để /audit verify |
| ba-spec (AC), design-spec | BA / ui-design-logic | Đọc làm ORACLE (§3), không tự định nghĩa "đúng là gì" |
| E2E harness (helper, account-matrix, dual-context) | repo's tests (ai-simple #04 doc+test-sync) | TÁI DÙNG để test như user thật (§4.2), KHÔNG dựng lại đường đi user |

ai-simple/BA/ui-design-logic **vắng** trong repo → degrade: tier áp cục bộ, oracle fallback design-system, vẫn chạy.

## 10. Anti-patterns
> Atelier: "Lead không tự code" applies only when a team is spawned. Working alone, the main session plays each role in turn.

| Anti-pattern | Đúng |
|---|---|
| Lead tự code | Strict role separation |
| Tester skip step | Chụp MỌI bước |
| Test 1 màn cô lập / 1 user khi lỗi nằm trong flow hoặc cross-user | Journey đầy đủ, đa-vai, dual-context (§4.2) |
| Tự viết selector rời khi repo đã có E2E helper | Tái dùng harness repo (§4.2) |
| Seed DB/gọi API tắt để "có sẵn user" rồi test | Bấm UI thật từ đăng ký — mới biết button/flow chạy (§4.2 luật 1) |
| Test 1 viewport desktop cho app mobile | Sát thiết bị: mobile-first, profile iOS/Android (§4.2 luật 2) |
| Bước hỏng thì đi đường vòng / bỏ qua | Fix rồi làm lại TỪ bước đó tới khi qua (§5.2) |
| Tạo test-data rồi để đó (rác vào production) | Ghi sổ tracker + clear trước production (§4.2 luật 3) |
| Observer phán cảm tính, không oracle | Diff vs ba-spec/design-spec (§3) |
| Fix khi code KHỚP spec | Đó là spec sai → handoff BA (§4c) |
| Fix đảo ngược một dòng Sổ đã chốt, hoặc fix theo lời chủ dự án mà không ghi sổ | Đọc sổ trước (RED nếu ngược); ghi sổ + thứ canh sau (§3b) |
| §6 không update sau ASK | §4b CAPTURE bắt buộc |
| Bê pattern lunar sang repo khác | Seed §6 rỗng mỗi repo |
| Hardcode ref repo cụ thể | Auto-discover / triage.config (§2) |
| Log telegram=ok khi fail/degrade/off [telegram-ref] | Ghi đúng trạng thái |
| Agent tự set AI_SIMPLE_NOTIFY / ghi ~/.ai-simple/config / thêm token consent | Consent là của user (§8) |
| Tự chế escalation/no-commit | Defer ai-simple (§7) |

## 11. Cross-reference + tie-breaker
- **Skill nền**: `ai-simple-product-dev` (#06 tier, #07 memory, #08 gate, #12 verify) — defer, không tự chế.
- **Pha trên (oracle)**: `BA` → ba-spec (AC); `ui-design-logic` → design-spec.
- **Tie-breaker** (cùng trigger "rà soát UI"): triage = multi-step flow+fix loop; review tĩnh 1 màn = ui-design-logic 06 §3; chạy test suite thuần (jest/playwright) hoặc static code review = KHÔNG phải triage (nếu máy user có skill riêng cho việc đó thì nhường).
- Chi tiết hợp đồng composition: `references/07-integration.md`.
