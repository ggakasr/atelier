# 01 — Vị trí, setup repo, giới hạn

Chứa §0, §2 và §12 của SKILL.md. Đọc khi chạy triage lần đầu ở một repo.

## 0. Vị trí trong hệ 5-skill (ĐỌC TRƯỚC)

```
BA (nhu cầu→ba-spec) → ui-design-logic (→design-spec) → build → [ui-ux-triage] (VẬN HÀNH/sửa)
        │←──────────── security-logic rà soát CẮT NGANG mọi pha (code/doc/dep — NT14) ────────────→│
        └──────────────── tất cả trên nền ai-simple (rail + truth + tier + memory + verify) ────────────┘
```

- **Skill này = pha VẬN HÀNH.** Code đã có, đang chạy → nó test, bắt drift, sửa.
- **Oracle của nó đến từ pha trên** (xem §3): `ba-spec` = "đúng hành vi chưa", `design-spec` = "đúng giao diện chưa".
- **Handoff sang security-logic**: defect có mùi AN TOÀN (lộ data, bypass quyền, injection nghi ngờ) → không tự vá kiểu triage; chuyển `security-logic` review (NT14) rồi fix qua tier.
- **Defer sang ai-simple** (§7): risk-tier 06, memory 07, verify 12, gate 08 — KHÔNG tự chế lại.
- **Handoff NGƯỢC về BA** (§5 bước 4c): nếu defect hóa ra là *nhu cầu thiếu/sai* (code khớp spec, nhưng spec sai) → đó là việc BA, không phải fix triage.

## 2. Repo-agnostic setup — KHÔNG hardcode (chạy mọi repo)

Trước khi spawn team, Lead chạy **gate THẬT**:
```
bash <skill-dir>/triage-verify.sh        # exit 0 mới spawn
```
Gate đọc `./.claude/triage.config` nếu có; KHÔNG có → **auto-discover** mặc định:
- App-map: `docs/app-map/` (mọi `*.md` = read-ref cần resolve)
- Memory: thư mục memory của Claude Code (harness)
- ba-spec / design-spec: glob trong app-map (xem §3); thiếu → degrade
- Test cmd: từ `package.json` scripts (typecheck/test/e2e) nếu có
- **E2E harness** (nếu repo có `tests/e2e/` + helpers): account-matrix theo VAI TRÒ, helper auth/create-family/add-member/join/approve/link, dual-context multi-user, **test-data tracker** (log entity tạo ra, vd JSONL) + **cleanup cmd** (vd `test:e2e:cleanup`). → Flow-tester TÁI DÙNG (§4.2), KHÔNG tự clicking ad-hoc. Thiếu → degrade flow thủ công.
- Telegram: script tầng user `~/.ai-simple/notify-telegram.sh` (token qua env user) [telegram-ref]; thiếu script HOẶC consent chưa hội đủ → degrade ghi file (§8)

→ Cùng một skill global chạy đúng ở *từng* repo vì ref được **khám phá**, không **đóng cứng**. (Bài học ai-simple #08 CONFIG-per-repo, #09 generic-vs-project.)

Copy `triage.config.template` → `.claude/triage.config` ở repo nào cần chỉ định rõ (vd test cmd khác chuẩn, spec ở chỗ lạ).

## 12. Giới hạn đã biết
1. **Đúng-ngữ-nghĩa phân loại Observer** = phán đoán LLM; chỉ chạy-thật tích lũy chứng minh (evidence over time).
2. **Agent CHỊU chạy gate §2** vẫn honor-system ở tầng skill; cơ chế hóa nốt = PreToolUse hook chặn TeamCreate đến khi `triage-verify.sh` exit 0 (per-repo, cần user đồng ý — không tự thêm).
3. Self-test chỉ phủ cấu trúc, không phủ chất lượng fix.
