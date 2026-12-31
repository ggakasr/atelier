# 13 — Hướng hình: để màn trông như của đúng sản phẩm này

00–06 là SÀN: hết lỗi, đúng cấu trúc. File này là phần vượt sàn: chọn một hướng hình có lý do rồi soát xem
nó có ra "mặt mặc định của AI" không. Mâu thuẫn thì theo thứ tự: [INV] → Sổ đã chốt và Ngoại lệ đã duyệt của
design-spec → mọi luật ở 00–06 → file này.

## 1. Khi nào làm

| Việc | Làm gì |
|---|---|
| App mới, landing, "làm lại" | §2 → §5 |
| UI có sẵn bị chê ("xấu", "nhạt", "nhìn như AI") | 06 §3 phân loại TRƯỚC; chỉ case B mới làm §2 → §5 |
| Thêm màn vào app đã có | KHÔNG chọn hướng mới. Theo token và mẫu đang có, chỉ soát §3 và §4 |
| Sửa nhỏ một component | Bỏ qua file này |

Đổi màu nhấn, font, bo góc của cả app đang chạy vẫn là RED (07 §4): đề xuất, đợi user chọn.

## 2. Chốt hướng TRƯỚC khi viết token [DEF]

Ghi mục `## Hướng hình` trong design-spec, mỗi dòng một câu. Suy từ ba-spec, logo và app đang có; không suy ra
được thì ghi giả định, đừng hỏi điều đọc được.

1. **Luận điểm**: màn này làm đúng một việc gì, cho ai.
2. **Tính cách**: 2–3 từ cụ thể ("điềm, chính xác, hơi ấm"). Cấm từ hợp với mọi app: hiện đại, sạch, tối giản, cao cấp.
3. **Chất liệu**: thứ có thật trong nghề của user (sổ hàng, hải đồ, phiếu cân, bảng ca trực). Nó quyết định sắc của
   neutral, màu nhấn, hình minh hoạ. Có logo màu thì accent và neutral theo 04 §2, chất liệu chỉ lo phần còn lại.
4. **Token gọn**: 4–6 màu có vai kèm số contrast; chữ theo luật FONT ở 00; bộ bo góc theo 04 §4.
5. **Điểm nhấn**: MỘT chi tiết chỉ sản phẩm này có, và vì sao. Độ táo bạo dồn vào đó, xung quanh im lặng.

**Phép thử đổi tên**: thay tên sản phẩm bằng một sản phẩm khác cùng loại. Hướng vẫn dùng nguyên được thì đó là mặc
định, không phải lựa chọn. Sửa ít nhất một dòng rồi thử lại.

**Chốt duyệt hình, DỪNG ở đây** khi đổi hình lớn: app/landing mới, làm lại bộ mặt cả app hoặc nhiều màn, hoặc thêm một
phong cách minh hoạ/đồ hoạ mới (kể cả game); và khi user muốn chọn. Phác 2–3 hướng KHÁC NHAU về bố cục và chất liệu (không phải cùng
bố cục đổi màu), trên cùng một màn chính, cùng dữ liệu thật. Đưa ảnh cạnh nhau, nêu hướng khuyến nghị và lý do.
Kết thúc lượt và đợi user chọn; chưa chốt thì chưa dựng các màn còn lại, cũng không giao cho subagent dựng.

- "Làm hết đi", "do them all", "đồng ý" với một danh sách việc là duyệt VIỆC, chưa phải duyệt HÌNH: vẫn dừng.
- Chỉ bỏ qua khi user nói rõ không cần hỏi về hình ("không cần hỏi lại", "tự chọn giúp tôi") hoặc đã chọn hướng từ trước:
  dùng hướng đó hoặc hướng khuyến nghị, ghi vào `## Assumptions`.
- Sửa lỗi, chỉnh nhỏ, thêm màn theo mẫu đang có: không dừng.

Màn `product`: cá tính nằm ở màu, chữ tiêu đề, giọng, biểu đồ và một hai khoảnh khắc. Điều hướng, nút, form, bảng
giữ đúng thói quen người dùng; lạ ở đó là lỗi, không phải cá tính.

## 3. Làm cho có thứ bậc [DEF]

- **Một điểm nhìn chính mỗi màn** (con số chính, bản đồ, ảnh, danh sách việc): khoảng 25–40% màn đầu, nửa trên,
  ở màn density M; màn L và H theo 02 §1. Cỡ số theo 04 §3. Điểm nhìn chứa hoặc dẫn thẳng tới step tiếp theo, và step
  đó vẫn là phần tử nổi bật nhất (00 [INV]). Hai khối cùng "hét" là không có điểm nhìn.
- **Ba tầng**: khối chính, nội dung, phụ. Hai tầng liền nhau khác nhau rõ ở cỡ, độ đậm hoặc màu; màu chỉ dùng 3 mức của
  00 và chữ cần đọc luôn đạt 4.5:1.
- **Khoảng giữa khối lớn hơn hẳn khoảng trong khối**, theo thang 02 §2 (trong nhóm 12–16, giữa nhóm 24–32). Khoảng trên tiêu đề lớn hơn
  khoảng dưới nó. Gom bằng khoảng trắng trước, viền chỉ khi khoảng trắng không đủ.
- **Một hệ**: nút theo 3 bậc của 03 §5, mỗi bậc một kiểu, một công thức thẻ. Thẻ cùng loại cùng hình dạng, cùng chiều cao.
- **Màu của loại số liệu giữ nguyên giữa các màn.**
- **Đổi bố cục theo khổ**: từ 768px dùng bề ngang có chủ đích theo bảng 05 §2 (form vẫn 1 cột), không kéo giãn bản điện thoại.

## 4. Từ chối theo mặc định [DEF]

Gặp thì dựng lại, trừ khi có dòng trong `## Ngoại lệ đã duyệt`. Phần đã có ở 06 §2 (gradient trang trí, chữ
gradient, emoji làm icon, số bịa, hero + 3 card, card lồng card) không nhắc lại ở đây.

- Nhãn nhỏ in hoa đặt trên mọi tiêu đề (eyebrow).
- Vạch màu dọc một cạnh của khối bo góc: dùng nền nhạt, viền đủ bốn cạnh hoặc icon đứng đầu.
- Đánh số 01/02/03 khi thứ tự không mang thông tin.
- "Số to, nhãn nhỏ, dải số phụ" ở đầu trang khi số đó không giúp user quyết gì (G12).
- Sparkline, vòng tiến độ, khối bo góc có bóng đứng thay cho nội dung thật.
- Chữ mono để "trông kỹ thuật"; chỉ dùng cho mã, ID, số đo.
- Bóng cứng lệch `4px 4px 0` ngoài phong cách cố ý.
- Ba bộ mặt AI hay ra: nền kem + chữ có chân + nhấn đất nung · nền gần đen + một màu neon · báo giấy kẻ mảnh, góc
  vuông, cột dày. Dùng được khi có lý do bắt rễ từ sản phẩm (§2 dòng 3), không dùng vì quen tay.
- Nền sáng hay tối chọn theo thói quen ngành: chọn theo nơi dùng thật (ngoài nắng, phòng trực đêm).

## 5. Soát

1. **Đo**: `node <skill-dir>/ui-fingerprint.js <thư mục UI>` trước và sau khi làm lại. Số tăng thì phải nói được lý do.
   Script đọc class Tailwind và CSS thuần (cỡ chữ, độ đậm, bo góc, bóng, màu), chỉ đếm, không phán đẹp xấu; ra 0 không có nghĩa là đẹp.
2. **Nhìn** từng ảnh, trả lời theo thứ tự, sửa câu sai đầu tiên trước: chỉ ra được điểm nhìn chính? tách được ba tầng?
   thẻ cùng loại cùng hình? màu nhấn dưới 10%? khoảng giữa khối lớn hơn hẳn trong khối? dữ liệu như thật?
3. **Bỏ một món**: tìm một thứ bỏ đi mà không mất gì. Không có thì nói màn đã gọn.
4. **Nêu bằng số**: "chữ thân #999 trên trắng 2.8:1, đổi #595959 thành 7.0:1", không nói "sửa tương phản".
5. **Nói cái gì không kiểm được** từ thứ đang có (ảnh chụp không chứng minh cử chỉ, focus hay contrast).

Sửa quá tay cũng hỏng: luật để app dễ dùng, không để app nào cũng giống nhau. Một công cụ cố ý trầm lặng có thể đã
đúng; khi đúng thì nói thế và dừng.

*Nguồn ý tưởng: ai-simple v1.42.0 (09, 11, 12), qua đó là Impeccable, taste-skill và Apple Design Skill; ghi công ở
NOTICE.md.*
