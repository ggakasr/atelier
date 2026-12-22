# 08 — Team-agent roster cho B5

Chứa §3 và §4 của SKILL.md. Đọc trước khi tối ưu flow (B5).

## 3. Team-agent roster cho B5 (spawn như ui-ux-triage; TeamCreate prefix "ba-flow")

```
TeamCreate team_name=ba-flow-<n>
  BA-Orchestrator → Flow-Suggester / Flow-Optimizer / Domain-Specialist(động) / Cross-User-Integrity
```

| Agent | Vai trò | Không làm |
|---|---|---|
| **BA-Orchestrator** (điều phối) | Giữ map user×nghiệp vụ; xử user nào trước; **quyết khi nào gọi Domain-Specialist**; ráp ba-spec; áp risk-tier; gate cuối | Không tự chấm flow một mình |
| **Flow-Suggester** (fan-out) | Mỗi nghiệp vụ → ≥2 biến thể flow theo các góc: *ngắn nhất / an toàn nhất / ít cross nhất* | Không tự chốt |
| **Flow-Optimizer** (đánh giá) | Chấm biến thể theo **rubric** → chọn/ghép flow tối ưu + ghi lý do loại biến thể khác | Không nói UI |
| **Domain-Specialist** (động) | Khi nghiệp vụ CHUYÊN (kế toán/công nợ/kho/thanh toán/bảo hiểm/y tế/pháp lý/CSKH…) → đánh giá đúng & đủ theo chuẩn nghiệp vụ đó | Không generic |
| **Cross-User-Integrity** | Soi toàn map: handoff orphan/treo, cross thừa, nghiệp vụ không owner → trả danh sách điểm gãy | Không sửa, chỉ báo |
| **Red-Team BA** | Đóng vai chủ dự án khó tính, hỏi từng dòng spec: *ai đòi? lấy từ đâu? số 0 này là gì? vai này ai duyệt?* → danh sách dòng thiếu nguồn / vi phạm §2b | Không tự thêm yêu cầu, chỉ bác |

Cơ chế: team-agent (Agent/Task), **TeamDelete sau khi user confirm done**. App nhỏ/1 user/nghiệp vụ đơn giản → Orchestrator chạy tuần tự, không cần spawn (đừng over-engineer). Spawn khi: ≥3 nghiệp vụ, hoặc có nghiệp vụ chuyên, hoặc có cross-user, hoặc user yêu cầu "tối ưu flow".

**Thẩm quyền & xử mâu thuẫn (ai chốt flow cuối):** Domain-Specialist là **CỔNG HỢP-LỆ chạy TRƯỚC Optimizer** — loại biến thể sai chuẩn nghiệp vụ; **Specialist có quyền veto** (sai chuẩn = hỏng thật, thắng mọi tối ưu hình thức). Optimizer chỉ chọn **trong các biến thể đã hợp-chuẩn**. Mâu thuẫn không gỡ → **BA-Orchestrator là trọng tài cuối**, ghi conflict + quyết định vào Flow optimization log (§6 ba-spec). Flow "chốt" = qua Specialist (nếu chuyên) + Optimizer; user chỉ xác nhận ở mức ba-spec tổng, không vi mô từng flow. Đội không tự chấm flow của chính mình: người soi cuối là Red-Team BA, có nguồn để đối chiếu.

## 4. Rubric "flow tối ưu" (Optimizer chấm — map 1-1 với 6 bệnh)

| Tiêu chí (đạt = ✓) | Diệt bệnh (1-1) |
|---|---|
| **Định hướng**: flow gắn đúng 1 nghiệp vụ + 1 owner-user + nằm trong scope IN (§7 ba-spec) | không định hướng |
| **Input đủ · Output rõ**, quan sát được (không "xử lý xong") | viết chung chung |
| **Không dead-end**: mọi nhánh có điểm kết; mọi handoff có **người nhận + điều kiện** | treo / bỏ dở |
| **Cross-user tường minh & tối thiểu**: chỉ cross khi thật cần, mỗi cross ghi rõ | cross lung tung |
| **Ít bước nhất mà vẫn đủ**: gộp bước thừa, không vòng vo | rối rắm |
| **Có success metric đo được** (outcome định lượng) | không mục tiêu |

Flow trượt ≥1 tiêu chí → Optimizer trả về Suggester sửa, KHÔNG đưa vào ba-spec. Ghi candidate bị loại + lý do vào **Flow optimization log** (mục 6 của ba-spec) — để /audit về sau truy được.
