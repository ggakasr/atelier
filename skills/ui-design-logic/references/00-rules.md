# 00 — Toàn bộ quy tắc theo nhãn

Phần "Quy tắc", "Triết lý", "Khi nào kích hoạt" và "Stack" của SKILL.md. Đọc trước bước 1 và mở lại ở bước 6 để soát.

## Triết lý

Design KHÔNG phải trang trí. Design là **chuỗi quyết định có logic, đi từ trên xuống**:

```
Ai dùng → họ đến để làm gì → cần bao nhiêu màn hình/flow
→ mỗi màn hình chứa gì (density budget) → dùng component nào (decision table)
→ trông ra sao (tokens, hoà màu logo) → chạy trên thiết bị nào (3 design con)
→ nghiệm thu bằng mắt (screenshot QA loop)
```

Cái đẹp là **hệ quả** của tính nhất quán + mật độ đúng + quyết định có lý do.
Cái xấu "lệch lệch khó tả" đến từ quyết định tuỳ hứng: title lúc dài lúc ngắn,
badge dùng bừa, popup vô tội vạ, logo chỏi màu. Skill này diệt sự tuỳ hứng.

## Khi nào kích hoạt

- User yêu cầu build/design bất kỳ UI nào (web, app, dashboard, landing, form, report)
- User chê UI hiện tại "xấu", "rối", "không đồng nhất", "chỏi" → diagnose bằng checklist 06
- Thêm màn hình/feature vào app đã có → đọc DESIGN-SPEC.md hiện có trước, tuân theo budget
- User đưa logo/brand color → chạy quy trình hoà màu (04)
- UI bị chê "nhìn như AI" → 06 §3 phân loại, case B thì đọc 13
- Landing/marketing page (`Type: marketing-public`), user đưa
  screenshot/URL tham khảo → đọc 08 (route theo Type; gate anti-slop đã nội hoá trong 06 §2 +
  hook 1d; màn `product` thì công cụ visual ngoài KHÔNG được đụng, xử lý bằng 06 §3)

## Quy tắc — 3 mức, xử theo nhãn (hội đồng 2026-08-13: hết trộn invariant với gu với stack)

Mỗi quy tắc mang đúng 1 nhãn. Vi phạm xử THEO NHÃN, không theo cảm giác:

- **[INV]** — bất biến usability/cấu trúc. Vi phạm là bug, BLOCK, không ngoại lệ.
- **[DEF]** — mặc định có căn cứ. Làm khác ĐƯỢC, nhưng phải có dòng trong design-spec mục
  `## Ngoại lệ đã duyệt` (template 01 §7) với lý do **AUDIENCE** hoặc **KỸ THUẬT**
  ("user thích/thấy gớm" không phải lý do — gu cấp project sống ở mục Anti-references của spec).
  Không có dòng ngoại lệ = vi phạm.
- **[STACK]** — convention của stack đã chọn. Chỉ áp khi project dùng stack đó.

**Kiến trúc & hành vi:**
- [INV] 1 màn hình = 1 nhiệm vụ chính = đúng 1 primary button
- [INV] Không design cho "user chung chung": spec khai báo **thang user** (public / mới / quen / power × role/tier), mỗi loại trả lời đủ 3 câu — *muốn thấy gì / sản phẩm truyền tải gì / thúc đẩy action tiếp theo gì*. Màn hình phục vụ ≥ 2 loại → có biến thể, cấm bản "trung bình cộng"
- [INV] Mỗi màn hình tối đa 1 nudge thăng cấp (upsell/mời đăng ký); cái USER CẦN luôn đứng trước cái SẢN PHẨM MUỐN
- [DEF] Phân bố info khi màn phục vụ ≥ 2 loại user: dùng công thức trọng số 0–3 của 01 §1b làm **công cụ tư duy** sinh biến thể — không phải gate; gate đo được là density budget (02 §1) và checklist 06
- [INV] Mỗi màn hình khai báo trong spec: **vào từ đâu → muốn gì → step tiếp theo mong muốn** — và step tiếp theo đó phải là element nổi bật nhất màn hình
- [INV] Màn hình chưa định nghĩa đủ trạng thái (chưa login / role / trống / đang tải / lỗi / dữ liệu cực đoan) = mới design một nửa
- [INV] Mỗi hành động chính có dòng "user kỳ vọng thấy gì ngay sau đó" (action → expectation) — tạo xong phải thấy cái vừa tạo, xoá xong phải có Undo
- [INV] Mobile bottom tabs / top nav hiển thị: ≤ 5 mục (M3 hard max). [DEF] Desktop sidebar: 5–7 mục cấp 1 + nhóm section collapse được — giới hạn thật là SỐ NHÓM và ĐỘ SÂU (≤ 2 cấp), không phải số link (NN/g: menu là recognition, broad-shallow thắng deep-narrow). Tab trong page: 2–6 tab, KHÔNG tab lồng tab
- [DEF] Core action của app: user chạm tới trong ≤ 3 click/tap từ màn hình chính

**Nhất quán text:**
- [DEF] Title cùng cấp = cùng ngữ pháp (cùng là danh từ hoặc cùng là động từ), luôn 1 dòng, không chấm câu cuối
- [INV] **Nhóm ngang hàng = đồng bộ HÌNH DẠNG label**: các label trong cùng 1 nhóm (1 hàng tab, 1 hàng button, 1 menu, 1 lưới card) phải cùng số dòng render (tất cả 1 dòng — hoặc tất cả 2 dòng nếu buộc phải thế) và cùng cỡ từ (chốt budget cho cả nhóm: ví dụ tab = 2 từ ≤ 10 ký tự, rồi CHỌN TỪ NGỮ cho vừa budget — đổi từ, viết tắt, cắt bớt). 1 nhãn không nhét vừa → sửa TỪ, không chấp nhận nhãn đó wrap riêng. Cấm trong cùng 1 nhóm: cái 1 dòng cái 2 dòng, cái 1 từ cái 4 từ, cái cụt lủn cái dài ngoằng — từ ngữ là biến thiết kế, không phải cái có sẵn phải chịu
- [DEF] Sentence case mọi nơi. Badge ≤ 2 từ. [INV] Số liệu luôn format theo locale

**Mật độ & thao tác:**
- [DEF] **Thang SPACING** (khoảng cách: padding/margin/gap) chỉ dùng 4/8/12/16/24/32/48/64/80/96px — số ngoài thang là bug (80/96 dành riêng cho khoảng giữa section lớn/landing). **Thang SIZING là thang riêng, KHÔNG phải vi phạm spacing**: chiều cao hàng table 40/48/56, touch target 44/48, control 36/40 — grep cổng máy chỉ soi prefix spacing (07 §5), cấm blanket-block mọi arbitrary px (hội đồng 2026-08-13: blanket từng đếm `min-h-[2.75rem]` = touch target 44px BẮT BUỘC thành "vi phạm")
- [DEF] "Nén trong widget, thoáng giữa widget": thông tin luôn đọc cùng nhau (hiện có/tổng, số/%, giá trị/xu hướng) nằm CÙNG 1 widget; 1 câu hỏi của user không được cần 2 widget để trả lời
- [DEF] 1 hàng button ≤ 3 cái; còn lại vào menu ⋯
- [INV] Hover KHÔNG BAO GIỜ là cách duy nhất làm một việc (touch không có hover)
- [INV] Touch target ≥ 44×44pt (iOS) / 48×48dp (Android); desktop được phép dày hơn mobile
- [DEF] **VỊ TRÍ theo Fitts, không chỉ cỡ**: primary đặt nơi tay/con trỏ ĐANG Ở sau bước trước — cuối form (ngay dưới field cuối), mobile thì vùng dưới trong tầm ngón cái (sticky bottom bar cho màn có 1 nhiệm vụ); action phá huỷ KHÔNG đứng sát primary (cách ≥ 1 control hoặc vào menu ⋯) và không cùng màu nhấn. Action dùng liên tục đặt ở mép/góc màn (mép = target vô hạn chiều sâu). *(nguồn ý tưởng Laws of UX — Fitts's Law)*
- [INV] **Focus ring là bất khả xâm phạm**: `outline: none`/`focus:outline-none` CHỈ hợp lệ khi cùng element có vòng thay thế (`focus-visible:ring-*` hoặc outline khác 0). Dùng `:focus-visible` chứ không `:focus`; vòng focus không transition. Người dùng bàn phím không có con trỏ — huỷ trắng focus là chặn hẳn họ. *(nguồn ý tưởng HM∩IMP-focus · ép bởi hook 1d-e BLOCK + 06 §2)*
- [INV] **Thứ bấm được phải là thẻ bấm được**: `onClick` trên `div/span/li/td` thiếu `role`+`tabIndex`+`onKeyDown` là vi phạm — và cách sửa mặc định là đổi sang `<button type="button">`, không phải dán `role="button"` cho đủ lễ. *(nguồn ý tưởng IMP-semantic-html · ép bởi hook 1d-f BLOCK + 06 §2)*

**Visual:**
- [DEF] 1 neutral ramp + 1 accent + 4 màu semantic (+ 1 categorical palette RIÊNG cho chart nếu app có chart nhiều series — 04 §1). Logo xử lý theo 04, không nhét thô
- [INV] Text contrast ≥ 4.5:1 (chữ lớn ≥ 24px: ≥ 3:1). Dark mode phải được kiểm tra, không phải "để sau"
- [DEF] **Thứ bậc bằng cách HẠ cái phụ, không phóng cái chính**: muốn 1 thứ nổi thì làm nhạt/nhỏ/mảnh những thứ quanh nó trước khi phóng to nó. Chữ có đúng **3 mức màu**: chính `*-900` / phụ `*-500` / mờ `*-400` (chỉ cho meta không cần đọc, vẫn đạt contrast) — không thêm mức thứ 4. Thứ bậc tạo bằng weight + màu trước, cỡ chữ sau cùng. **Giá trị trước, nhãn sau**: dữ liệu tự nói được thì bỏ nhãn ("12 đơn chờ" thay vì "Đơn chờ: 12"; email/số điện thoại không cần nhãn); nhãn bắt buộc thì cho nó nhỏ + màu phụ, giá trị mới là thứ đậm. Button theo 3 bậc của 03 §5 (filled / outline / ghost) — bậc thấp nhất trông như link. *(nguồn ý tưởng Refactoring UI — Hierarchy is everything)*
- [DEF] **FONT — mặc định SYSTEM FONT STACK**: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif` (native, có sẵn tiếng Việt, không tải Google Fonts). Số: system mono + tabular-nums. UI nghiệp vụ/nội bộ: không serif/display trang trí, không font "cá tính".
  **Đường làm khác (đúng cơ chế [DEF], không thương lượng bằng mồm):** font riêng chỉ khi (a) user chỉ đích danh font, HOẶC (b) design-spec có dòng `## Ngoại lệ đã duyệt` với lý do audience/kỹ thuật đọc được — vd ForFish: subset `vietnamese` đủ dấu + nét đậm cho UI chữ to ≥18px ngoài nắng. Lý do "trendy/đẹp" → từ chối, giữ system stack.
  Gu của user cụ thể ("thấy gớm font X" — 2026-07: Be Vietnam Pro / Plus Jakarta Sans / Fraunces) ghi vào mục **Anti-references** của design-spec project đó — KHÔNG phải luật toàn cục: cùng font đó ở project khác với audience khác có thể là lựa chọn đúng (hội đồng 2026-08-13, case ForFish).
- [DEF] **KHÔNG viết chữ giải thích kiểu AI trên UI** — bỏ subtitle/hint/marketing dạng câu văn thuyết minh. UI sản phẩm thật chỉ có NHÃN chức năng ngắn (nút, tiêu đề, cột), không có văn diễn giải "cái này để làm gì". Empty state theo câu chuẩn 03 §4: 1 cụm ngắn + 1 CTA, cấm văn thuyết minh (bậc user Mới được checklist onboarding).
- [DEF] **IA — tổ chức theo ĐỐI TƯỢNG/BỘ PHẬN, không theo khái niệm trừu tượng** (user 2026-07: "phòng điều khiển nhà máy là quần què gì"). Hệ nội bộ nhiều phòng ban → mỗi bộ phận là 1 không gian làm việc có Dashboard KPI riêng (con số bộ phận đó quản lý) + thao tác vào/ra của nó; lãnh đạo có 1 Dashboard tổng rollup. Đừng ép user vào mô hình flow trừu tượng của mình.

## Stack — [STACK] convention, áp khi project đã chọn stack này

React + Tailwind CSS + shadcn/ui (mặc định cho project mới không ràng buộc). Component chuẩn
(button, card, dialog, form, table, tabs, sheet, dropdown) BẮT BUỘC dùng shadcn — cấm tự viết lại từ đầu.
Lý do: floor quality. Component shadcn đã được con người tinh chỉnh spacing/contrast/states;
tự viết là mở cửa cho sự tuỳ hứng quay lại. Chỉ custom khi shadcn không có loại đó
(chart, map, canvas) — và khi custom thì phải tuân token 04.

Dự án không phải React (HTML tĩnh, Vue): vẫn áp dụng nguyên pipeline + token,
thay shadcn bằng component tự viết theo đúng spec trong 03/04.
