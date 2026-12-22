# 04 — Consent NOTIFY, telegram [telegram-ref], degrade

Chứa §8 của SKILL.md. Đọc trước khi định gửi bất kỳ tin nào.

## 8. Consent NOTIFY + Telegram + degrade [telegram-ref]

**Degrade là HÀNH VI MẶC ĐỊNH** (v1.11.0): luôn tạo local report trước; chỉ gửi telegram khi consent NOTIFY hội đủ [NOTIFY-gated]. "Có script telegram" KHÔNG đồng nghĩa user đã consent; reversible KHÔNG đồng nghĩa authorized.

**Consent hội đủ** = phép hợp nhất tri-state {on, off, unset} của 3 nguồn (máy: `triage-verify.sh` hàm `consent_resolve`):
- Nguồn ngoài-repo: `~/.ai-simple/config` (NOTIFY=) hoặc env `AI_SIMPLE_NOTIFY` — do **user tự đặt**. Env là per-session; consent bền qua verify-time dùng `~/.ai-simple/config`.
- Nguồn repo `.claude/triage.config` chỉ được **thu hẹp**: `NOTIFY=off` trong repo phủ quyết mọi override.
- off tường minh ở BẤT KỲ nguồn nào → off; on đòi ≥1 nguồn ngoài-repo on VÀ không nguồn nào off.

**[ADVISORY — luật hành vi agent, cùng hạng luật cấm stash NT13]**: agent bị CẤM set env `AI_SIMPLE_NOTIFY`, CẤM ghi `~/.ai-simple/config`, CẤM tự thêm dòng token `# user-consent: notify-on` thay user. Máy không phân biệt được ai ghi — consent thật nằm ở hành vi user.

**Máy liên quan** [telegram-ref]: verifier degrade-theo-consent + hậu-kiểm log telegram=ok [ENFORCED hậu-kiểm]; hook pre-commit chặn commit gỡ `NOTIFY=off` thiếu token [ENFORCED phạm-vi-hẹp]; `--config-check` ghi dòng `consent |` vào triage-log [DETECTED].

3 template ASK/DONE/STUCK. ≤2 ảnh, text thuần. **Redaction trước --photo**: che SĐT/email/token/PII member khác. **DEGRADE** [telegram-ref]: consent chưa hội đủ HOẶC thiếu telegram script → ghi `test-reports/triage/report-<date>.txt` (câu hỏi đang chờ ghi mục **PENDING-ASK**), KHÔNG crash; log `telegram=off` khi consent off, `telegram=degraded` khi thiếu script (cấm ghi `ok` khi thật ra fail/degrade/off).
