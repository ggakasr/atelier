# Methodology index (atelier subset)

These principle files come from ai-simple and are kept in their original language (mostly Vietnamese,
with English headings). They are reference material that skills load on demand. They are not rules
the agent has to load every session.

| # | File | Status in atelier |
|---|---|---|
| 01 | [Hierarchical context](01-hierarchical-context.md) | Active |
| 02 | [App-map pattern](02-app-map-pattern.md) | Active (scale it down for small repos) |
| 03 | [Context routing](03-context-routing.md) | Active, through the `router` agent |
| 04 | [Doc + test sync](04-doc-test-sync.md) | Active |
| 05 | [LOGIC vs REQUEST](05-logic-vs-request.md) | Active |
| 06 | [Pre-flight checklist / risk tiers](06-pre-flight-checklist.md) | Active |
| 07 | [Memory as feedback](07-memory-as-feedback.md) | Active (Claude Code memory) |
| 08 | [Automated enforcement](08-automated-enforcement.md) | Reference only. Atelier ships only the opt-in hooks in `hooks/` and the per-skill `*-verify.sh` linters |
| 11 | [Ops layer](11-ops-layer.md) | Active when a project has background processes |
| 12 | [Self-optimization](12-self-optimization.md) | Partly active: the coupling map and verify-on-use read gate. Loops B and C work by hand only |
| 14 | [Security gate](14-security-gate.md) | Active, through `security-logic` |
| 15 | [Build discipline](15-build-discipline.md) | Active |

## Bước 0 — chọn profile (upstream, rút gọn cho atelier)

| Profile | Khi nào | Nguyên tắc |
|---|---|---|
| tiny | Project < 10 file / thử nghiệm vứt đi | 01 + 06 (CLAUDE.md mỏng + risk tier) |
| core | Mọi project nghiêm túc | 01–07 |
| ops | Có process chạy nền (cron/agent/pipeline) | + 11 |
| optimization | Hệ chạy > 3 tháng / muốn học từ revisions | + 12 |
| security | Code chạm auth/payment/crypto/migration / có dependency ngoài / docs từ nhiều nguồn | + 14 (skill `security-logic`) |

**Đường tắt: Core profile + task GREEN = bước 1→2→4→5→8→9→13** (Nhận yêu cầu → Phân loại LOGIC/REQUEST → Route minimal context → GREEN/YELLOW/RED → Implement đúng scope → Validate code/test/doc → Commit/tích hợp theo quyền được cấp).

## Not shipped from ai-simple

The Node CLI (`init`, `doctor`, `parallel`), the 1000-line pre-commit hook template, CI
workflows, `/audit` and `/learn` commands, evals, and principles 09 (generated docs),
10 (cross-repo contracts) and 13 (parallel sessions). Claude Code's own worktree isolation
covers most solo parallel work. Read upstream ai-simple if a project outgrows this.

Files 08, 12, 14 and 15 open with a note on what atelier ships and what stays upstream. Anything still marked
"upstream", or a hook item such as `1d` / `1e` / `1f`, is ai-simple tooling that atelier does not install.
