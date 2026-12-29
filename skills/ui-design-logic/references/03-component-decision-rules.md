# 03 — Component Decision Rules: tra bảng, đừng tuỳ hứng

Mỗi loại nội dung có đúng một component phù hợp. Chọn sai không "xấu ngay"
nhưng tích tụ thành cảm giác "app này rối". Tra bảng trước khi đặt component.

## 1. Hiển thị tập hợp dữ liệu: table / list / card / map

| Dữ liệu | Component | Vì sao |
|---|---|---|
| Nhiều bản ghi, nhiều thuộc tính cần SO SÁNH/quét (đơn hàng, giao dịch) | **Table** | Mắt so sánh theo cột. Desktop ≥ 5 cột ok; mobile table → biến thành list card (xem 05) |
| Nhiều bản ghi, mỗi cái chỉ cần 2–3 thuộc tính, đọc tuần tự (thông báo, tin) | **List** | Nhẹ hơn table, không cần header |
| Ít bản ghi (≤ 12/trang), hình ảnh là thông tin chính (sản phẩm, dự án) | **Card grid** | Ảnh cần diện tích; > 20 card chữ là table trá hình — đổi sang table |
| Thuộc tính quan trọng nhất là VỊ TRÍ địa lý | **Map** + list đồng bộ | Map luôn kèm list/panel — map một mình không quét nhanh được |
| — quy tắc chứa: | **CẤM card lồng card** | Một tầng chứa duy nhất. Cần ranh giới bên trong → divider hoặc definition list. Cần lồng thật = khối đó đáng đứng riêng → quay lại screen map. Cùng câu chuyện với NT15 bậc 1 ở tầng code: thêm một lớp phải có người yêu cầu *(nguồn ý tưởng HM∩IMP-nested-cards · ép bởi 06 §2 MAJOR)* |
| 2–4 con số tổng quan (trần theo 02 §1 — nhà duy nhất của con số) | **Metric card** | 1 số chính + ngữ cảnh của chính nó (`/tổng`, `%`, delta ▲▼) — nén theo khe chuẩn ở 02 mục 5. Hai chỉ số KHÔNG liên quan thì tách card |

## 2. Cửa sổ con: modal / drawer / popover / page — cây quyết định

```
Nội dung là nhiệm vụ độc lập, cần URL/share/Back?            → PAGE riêng
Form/detail liên quan ngữ cảnh hiện tại, cần đối chiếu nền? → DRAWER (sheet trượt phải; mobile: bottom sheet)
Bắt user QUYẾT ĐỊNH trước khi tiếp tục (xác nhận xoá)?       → MODAL/DIALOG, ≤ 2 nút
Thông tin phụ gắn 1 phần tử (giải thích, mini menu)?         → POPOVER/TOOLTIP
Báo kết quả hành động, không cần phản hồi?                   → TOAST, tự tắt 4s (toast kèm Undo: 5s — khớp "Undo 5s" trong Action→Expectation 01 §7, đừng để Undo chết trước lời hứa)
```

Quy tắc cứng cho mọi loại:
- Modal CHỈ cho quyết định chặn (blocking). Form sửa dữ liệu → drawer (modal che mất ngữ cảnh user đang cần đối chiếu)
- Modal: 1 câu hỏi rõ, nút hành động đặt tên theo hành động ("Xoá đơn hàng" không phải "OK"), nút huỷ luôn bên trái nút hành động
- KHÔNG modal đè modal, không drawer đè drawer. Cần tầng 2 = nội dung đó đáng là page
- Mọi overlay đóng được bằng: nút X + Esc + click nền (trừ form dở dang → hỏi "Huỷ thay đổi?")
- Hành động phá huỷ (xoá, rời trang mất dữ liệu) bắt buộc confirm; hành động thuận nghịch KHÔNG confirm — dùng toast + Undo

## 3. Nhãn nhỏ: badge / tag / pill / dot

| Component | Dùng cho | Quy tắc |
|---|---|---|
| **Badge** (nền màu semantic) | TRẠNG THÁI hệ thống: Đang xử lý, Hoàn thành, Lỗi | ≤ 2 từ. Cùng 1 object: tập trạng thái cố định, mỗi trạng thái 1 màu cố định toàn app. Tối đa 1 badge trạng thái/hàng |
| **Tag** (nền neutral nhạt) | PHÂN LOẠI gắn nhiều cái: chủ đề, kỹ năng | Hiện ≤ 3, còn lại "+N" |
| **Dot** (chấm 8px + text) | Trạng thái trong ngữ cảnh chật (table dày, sidebar) | Thay badge khi badge làm hàng cao lên |
| **Count badge** (số trên icon) | Số việc chờ xử lý | > 99 hiện "99+". Số 0 thì ẨN badge |

Badge KHÔNG dùng để: nhấn mạnh text thường, làm button (badge không bấm được), chứa câu.
Quá 30% số hàng có badge đỏ/vàng = badge mất nghĩa cảnh báo → xét lại ngưỡng.

## 4. Text & title — nguồn "lệch lệch khó tả" số một

**Title (mọi cấp):**
- Cùng cấp = cùng dạng ngữ pháp. Menu toàn danh từ ("Đơn hàng, Khách, Báo cáo") hoặc page action toàn động từ — KHÔNG trộn "Đơn hàng / Quản lý khách / Xem báo cáo"
- Luôn 1 dòng. Dài quá → truncate "..." + tooltip full text, KHÔNG xuống dòng (1 title 2 dòng phá nhịp cả list)
- **Từ khoá phân biệt đứng ĐẦU** title/link/label — mắt user chỉ fixate ~2 từ đầu (11 ký tự đầu
  mang gần hết information scent — NN/g). "Báo cáo doanh thu Q2" chứ không "Q2 — bản báo cáo về doanh thu"
- Kỷ luật truncate: cắt SAU từ khoá phân biệt (model, cỡ, biến thể) — truncate mà mất từ phân biệt
  giữa các item trong list thì tệ ngang không có title (Baymard: 55% site cắt sai). Tag: max-width 200px rồi ellipsis
- Page title ≤ 35 ký tự; card/section title ≤ 25; menu item ≤ 15

**Đồng bộ hình dạng trong nhóm ngang hàng (tab bar, hàng button, menu, lưới card):**
- Quy trình BẮT BUỘC: chốt **label budget cho cả nhóm TRƯỚC** (số từ + số ký tự max, ví dụ
  tab bar mobile = 2 từ ≤ 10 ký tự) → rồi mới chọn từ ngữ cho TỪNG label vừa budget đó.
  Từ ngữ là biến thiết kế: đổi sang từ đồng nghĩa ngắn hơn, viết tắt đã quen (TV, SKU),
  bỏ từ thừa ("Quản lý đơn hàng" → "Đơn hàng") — KHÔNG lấy tên có sẵn rồi để UI chịu trận
- Cùng nhóm = cùng số dòng render ở viewport hẹp nhất: tất cả 1 dòng, hoặc (bất khả kháng)
  tất cả 2 dòng. CẤM trộn — 1 hàng tab có cái "Yêu cầu" 1 dòng cạnh cái "Cảnh báo TV" 2 dòng
  là bug hình dạng, phải sửa từ ngữ hoặc nới width tab, không được để nguyên
- Cùng nhóm = cùng cỡ từ: lệch tối đa 1 từ giữa label dài nhất và ngắn nhất
  ("Tài khoản / Sản phẩm / Hệ thống / Dữ liệu" ✓ — "Cài đặt / Quản lý cảnh báo thiết bị" ✗)
- Kiểm tra bằng RENDER thật ở viewport hẹp nhất (375px trong ma trận; spot-check 320px theo
  06 §1 — fail ở 320 cũng tính là fail), không kiểm tra bằng đếm
  ký tự trong code — tiếng Việt có dấu, cùng số ký tự vẫn lệch width
- Sentence case ("Báo cáo doanh thu"). Không Title Case, không VIẾT HOA (trừ viết tắt: SKU, VAT)
- Không chấm câu cuối title. Title không chứa giá trị động (đưa số vào metric, đừng vào title)

**Body & label:**
- Label form: danh từ ngắn, không dấu hai chấm, không "Vui lòng nhập..."
- Placeholder là VÍ DỤ ("vd: 0901 234 567"), không lặp lại label, không chứa hướng dẫn quan trọng (gõ là mất)
- Lỗi validate: nói cách sửa ("Số điện thoại cần 10 chữ số") không nói lỗi suông ("Không hợp lệ")
- Empty state — CÂU CHUẨN DUY NHẤT (00-rules.md và 01 trỏ về đây): 1 cụm ngắn nêu lý do
  ("Chưa có đơn") + 1 CTA hành động. CẤM văn thuyết minh cơ chế kiểu AI. Ngoại lệ duy nhất:
  bậc user MỚI được empty state = onboarding (1 CTA + checklist 2–3 bước, 01 §1)

**Số & ký tự:**
- Format locale nhất quán toàn app: vi-VN "2.450.000 ₫", ngày "11/06/2026" hoặc tương đối "3 giờ trước" — chọn 1 kiểu/ngữ cảnh, dùng mọi nơi
- Số lớn trong metric: rút gọn "2,4M" kèm tooltip số đầy đủ. Trong table: số đầy đủ căn phải
- Dùng "–" (en dash) cho khoảng, "—" cho trống dữ liệu trong table (không để ô trắng — user không biết là rỗng hay lỗi load)

## 5. Button

- 1 màn hình 1 primary (filled accent). Hành động phụ: outline. Hành động nguy hiểm: đỏ + confirm. Còn lại: ghost/menu
- Tên button = động từ + đối tượng ("Tạo đơn", "Xuất Excel"). Cấm "Submit", "OK", "Có/Không"
- Icon-only button bắt buộc tooltip. 1 hàng ≤ 3 button, thứ 4+ vào ⋯
- Trạng thái loading: spinner TRONG button + disable, giữ nguyên width (đừng cho button nhảy size)

## 6. Bộ trạng thái của control — trục KHÁC ma trận trạng thái màn hình

Ma trận 01 §4 là trạng thái MÀN HÌNH (login/trống/lỗi...); mục này là trạng thái CONTROL.
Sàn 5 cho mọi control tương tác: **mặc định · hover · focus nhìn thấy · active · disabled** —
cộng **loading** nếu control gọi mạng, cộng **lỗi** nếu control nhận input.
Hai câu hình học đi kèm (2 nguồn lỗi xô layout hay gặp nhất):
- `border-width` KHÔNG đổi giữa các state — đổi state bằng background/outline/shadow, không bằng
  viền dày lên (viền dày lên = mọi thứ quanh nó xê dịch 1px)
- Ô helper/lỗi dưới input GIỮ CHỖ SẴN 1 dòng kể cả khi trống — lỗi hiện ra không được đẩy cả form

[STACK] shadcn đã ship đủ bộ trạng thái này — dùng shadcn là đã đạt; chỉ phải tự lo khi custom
component (chart/map/canvas). *(nguồn ý tưởng HM-states sàn-5 + IMP-all-states · ép bởi 06 §2 BLOCK)*

## 7. Hành vi của table nghiệp vụ [DEF]

§1 chọn table, 02 §1 và §6 lo chiều cao hàng và căn cột; mục này là table PHẢN ỨNG thế nào.
Chỉ vẽ phần có AC hoặc nhu cầu thật (G3): không có việc làm hàng loạt thì không có cột checkbox.

- **Thứ tự từ trên xuống**: filter → toolbar → table → phân trang ở đáy
- **Chọn hàng loạt**: tick 1 hàng là thanh action hàng loạt hiện ra, kèm số hàng đang chọn
  và nút bỏ chọn. Vẫn ≤ 3 button, thứ 4+ vào ⋯ (§5). Bỏ tick hết thì thanh tự biến mất
- **Thanh đó hiện ra KHÔNG được đẩy hàng nào xê dịch** — hàng nhảy là cú click kế tiếp trúng nhầm đơn.
  Desktop: thay chỗ toolbar (cùng chiều cao) hoặc dính đáy màn hình; mobile: dính đáy
- **Checkbox ở header có 3 trạng thái**: chưa chọn / chọn một phần / chọn hết
- **Đang chọn hàng loạt thì khoá action của từng hàng** — hai đường làm cùng một việc là bấm nhầm
- **Action trên hàng**: 1–2 action → icon hiện thẳng (kèm tooltip, §5); từ 3 → menu ⋯
- **Sort**: bấm header, 3 trạng thái (không / tăng / giảm). Chỉ cột ĐANG sort hiện mũi tên thường trực;
  cột khác hiện khi hover hoặc focus, và cả header là `<button>` nên touch vẫn bấm được
- **Phân trang là mặc định**; đủ 1 trang thì ẩn thanh phân trang
- *(nguồn ý tưởng Carbon data-table + Ant data-list · kiểm ở 06 §2 MAJOR)*

## 8. Filter — áp dụng lúc nào, xoá thế nào [DEF]

| Tình huống | Cách áp dụng |
|---|---|
| Chọn 1 giá trị trong 1 nhóm, dữ liệu về nhanh | **Tức thì**: chọn là kết quả đổi, không nút |
| Hay chọn nhiều nhóm cùng lúc, hoặc dữ liệu về chậm | **Gom lại**: 1 nút "Áp dụng" |

- Các nhóm filter trong 1 màn chỉ dùng 1 cách. Trộn hai cách là user không biết kết quả đã đổi chưa
- **Ô tìm kiếm KHÔNG tính là filter ở luật trên**: gõ là tìm (chờ ngừng gõ ~300ms), không bắt bấm "Áp dụng"
- **Dùng "Áp dụng" thì lựa chọn CHƯA áp dụng phải nhìn thấy được**: có thay đổi chờ thì nút đổi sang
  viền + chữ accent kèm số thay đổi ("Áp dụng (2)") — KHÔNG tô đặc, vì 1 màn chỉ 1 primary (§5); không có
  thay đổi chờ thì nút như thường. Chip chỉ hiện filter ĐÃ áp dụng
- Mỗi nhóm nhiều lựa chọn có nút xoá của nhóm; từ 2 nhóm trở lên có thêm "Xoá tất cả".
  Xoá = về trạng thái mặc định ban đầu
- Filter nằm trong drawer/sheet/menu đang ĐÓNG thì nút mở phải hiện số filter đang bật, và xoá được
  mà không cần mở lại. Đây là ngoại lệ có lý do của "không kèm số đếm" (G3): thiếu nó user tưởng
  mất dữ liệu. Filter đang hiện thẳng thì KHÔNG kèm số
- Nhớ filter lần trước (01 §4) thì filter được nhớ cũng phải nhìn thấy được như trên
- *(nguồn ý tưởng Carbon filtering · kiểm ở 06 §2 MAJOR)*

## 9. Hành vi của form [DEF]

- **Báo lỗi khi RỜI ô (blur)**, không báo khi user còn đang gõ dở. Lỗi nằm dưới chính ô đó
  (chỗ đã giữ sẵn, §6) và ở lại tới khi sửa xong
- **Lỗi chỉ server biết** (trùng mã, hết hạn mức): 1 thông báo trong form + lỗi tại từng ô liên quan.
  Không dùng toast tự tắt cho lỗi form
- **Bắt buộc / không bắt buộc: chỉ đánh dấu loại ÍT HƠN.** Đa số bắt buộc → ghi "(không bắt buộc)" ở ô còn lại;
  đa số không bắt buộc → ghi "(bắt buộc)". Chọn 1 kiểu cho cả app
- **Nút gửi**: form dài KHÔNG disable vì thiếu dữ liệu — ô lỗi có thể nằm ngoài màn hình, user không biết
  vì sao nút chết; cho bấm rồi chỉ ra lỗi. Form ngắn thấy hết trong 1 màn thì được disable tới khi đủ
- **Đang gửi thì luôn disable** + spinner trong nút (§5) để không tạo trùng
- *(nguồn ý tưởng Carbon forms · kiểm ở 06 §2 MAJOR)*

## 10. Chọn control nhập liệu [DEF]

Máy suy ra được thì điền sẵn, đừng hỏi (G4). Phải hỏi thì tra bảng:

| User phải chọn | Control |
|---|---|
| Bật/tắt, có hiệu lực NGAY | **Switch** — nhãn nói rõ cái được bật; không kèm nút Lưu |
| Bật/tắt hoặc đồng ý, có hiệu lực khi GỬI form | **Checkbox** đơn |
| 1 trong 2–5 lựa chọn | **Radio** — thấy hết để so sánh |
| 1 trong > 5 lựa chọn | **Select** — xếp theo thứ tự có nghĩa |
| Nhiều trong ≤ 5 lựa chọn | **Nhóm checkbox** |
| Nhiều trong > 5 lựa chọn | **Multi-select** |

- Switch trong form có nút Lưu là sai: user không biết nó đã lưu chưa → đổi sang checkbox
- Các cài đặt phụ thuộc nhau → 1 nút Lưu cho cả nhóm, không áp dụng tức thì từng cái
- *(nguồn ý tưởng Ant data-entry + research-form, Carbon filtering · kiểm ở 06 §2 MAJOR)*
