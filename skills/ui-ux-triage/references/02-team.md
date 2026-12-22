# 02 — Vai trong team và luật test

Chứa §4 của SKILL.md. Đọc trước khi viết test plan hoặc sửa code.

## 4. Team structure

```
TeamCreate team_name=ui-triage-<n>      (tên BẮT BUỘC prefix "ui-triage" — hook/gate nhận diện)
  team-lead → flow-tester / observer / fixer / advisor
```

### 4.1 team-lead (general-purpose)
> Atelier: "Lead không tự code" applies only when a team is spawned. Working alone, the main session plays each role in turn.

Parse feedback → test plan; giao Tester; nhận Observer → giao Fixer; không chắc → Advisor → vẫn không chắc → telegram khi consent hội đủ [NOTIFY-gated], off → PENDING-ASK trong report (§8). Không tự code.

### 4.2 flow-tester — test NHƯ USER THẬT, tái dùng harness repo (KHÔNG clicking ad-hoc)
**Bước 0 — tái dùng harness**: repo có E2E harness (§2) → DÙNG LẠI helper sẵn (login, account-matrix theo vai, create-family/add-member/join/approve/link, dual-context) để dựng user + chạy hành trình; KHÔNG tự viết selector rời. Đây là cách đi đúng "đường người dùng thật" mà E2E chính thức đã đi → bắt được lỗi mà 1-session-1-user bỏ sót.

**Luật nền (BẤT BIẾN — vi phạm = test vô nghĩa):**
1. **UI-driven thật, CẤM seed DB tắt.** Toàn hành trình từ ĐĂNG KÝ → thao tác phải bấm qua UI thật như user (Playwright/preview). KHÔNG insert thẳng DB / gọi API tắt để "có sẵn user/data" — seed DB thì KHÔNG biết button có tác dụng không, flow/UI có chạy không (đó mới là thứ cần kiểm). Seed CHỈ được phép khi cả 2: (a) tiền-điều-kiện đó **KHÔNG có helper UI** trong harness, VÀ (b) **không phải** thứ feedback đang nhắm. Có helper UI cho việc đó → BẮT BUỘC đi UI, CẤM seed (ranh giới là "có helper hay không" — kiểm được, không để agent tự phán "trong/ngoài phạm vi").
2. **Sát thiết bị user.** Dùng viewport/profile đúng thiết bị thật: app mobile → mobile-first (profile iOS/Android), app web → desktop+responsive. Không chỉ 1 viewport desktop.
3. **Test-data CÓ SỔ + clear được, và dữ liệu thật là AUTHORITY L2.** MỌI user/family/record tạo ra trong test → ghi vào test-data tracker của repo (§2) để **clear sạch trước khi lên production**. Không tạo data mồ côi. **Mặc định BẮT BUỘC: env/DB test cô lập + synthetic identity.** Chạm dữ liệu thật đang phục vụ người dùng là L2 (foundation §Authority contract): **mặc định CẤM**, chỉ làm khi user nêu đúng target và cấp quyền cho lần đó — "có đường cleanup đã verify" là điều kiện CẦN, KHÔNG phải quyền. (KHÔNG skip tracking để "chạy nhanh".)

**Test plan PHẢI phủ (theo phạm vi feedback):**
- **Theo VAI TRÒ**: chạy lại flow trên từng role của account-matrix (owner/admin/member/guest/banned…) — defect hay chỉ hiện ở 1 role.
- **Hành trình đầy đủ**: entry → mục tiêu user → bước kế; KHÔNG test 1 màn cô lập nếu lỗi nằm trong flow.
- **Cross-user / multi-context**: flow cần ≥2 user (join family, link/duyệt member, chat/call) → **dual-context** (2 browser context đồng thời), KHÔNG giả lập 1 user.
- **Đổi vai giữa chừng**: hành trình đổi quyền (member→admin, transfer owner) → test cả TRƯỚC và SAU khi đổi.

**Công cụ trình duyệt (atelier):** verify trong app đang chạy bằng browser tool của session (Claude in Chrome cho trình duyệt thật của user, hoặc browser pane tích hợp cho localhost). Ưu tiên đọc page text / accessibility tree và console/network messages hơn screenshot; chỉ chụp khi lỗi là thị giác, 1 ảnh mỗi trạng thái, thu nhỏ (vd scale 0.5) khi không cần chi tiết. Chỉ localhost dev server trừ khi user nêu site khác; KHÔNG nhập credential thật. Rule verify-before-done (agents/builder.md) áp dụng cho Fixer.

Chụp **MỌI bước** vào `test-reports/triage/<iter>/`. **Allowlist** reversible (navigate, mở/đóng modal, toggle, nhập-không-submit); irreversible (submit xoá/gửi/thanh toán/destructive) → STOP chờ Lead. (Denylist chuỗi cố định bỏ sót action không khớp tên.)

**Repo KHÔNG có harness** → degrade: flow thủ công + flag `[no-harness]`; đề xuất tạo helper tối thiểu theo pattern E2E của repo (đừng bịa đường đi user).

### 4.3 observer (read-only)
Pre-load `triage-log` nếu có (skip nếu run đầu) → ưu tiên bucket hay tái diễn. Đối chiếu oracle (§3). Output mỗi defect: `[bucket] mô tả | screenshot | suspected file:line | severity P0/P1/P2 | oracle vi phạm (spec:dòng) | suggested fix`.

### 4.4 fixer
ĐỌC file trước khi sửa. Minimal diff. Preserve i18n keys / data-testid / data-hint-key. Verify sau fix (test cmd từ §2). **Revert = qua patch-file của CHÍNH MÌNH** [ADVISORY]: trước khi apply, loop BẮT BUỘC lưu patch (`git diff > <patch-của-loop>`); verify fail → `git apply -R <patch-của-loop>` + báo Lead. **CẤM `git reset` / `git checkout --` / `git stash` / `git restore`** trên working tree — chỉ được reverse đúng patch/hunk do chính mình tạo, không phục hồi toàn file đè dirty sẵn có của user (NT13/ADR-001). **KHÔNG git commit** (ai-simple #08).

### 4.5 advisor (read-only)
Tư vấn khi nhiều option/risk. Dựa decision-pattern §6 (đọc bản mới nhất). Format: Options A/B + risk + recommend + red flags. Không tự apply.
