---
name: ui-ux-triage
description: "Triage and fix loop for defects in a RUNNING app: uses ba-spec and design-spec as oracles to classify defects, fixes through risk-tier gates, escalates only RED; no production DB, no auto-commit. Use when a screen is wrong (màn này sai/lệch), a screenshot comes with a short complaint, or a button does nothing. Not for new features (ba-flow-logic) or redesign (ui-design-logic); code matching spec but still wrong goes to ba-flow-logic; security smell to security-logic."
---

# UI/UX Triage — Team Agent (composable, repo-agnostic)

> **Atelier notes** (English, added by atelier)
> - **Who runs it.** The main session is the Lead and does the work itself by default, playing the roles of §4 in turn. Use a subagent only when it helps (`atelier-core` §2): repeated screenshots, a long reproduction hunt, or a fresh-eyes check. Tester and Observer: `general-purpose` (sonnet, medium), or `explorer` (haiku, low) for read-only digging. Fixer: `builder` (sonnet, medium). Advisor, for ambiguous cases: `architect` (opus, high). Only RED reaches the user.
> - **Mapping to atelier.** The Vietnamese text is upstream ai-simple, kept as written. "ai-simple", `ai-simple-product-dev`, `#NN` / `NTNN` / "nguyên tắc NN" and `methodology/NN` mean the `atelier-core` skill and its `methodology/` folder. Not shipped (optional upstream tooling): the Node CLI (`npx ai-simple ...`), the large pre-commit hook template (items `1d`/`1e`/`1f`), `evals/`, and principles 09, 10 and 13.
> - **Related atelier skills.** `work-order`, `review-lenses`, `decision-log`, `course-correct`, `elicit`.
> - **Notifications** are off unless you set them up yourself (§8).
> - **Machine gate (opt-in).** `triage-verify.sh` is a read-only POSIX checker. Atelier never runs it for you.
> - **Moved sections.** Section numbers are unchanged. "→ file" means: read that file before the step that needs it.

Triage UI/UX chạy qua **team agent** (không phải 1 agent đơn): test từng bước → quan sát → phân loại → fix → test lại. Không chắc → hỏi user: telegram kèm ảnh khi consent NOTIFY hội đủ [NOTIFY-gated], ngược lại ghi PENDING-ASK vào report local (§8). Skill này **repo-agnostic** (chạy mọi repo) và là **một mắt trong hệ 5-skill** — nó không tự quyết cái thuộc skill khác.

**Pha VẬN HÀNH** (§0 → [references/01-setup.md](references/01-setup.md)): code đã có, đang chạy → test, bắt drift, sửa. Oracle đến từ pha trên (§3). Defect có mùi AN TOÀN → `security-logic`, không tự vá.

---

## 1. Trigger / non-trigger / tie-breaker

Kích hoạt khi user:
- Gửi screenshot UI + câu ngắn ("cái này sai", "ko đồng bộ", "ko đẹp", "tại sao…")
- "rà soát", "triage", "test + fix", "chạy flow"
- Flag inconsistency giữa 2 màn / flow / account state

KHÔNG kích hoạt (→ skill khác):
- Nhu cầu/tính năng mới, "tại sao user cần…" → **BA**
- Thiết kế màn mới, "build trang", "làm đẹp từ đầu" → **ui-design-logic**
- Review tĩnh 1 màn không cần flow+fix loop → **ui-design-logic 06 §3** (diagnose 4-case, read-only)
- DB migration / schema → ASK + gate (ai-simple #06 RED + memory db-safety)

Tie-breaker đầy đủ: §11.

---

## 2. Setup repo → [references/01-setup.md](references/01-setup.md)

Không hardcode theo repo. Chạy `bash <skill-dir>/triage-verify.sh` (exit 0 mới làm tiếp); nó đọc `.claude/triage.config` hoặc tự dò app-map, spec, test cmd và E2E harness.

---

## 3. ORACLE — trái tim của composition

Observer phân loại defect bằng cách **đối chiếu với oracle**, KHÔNG phán "xấu/đẹp" cảm tính. Thứ tự ưu tiên oracle:

| Bucket | Oracle (cao→thấp) | "Defect" = |
|---|---|---|
| **LOGIC** / **FLOW** | `ba-spec` (acceptance criteria, JTBD) → app-map flows | lệch AC / vi phạm invariant / journey đứt |
| **DESIGN** | `design-spec` (ui-design-logic) → design-system doc | lệch screen map / state matrix / token |
| **TEXT** | `design-spec` (copy/wording UI) + ba-spec (THUẬT NGỮ nghiệp vụ: tên đối tượng/trạng thái) + i18n contract | sai/ lẫn ngôn ngữ, copy không khớp intent, thuật ngữ lệch ba-spec |

- **Có ba-spec/design-spec** → diff thực-tế-vs-spec. Đây là chế độ mạnh nhất (composition đủ).
- **Thiếu spec** (repo chưa chạy BA/design) → fallback design-system + heuristics, NHƯNG gắn cờ `[no-oracle, confidence thấp]` trong mọi finding để Lead biết đang đoán.
- **Defect mà code KHỚP spec** → không phải bug triage. Code đúng spec mà vẫn sai = **spec sai** →
  §5 bước 4c: sai HÀNH VI (AC/flow/nghiệp vụ) → handoff **BA**; sai GIAO DIỆN tại design-spec
  (screen map/state/token chính nó sai) → handoff **ui-design-logic** — BA bị cấm đụng UI.

### 3b. Sổ đã chốt → [references/03-learning.md](references/03-learning.md)

Trước khi fix: đọc `## Sổ đã chốt` của spec vùng đó và thân commit gần nhất. Fix đi ngược một dòng trong sổ = RED, dừng. Fix theo lời chủ dự án xong thì ghi 1 dòng vào sổ kèm thứ canh.

---

## 4. Vai và luật test → [references/02-team.md](references/02-team.md)

Vai: Lead · Tester (4.2) · Observer (4.3) · Fixer (4.4) · Advisor (4.5). Đọc file trên trước khi viết test plan. Những luật không được quên:

- **Test như user thật**: bấm qua UI từ đăng ký, tái dùng E2E harness của repo, CẤM seed DB/gọi API tắt khi đã có helper UI. Đúng viewport thiết bị thật, đủ vai trò, dual-context cho flow nhiều user.
- **Dữ liệu**: chỉ env test cô lập + synthetic identity; mọi data tạo ra phải ghi sổ tracker và clear được. Chạm dữ liệu thật là L2, mặc định CẤM.
- **Thao tác không đảo ngược** (xoá, gửi, thanh toán) → STOP chờ Lead. KHÔNG nhập credential thật.
- **Revert chỉ bằng patch-file của chính mình** (`git apply -R`). CẤM `git reset` / `git checkout --` / `git stash` / `git restore`. KHÔNG git commit.

---

## 5. Loop iteration (max 3 tự động)

```
iter N:
 1. LEAD parse feedback → test plan: liệt kê user-journey × VAI TRÒ × cross-user cần phủ (§4.2), không chỉ vài click rời
 2. TESTER chạy + chụp mọi step.
      → 1 BƯỚC HÀNH TRÌNH HỎNG (nút không tác dụng, đăng ký không xong, flow đứt) = defect → Fixer sửa → Tester **làm lại TỪ bước đó** tới khi qua (không bỏ qua bước, không giả lập đường vòng). User sinh ra qua mỗi lần retry đều ghi sổ test-data (§4.2 luật 3).
 3. OBSERVER classify theo oracle (§3)
 4. LEAD review:
      - clear → 5
      - ambiguous → ADVISOR → vẫn ambiguous → gộp 1 TELEGRAM ASK khi consent hội đủ [NOTIFY-gated], off → PENDING-ASK trong report (§8) + pause
      - stale-pause >24h không hồi → nhắc 1 lần → TeamDelete (không giữ team zombie)
 4b. CAPTURE (đóng vòng học): user trả lời ASK → ghi [date] tình-huống→quyết-định→heuristic vào §6 +
      memory feedback_triage_decisions.md; mâu thuẫn heuristic cũ → [stale]; ≥2x → promote rule (ai-simple #07)
 4c. HANDOFF khi code KHỚP spec mà vẫn sai → KHÔNG fix, ghi 1 dòng HANDOFF vào triage-log rồi exit:
      `HANDOFF | to=<BA|design> | spec=<file + AC/mục bị nghi> | ca=<spec-sai|nhu-cầu-thiếu|nhu-cầu-mới> | bằng-chứng=<screenshot/log> | đề-xuất=<1 câu>`
      — sai HÀNH VI → to=BA (ba-flow-logic ref 04 nhận đúng format này); sai GIAO DIỆN tại design-spec → to=design (ui-design-logic đọc spec + sửa theo pipeline nó)
 5. LEAD brief FIXER (request cụ thể)
 6. FIXER apply + verify; không rõ → hỏi Lead; verify fail → revert qua patch-file của chính mình (§4.4, CẤM reset/checkout/stash/restore) + escalate
 7. TESTER rerun từ step 1 (regression) — tái dùng pattern bug-fix-verify spec của repo nếu có
 8. hết defect:
      - tóm tắt + TELEGRAM done khi consent hội đủ [NOTIFY-gated], off → report local (§8)
      - update doc/memory nếu có LOGIC mới
      - append 1 dòng STRUCTURED vào triage-log:
        `<ISO> | <repo> | iter=N | buckets=LOGIC:a,TEXT:b,DESIGN:c,FLOW:d | decided=<1 dòng> | verify=tsc:pass,... | telegram=ok|fail|degraded|off` [telegram-ref]
      - exit
 9. còn defect + iter<3 → về 1 (scope hẹp hơn)
10. iter≥3 → TELEGRAM xin hướng khi consent hội đủ [NOTIFY-gated], off → PENDING-ASK trong report + pause
```

---

## 6. Pattern đã học → [references/03-learning.md](references/03-learning.md) · 7. Defer → [references/05-boundaries.md](references/05-boundaries.md)

## 8. Consent NOTIFY → [references/04-notify.md](references/04-notify.md)

Luôn ghi report local trước. Chỉ gửi tin khi user đã tự bật consent; agent CẤM tự bật thay user.

---

## 9. Exit gates (verify-on-use, có bằng chứng — tự tick khi CHẠY xong, không pre-tick)
- [ ] `triage-verify.sh` exit 0
- [ ] **session-audit đã chạy ĐỦ 2 PHA** — đầu phiên `--session-audit` (lấy `<id>`), cuối phiên `--session-audit --close <id>`; record chính thức `test-reports/triage/audit-<stamp>.txt` đính kèm. Tick mà không có record = vi phạm exit gate. [DETECTED — máy phát hiện sau sự việc; phần agent tự gọi giữa phiên là ADVISORY]
- [ ] Loop ≥1 iter end-to-end; mọi defect fix hoặc escalate
- [ ] Verify pass (capture exit code, không "chắc pass")
- [ ] Decision-pattern §6 updated nếu user dạy khác (§4b)
- [ ] triage-log dòng mới qua `triage-verify.sh --lint-log`
- [ ] Telegram: consent hội đủ + exit 0 [NOTIFY-gated] HOẶC degrade-ghi-file (off/degraded ghi đúng trạng thái)
- [ ] Test-data tạo ra đã ghi sổ tracker + biết đường clear trước production (§4.2 luật 3)
- [ ] TeamDelete sau khi user confirm done · KHÔNG auto-commit · KHÔNG đụng DB production

---

## 10, 11. Anti-patterns, tie-breaker → `references/05-boundaries.md` · 12. Giới hạn → `references/01-setup.md`

Hợp đồng với các skill khác: `references/07-integration.md`.
