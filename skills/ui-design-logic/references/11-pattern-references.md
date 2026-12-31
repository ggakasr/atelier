# 11 — Mẫu tham chiếu: chép flow đã được hàng triệu người tập dùng

G5 bắt mỗi màn khai **Mẫu tham chiếu**. File này trả lời "lấy mẫu ở đâu, chép cái gì".
Lý do (Jakob's Law): user dành phần lớn thời gian ở app KHÁC — họ mong app của ta chạy giống
những app họ đã quen. Chế tương tác mới là bắt họ học lại.

## 1. Chọn mẫu — 3 bước

1. **Mẫu từ app user ĐANG dùng hằng ngày** thắng mẫu "đẹp nhất ngành". User Việt văn phòng: Zalo,
   Shopee, ngân hàng số, Google Sheets/Drive; user nội bộ nhà máy: Zalo + Excel. Hỏi/ghi trong spec.
2. **Chép CẤU TRÚC, không chép DA**: thứ tự bước, vị trí primary, cách lọc, cách báo lỗi, đường Undo —
   KHÔNG chép màu, font, logo, minh hoạ, text marketing (đó là thương hiệu của họ; token vẫn theo 04).
3. Ghi 1 dòng vào cột Mẫu tham chiếu: `<app> — <màn/flow> — chép <cái gì>`.
   Vd: `Shopee — giỏ hàng — chọn từng dòng + tổng tiền sticky đáy + 1 nút Mua`.
   Lệch mẫu ở điểm nào thì ghi lý do ngay dòng đó.

## 2. Catalogue theo loại flow (điểm khởi đầu, không phải luật)

| Flow | App tham chiếu hay chép | Thứ đáng chép |
|---|---|---|
| Đăng ký / onboarding | Duolingo, Notion, Linear | Cho làm/nếm giá trị trước khi xin account; mỗi bước 1 câu hỏi; progress rõ |
| Đăng nhập | Google, Slack | Email trước, mật khẩu/mã sau (2 bước); magic link/OTP; "Quên mật khẩu" ngay cạnh ô |
| Checkout / thanh toán | Shopee, Stripe Checkout, Apple Pay | Tổng tiền luôn thấy; ít field nhất; địa chỉ/thẻ đã lưu chọn 1 chạm; xác nhận rõ trước khi trừ tiền |
| Cài đặt | iOS Settings, GitHub Settings | Nhóm theo đối tượng; đổi là lưu (toggle) hoặc 1 nút Lưu cho cả nhóm — không trộn |
| Tìm kiếm + lọc | Shopee, Airbnb, Linear | Ô tìm luôn thấy; chip lọc đang bật hiện ở trên kết quả + xoá từng cái; số kết quả |
| Danh sách / bảng nghiệp vụ | Linear, Google Sheets, Airtable | Hàng mật độ cao; chọn nhiều + action hàng loạt; phím tắt; sort ở header |
| Dashboard | Stripe Dashboard, Vercel | Vài số chính + xu hướng; bấm số ra danh sách chi tiết |
| Empty state | Linear, Notion, Dropbox | 1 câu ngắn + 1 CTA tạo cái đầu tiên (03 §4) |
| Chat / thông báo | Zalo, Slack | Mới nhất ở đáy (chat) / ở đỉnh (thông báo); đánh dấu đã đọc; nhóm theo ngày |
| Form dài / wizard | TurboTax, Typeform, ngân hàng số mở tài khoản | Chia bước có progress (01: flow > 5 bước → wizard); lưu nháp; quay lại không mất dữ liệu |
| Undo thay xác nhận | Gmail ("Đã xoá · Hoàn tác"), Google Drive | Toast có Undo vài giây thay hộp "Bạn chắc chứ?" (G4) |

## 3. Nguồn tra cứu mẫu

- **Mobbin** (mobbin.com): thư viện screenshot + flow thật của app iOS/Android/web, tìm theo flow
  ("onboarding", "checkout", "filter"). Cần tài khoản (bản đầy đủ trả phí). Agent CHỈ mở khi user đã
  đăng nhập sẵn trong trình duyệt của họ; không tự tạo tài khoản, không tải ảnh về dùng trong sản phẩm —
  chỉ đọc để rút cấu trúc, ghi kết quả vào cột Mẫu tham chiếu.
- **Nguồn khác, chọn theo loại màn** (gợi ý điểm bắt đầu; chưa kiểm giá và điều khoản, quy tắc truy cập như Mobbin):
  - App, dashboard, công cụ nội bộ: Refero (tìm theo component: sidebar, bảng giá, bộ lọc), SaaSFrame.
  - Landing (`marketing-public`): Land-book, Lapa Ninja.
- **Không lấy bố cục app từ Dribbble**: nhiều bản vẽ ý tưởng chưa từng chạy với dữ liệu thật. Awwwards chỉ hợp landing.
- Không có Mobbin: mở trực tiếp app/web tham chiếu (bản công khai), hoặc dựa catalogue §2 + Material 3 /
  Apple HIG pattern pages.
- Ảnh/screenshot tham chiếu là dữ liệu bản quyền của bên khác: dùng để học cấu trúc, không nhúng vào
  UI, không đưa vào repo.
