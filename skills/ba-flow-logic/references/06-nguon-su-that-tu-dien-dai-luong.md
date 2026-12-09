# 06 — Nguồn sự thật + Từ điển đại lượng + thang mặc định nhẹ

Mở rộng SKILL §2b (ai-simple v1.26, G1/G2/G4/G5). Dùng ở bước B0b và B6.

## 1. Gom sự thật trước khi viết (B0b)

Đọc theo thứ tự, mỗi thứ tìm được gắn đúng 1 nhãn:

| # | Nguồn | Tìm ở đâu | Nhãn |
|---|---|---|---|
| 1 | Lời chủ dự án | tin nhắn hiện tại, memory, thân commit (hay trích nguyên văn), Sổ đã chốt của spec cũ | `[chủ dự án YYYY-MM-DD]` |
| 2 | Văn bản | luật, quy chế, hợp đồng, biểu mẫu | `[văn bản: tên §]` |
| 3 | Dữ liệu thật | bảng DB (chỉ đọc), file export, số liệu mẫu | `[dữ liệu: bảng/truy vấn]` |
| 4 | Code + màn đang chạy | route, component, rule hiện có | `[code: path]` |
| 5 | Không có nguồn | — | `[GIẢ ĐỊNH]` |

Chỉ đọc, ví dụ: `git log --format='%h %ad %s%n%b' --date=short -- <vùng>` rồi lọc "chốt / bỏ / đừng / không cần"; `grep -rn "Sổ đã chốt" -A30 docs/app-map/`.

`[GIẢ ĐỊNH]`: được thành mặc định nhẹ (cảnh báo, ẩn, nháp, giá trị mặc định đổi được); KHÔNG được thành rule R, token, test canh, quyền hay chặn. Giả định nào đang gánh một quyết định thì lên §0.

Tả user bằng bối cảnh, không nhân khẩu học:

| Sai | Đúng |
|---|---|
| "ngư dân 40–60 tuổi, tay ướt" → luật chữ to | "Android tầm trung, online ~90% thời gian `[chủ dự án]`" |
| "cán bộ lớn tuổi cần giao diện đơn giản" | "cán bộ tỉnh nộp báo cáo quý theo biểu mẫu X `[văn bản]`" |

Cỡ chữ, cỡ nút, mật độ là việc của design (mặc định nền tảng), không suy từ tuổi.

## 2. Vai và quyền (G2)

Mỗi vai một dòng, đủ cột: ai trả tiền · ai chịu trách nhiệm (pháp lý/tài sản) · ai bảo lãnh danh tính · cấp bởi · đổi được không. Ví dụ: Chủ tàu = chủ tàu trả, tàu đứng tên chịu, SĐT + giấy tờ tàu bảo lãnh, tự đăng ký, không đổi tự do. Thu mua = doanh nghiệp chịu, nhân viên duyệt, **do nhân viên cấp**.

## 3. Từ điển đại lượng (G4)

```markdown
| Đại lượng | Đơn vị đếm | Kỳ | Nguồn | Null hiển thị | Khoá chống trùng | Đơn vị đo |
|---|---|---|---|---|---|---|
| Số vụ vi phạm | vụ (không phải dòng) | luỹ kế từ đầu năm, giờ VN | cases JOIN violations | "chưa khai" | case_id | — |
```

- **Đơn vị đếm**: có hai cách đếm hợp lý (lượt/tàu, dòng/vụ) thì nêu cách chọn + nguồn; không có nguồn thì chọn cách bảo thủ và đưa lên §0.
- **Null**: 0 nghĩa là "đã khai, bằng 0". Chưa khai thì hiện "chưa khai"/"—" và không cộng vào tổng như 0; chấm điểm không phạt ô mà hệ thống tự điền 0.
- **Chống trùng**: hồ sơ mang sang kỳ sau, bản ghi sinh đôi, thực thể chưa đăng ký. Nêu khoá duy nhất.
- **Kỳ**: mốc đầu/cuối, trong kỳ hay luỹ kế, múi giờ.
- Đơn vị đo: đồng hay nghìn đồng, kg hay tấn (nhân 1000 là lỗi hay gặp).
- App không tính/hiển thị số nào: ghi `N/A — nghiệp vụ không tính/hiển thị số` ngay heading.

AC trên số thật:

```
### AC-7 — Tổng vụ Hà Tĩnh không đếm hồ sơ mang sang 2 lần · Maps to: NV3 · Test: integration
- **Given** dữ liệu mẫu Hà Tĩnh Q3: 4 vụ mới + 5 hồ sơ mang sang từ Q2 đã đóng
- **When** tính "Số vụ trong kỳ"
- **Then** kết quả là 4, không phải 9
- **Assert** count_cases(tinh='Hà Tĩnh', ky='Q3') == 4
```

## 4. Thang mặc định nhẹ (G5)

| Muốn làm (nặng) | Mặc định khi chưa có nguồn chốt (nhẹ) |
|---|---|
| chặn nộp / chặn lưu | cảnh báo, vẫn cho nộp, ghi nhận vi phạm |
| xoá | ẩn / lưu trữ, có khôi phục |
| bắt chọn | tự suy, cho sửa |
| bắt xác nhận | làm luôn + Undo |
| trừ điểm / tô đỏ | hiển thị trung tính, chờ ngưỡng chủ dự án chốt |
| tách vai / nhóm quyền | giữ nhóm hiện có |

Mỗi lần hạ xuống mức nhẹ: thêm 1 dòng vào §0.
