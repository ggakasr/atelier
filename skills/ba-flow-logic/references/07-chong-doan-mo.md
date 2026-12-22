# 07 — Chống đoán mò

Chứa §2b và phần Elicitation (§5) của SKILL.md. Đọc ở B0b, trước khi viết dòng spec đầu tiên. Mẫu và bảng: `06-nguon-su-that-tu-dien-dai-luong.md`.

## 2b. Chống đoán mò — kiểm TRƯỚC khi viết từng dòng spec [INV] (ai-simple v1.26 G1–G7)

Lỗi BA thật hiếm khi là thiếu mục; là AI lấp chỗ trống bằng đoán rồi viết thành luật (bịa persona/vai, tự chốt luật chặn/xoá, đếm sai đại lượng). Chi tiết + mẫu: `references/06`.

- **Nguồn (G1, G3)**: mọi khẳng định về user/nghiệp vụ/bước/rule gắn 1 nhãn `[chủ dự án <ngày>]` · `[code: path]` · `[dữ liệu]` · `[văn bản]` · `[GIẢ ĐỊNH]`. Không truy được ai đòi thì bỏ ("cho đầy đủ", "để mở rộng sau" không phải nguồn). `[GIẢ ĐỊNH]` chỉ được sinh mặc định nhẹ, đảo ngược được, và phải nằm trong §0 — KHÔNG thành rule/token/test/ràng buộc thiết kế. Tả user bằng bối cảnh quan sát được (thiết bị, đang làm gì, % online), không nhân khẩu học tưởng tượng.
- **Vai (G2)**: mỗi vai trả lời 3 câu — ai trả tiền · ai chịu trách nhiệm pháp lý/tài sản · ai bảo lãnh danh tính. Mặc định: ít vai nhất; vai đặc quyền do người duyệt cấp, không tự chọn; vai đã chọn không đổi tự do; dữ liệu tài sản chỉ chủ tài sản xem/sửa.
- **Đại lượng (G4)**: mỗi con số có dòng trong Từ điển đại lượng đủ 6 ô (đơn vị đếm · kỳ · nguồn · null hiển thị — KHÔNG BAO GIỜ là 0 · khoá chống trùng · đơn vị đo) + ≥1 AC chạy trên số thật (một tỉnh/tàu/kỳ cụ thể kèm số kỳ vọng).
- **Mơ hồ (G5)**: chọn mặc định NHẸ, đảo ngược được — cảnh báo thay chặn · ẩn thay xoá · nháp thay nộp · cho qua kèm ghi nhận thay từ chối — và ghi vào §0. CẤM tự "quyết định BA" cho luật chặn/xoá/điểm/tiền/quyền.
- **Từ vựng (G6)**: 1 khái niệm = 1 tên. Bảng Từ vựng (tên dùng · nghĩa · tên CẤM) chốt trước flow; flow, AC, nhãn UI, tên biến dùng đúng nó.
- **Spec ngắn (G7)**: ghi TRẠNG THÁI HIỆN TẠI, lịch sử để git (cấm tường comment `re-verified`; sửa = THAY câu cũ, không chồng "ĐÍNH CHÍNH"). §0 "Quyết định cần chủ dự án" ≤7 dòng — vai/quyền, chặn hay cảnh báo, ai trả tiền, cái bị bỏ, giả định đang gánh — đọc mục này là đủ duyệt. Quyết định chủ dự án đã chốt → §Sổ đã chốt (ngày, lời nguyên văn, luật, thứ canh). Việc lớn/chưa chắc: lát mỏng chạy được trước, spec đầy đủ sau.

## Elicitation (§5 của SKILL.md)

**Elicitation (solo+AI):**
- Hỏi **1 lượt gộp**, fail-closed: thiếu info → chọn giả định an toàn (mặc định nhẹ theo §2b, không tự chốt luật chặn/xoá/tiền/quyền) + ghi **Assumptions** và §0, KHÔNG hỏi lặt vặt. Chỉ **RED** (sửa/xoá AC-flow mà downstream đang phụ thuộc) mới dừng hỏi đúng 1 câu gộp.
- **Ngân sách câu hỏi** (atelier): spec có tối đa **3** điểm `[NEEDS CLARIFICATION]` còn mở; mọi chỗ khác chọn mặc định hợp lý và ghi vào **Assumptions**. Khi buộc phải hỏi user: tối đa **5** câu, hỏi **từng câu một**, mỗi câu kèm **phương án khuyến nghị + 1 dòng lý do** (user chỉ cần trả lời "ok"), và **ghi câu trả lời vào spec ngay** — không để dồn cuối.
- **ID truy vết** (atelier): mỗi requirement có ID `FR-###`, mỗi success criterion có `SC-###` (§1/§8 ba-spec). ID ổn định, **không đánh số lại**, work-order trích đúng các ID này.

## Bảy bệnh của spec

**Spec tốt là hệ quả của tính hướng-đích.** Spec xấu — luồng treo, bỏ dở, lỗi — đến từ: viết chung chung, không định hướng, không mục tiêu, rối rắm, cross nghiệp vụ của user khác lung tung. Skill này diệt 6 bệnh đó bằng **rubric tối ưu** (§4, áp ở bước B5) và **owner-user bắt buộc cho mọi nghiệp vụ**. Bệnh thứ 7 nặng hơn cả: **lấp chỗ trống bằng đoán mò rồi viết thành luật** — chặn bằng §2b.
