# 01 — Team-agent roster

Chứa §3 của SKILL.md. Đọc khi bề mặt lớn và cần chia người soi.

## 3. Team-agent roster cho S2–S3 (spawn khi bề mặt lớn; prefix "sec")

```
TeamCreate team_name=sec-<n>
  Sec-Orchestrator → Injection-Hunter / Secret-&-Crypto / Access-&-Agency / Deps-&-Supply / Red-Skeptic
```

| Agent | Lăng kính | Không làm |
|---|---|---|
| **Sec-Orchestrator** | Giữ 3-vùng; ráp review; áp tier 06; gate declared-coverage cuối | Không tự chấm 1 mình |
| **Injection-Hunter** | LLM01 (doc→AI) + A03 (SQLi/XSS/cmd) + LLM05 output handling | Không đụng dep |
| **Secret-&-Crypto** | LLM02/LLM07 (secret/prompt leak) + A02 (crypto) — chạy secret-scan thật | Không phán access |
| **Access-&-Agency** | LLM06 excessive agency + A01 broken access — map RED vào tier 06 | Không generic |
| **Deps-&-Supply** | LLM03/A06 — chạy `npm audit`/osv, phân vùng B | Không sửa code |
| **Red-Skeptic** | Phản biện: finding này KẺ XẤU thật sự lợi dụng được không? Loại finding "cảm giác" | Không thêm finding mới, chỉ bác |

Cơ chế: team-agent (Agent/Task), **TeamDelete sau khi user confirm**. Repo nhỏ / 1 endpoint → Orchestrator chạy tuần tự, KHÔNG spawn (đừng over-engineer). Spawn khi: chạm ≥2 vùng nhạy cảm, có dep CVE, hoặc user yêu cầu "audit kỹ".

**Red-Skeptic là cổng chống over-claim**: finding phải sống sót câu *"exploit cụ thể là gì?"* — không exploit được = hạ xuống WARN hoặc bỏ, KHÔNG đưa vào review như lỗ hổng.
