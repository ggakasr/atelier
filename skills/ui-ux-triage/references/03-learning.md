# 03 — Sổ đã chốt và pattern đã học

Chứa §3b và §6 của SKILL.md. Đọc trước khi fix, và ghi lại sau khi chủ dự án trả lời.

### 3b. Sổ đã chốt — chống sửa xong lại hỏng (ai-simple v1.26, G9)

- **Trước khi fix**: đọc `## Sổ đã chốt` của ba-spec + design-spec vùng đó, và thân commit gần nhất (`git log -5 --format=%B -- <path>`). Bản fix đi ngược một dòng trong sổ → DỪNG: đó là đảo quyết định của chủ dự án (RED), không phải bug.
- **Sau khi fix theo lời chủ dự án** ("bỏ X", "đừng Y", ảnh kèm câu than): ghi 1 dòng vào Sổ đã chốt — ngày, lời nguyên văn ngắn, luật, **thứ canh** (test hoặc grep, để agent sau không thêm lại). KHÔNG viết comment `re-verified` dài vào spec; lịch sử đã ở commit.
- **Phân loại theo 8 lỗi gốc** (ui-design-logic §0b): "bỏ đi/rối/không cần" → G3 · "tự làm đi/đừng hỏi" → G4 · "chưa giống fb/gg map" → G5 · "chỉ muốn đổi X" → G10 · lộ mã/id/`[object Object]` → G11 · "số này gây hiểu lầm" → G12 · "làm sao quay về" → G13. G11 sửa ở **hàm dùng chung** (bảng nhãn enum, hàm thông báo lỗi), không vá từng màn. Lỗi vai/đại lượng/luật chặn (ba-flow-logic §2b) → handoff BA.

## 6. Decision patterns học từ user (seed RỖNG mỗi repo, LIVE-UPDATED)

> Repo mới: bảng này bắt đầu **trống** — mỗi repo tự học pattern riêng qua §4b (KHÔNG bê pattern lunar sang repo khác).
> Cột **Tần suất** `(×N, last <date>)`: tăng N mỗi lần lặp. Heuristic bị user mâu thuẫn → `[stale]` (giữ history). Advisor đọc bản mới nhất.

| Tình huống | User's pattern | Heuristic | Tần suất |
|---|---|---|---|
| (trống — điền khi học) | | | |
