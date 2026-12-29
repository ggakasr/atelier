# 14 — Chữ trên màn: rõ, gọn, không giọng máy

Độ dài, ngữ pháp và hình dạng nhãn đã có ở 03 §4. File này lo NỘI DUNG câu chữ. Thuật ngữ nghiệp vụ lấy từ ba-spec,
không tự đổi. Mọi mục là [DEF] trừ khi ghi khác; mâu thuẫn với 00–06 thì 00–06 thắng.

## 1. Trước khi viết

Với mỗi trạng thái, quyết theo thứ tự: (1) điều user cần biết ngay; (2) việc làm được tiếp theo; (3) bối cảnh, chỉ khi
nó đổi quyết định. Mỗi ý nói một lần: tiêu đề nói rồi thì dòng dưới phải thêm điều mới hoặc bỏ.

## 2. Viết theo chức năng

| Chỗ | Cách viết | Tránh |
|---|---|---|
| Nút, link | Động từ + đối tượng: "Lưu báo cáo". Một việc giữ một từ suốt luồng: nút "Đăng" → "Đã đăng" | "OK", "Gửi" mơ hồ, "Bấm vào đây" |
| Xoá, phá huỷ | Đảo được: làm luôn + Hoàn tác (G4). Không đảo được: câu hỏi và nút cùng gọi tên việc: "Xoá 3 đơn?" → [Huỷ] [Xoá 3 đơn] | "Bạn có chắc không?" [Có] [Không] |
| Form | Nhãn luôn hiện; placeholder chỉ là ví dụ; yêu cầu định dạng nói TRƯỚC khi gửi | Placeholder thay nhãn |
| Lỗi | Cái gì hỏng · vì sao nếu biết · làm gì tiếp. Nằm cạnh chỗ lỗi | Mã lỗi (G11), trách user, đoán nguyên nhân |
| Đang tải | Gọi tên việc: "Đang tải danh sách đơn". Có tiến độ thật mới hiện tiến độ | Phần trăm bịa |
| Trống | Phân biệt 5 kiểu: lần đầu · lọc không ra · tìm không ra · không đủ quyền · lỗi. Mỗi kiểu một cụm + một bước tiếp | Một câu "Không có dữ liệu" cho cả năm |
| Thành công | Xác nhận điều đã xong, ngắn | "Tuyệt vời! 🎉" cho việc hằng ngày |
| Nút chỉ có icon | Tên cho trình đọc màn hình, khớp với tooltip | Bỏ trống |

Tiền, xoá, mất quyền, riêng tư: viết nghiêm túc, không đùa. Câu có biến viết trọn câu, không ghép mảnh.

## 3. Dấu hiệu chữ máy viết

Một dấu hiệu lẻ chưa nói gì; nhiều dấu hiệu cùng lúc mới là tín hiệu.

- **Cấm, một lần đã là lỗi:** chữ sót lại (`lorem ipsum`, `{{…}}`, `TODO`, `[Tên công ty]`, `**` hiện trên màn, "Hy vọng
  điều này giúp ích"); số, lời khen của khách hay chi tiết bịa (06 §2 BLOCK); câu mẫu "Trong thế giới số ngày nay",
  "Hãy cùng khám phá", "Không chỉ là X mà còn là Y"; màn tự nói về mình ("Phần này cho thấy…").
- **Từ sáo, cấm ở màn `product`, tối đa một ở landing:** liền mạch, mạnh mẽ, toàn diện, vượt trội, đột phá, nâng tầm, tiên
  tiến, giải pháp hàng đầu, tối ưu hoá trải nghiệm, khai phá tiềm năng. Mỗi từ đang che một sự thật: "liền mạch" → số
  bước; "nhanh chóng" → bao lâu. Viết sự thật đó. Không có sự thật thì bỏ câu. Từ dùng đúng nghĩa đen của nghề thì giữ.
- **Lặp mới là lỗi:** tiêu đề hai mảnh "Nhanh. Gọn."; chuỗi "Không giấy tờ, không chờ đợi"; câu hỏi tự trả lời; gạch
  ngang dài khắp nơi; mũi tên sau mọi link; đoạn văn landing nào cũng dài y nhau
  (không áp cho nhãn và thẻ cùng lưới, chúng PHẢI đều).

**Sửa quá tay:** bỏ từ sáo rồi thay bằng từ "điềm tĩnh" cũng sáo; bị bảo "cụ thể lên" rồi bịa số. Cách đúng luôn là một
sự thật được cấp; thiếu thì để câu thường và liệt kê cho user thứ cần cung cấp.

**Để yên:** câu đúng ngữ pháp bình thường, danh sách ba mục khi có ba thứ thật, chữ chính khách hàng viết.

## 4. Landing: sự thật trước, giọng sau

Lập bảng trước câu đầu tiên: sản phẩm là gì (không tính từ) · cho ai, không cho ai · họ đang dùng gì thay thế · điểm khác
có bằng chứng · con số kèm nguồn · một giới hạn thật. Ô trống thì phần đó co lại, không để ngoặc vuông lên màn.

Phép thử: đặt câu lên trang của ba doanh nghiệp khác nghề. Vẫn hợp thì câu chưa nói gì về khách hàng này.
Giá, câu hỏi thường gặp, form, lỗi: viết trơn, ngắn; giọng thương hiệu để ở tiêu đề.

*Nguồn ý tưởng: ai-simple v1.42.0 (14), qua đó là Impeccable và taste-skill; ghi công ở NOTICE.md.*
