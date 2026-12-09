#!/usr/bin/env bash
# Self-test for skills/decision-log/weekly-report.sh using a fixture repo in a temp dir.
# Usage: bash scripts/selftest-weekly-report.sh
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT="$ROOT/skills/decision-log/weekly-report.sh"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
R="$T/proj"; mkdir -p "$R/specs/001-login" "$R/docs/decision-log"
g() { git -C "$R" -c user.name=t -c user.email=t@t "$@"; }
commit() { # date, message
  GIT_AUTHOR_DATE="$1T10:00:00" GIT_COMMITTER_DATE="$1T10:00:00" g commit -q -m "$2"
}
g init -q
g config core.autocrlf false
printf -- '- [ ] T001 old task\n- [ ] T002 build form\n- [ ] T003 add tests\n' > "$R/specs/001-login/tasks.md"
g add -A; commit 2026-09-01 "old: before the week"
printf -- '- [x] T001 old task\n- [ ] T002 build form\n- [ ] T003 add tests\n' > "$R/specs/001-login/tasks.md"
g add -A; commit 2026-10-06 "feat: T001 done"
printf -- '- [x] T001 old task\n- [x] T002 build form\n- [ ] T003 add tests\n' > "$R/specs/001-login/tasks.md"
g add -A; commit 2026-10-07 "feat: form"
# untick then retick T002: must still be listed once
printf -- '- [x] T001 old task\n- [ ] T002 build form\n- [ ] T003 add tests\n' > "$R/specs/001-login/tasks.md"
g add -A; commit 2026-10-08 "revert tick"
printf -- '- [x] T001 old task\n- [x] T002 build form\n- [ ] T003 add tests\n' > "$R/specs/001-login/tasks.md"
g add -A; commit 2026-10-09 "retick"
cat > "$R/docs/decision-log/2026-10-06-login.md" <<'EOF'
---
task: login
---
- 2026-09-01T09:00 | decision | old decision before the week
- 2026-10-06T09:00 | decision | Use cookies for sessions: simpler
- 2026-10-07T09:00 | change | Drop remember-me from scope
- 2026-10-07T10:00 | question | Which SMTP provider?
- 2026-10-07T11:00 | question | Rate limit per IP?
- 2026-10-08T09:00 | answer | Use 5 per minute
- 2026-10-09T09:00 | event | task closed: login form | 12 tests pass, lint clean
EOF
printf 'x\n' > "$R/README.txt"; g add -A; commit 2026-10-09 "docs: readme tweak"

OUT="$(bash "$SCRIPT" --since 2026-10-05 "$R" 2>&1)"; RC=$?
echo "$OUT"
FAIL=0
has() { echo "$OUT" | grep -qF -- "$2" || { echo "FAIL: $1 (missing: $2)"; FAIL=1; }; }
hasnt() { echo "$OUT" | grep -qF -- "$2" && { echo "FAIL: $1 (unexpected: $2)"; FAIL=1; }; }
sec() { echo "$OUT" | awk -v s="## $1" '$0==s{p=1;next} /^## /{p=0} p'; }
in_sec() { sec "$2" | grep -qF -- "$3" || { echo "FAIL: $1 (not in section $2: $3)"; FAIL=1; }; }
[ "$RC" -eq 0 ] || { echo "FAIL: exit $RC"; FAIL=1; }
in_sec "ticked T001" "Đã xong" "T001 old task"
in_sec "ticked T002" "Đã xong" "T002 build form"
in_sec "task closed event" "Đã xong" "login form | 12 tests pass"
[ "$(sec 'Đã xong' | grep -c 'T002')" -eq 1 ] || { echo "FAIL: T002 not deduped"; FAIL=1; }
in_sec "other commit" "Việc khác đã làm" "docs: readme tweak"
in_sec "other commit 2" "Việc khác đã làm" "revert tick"
sec "Việc khác đã làm" | grep -qF "old: before" && { echo "FAIL: old commit in week"; FAIL=1; }
sec "Việc khác đã làm" | grep -qF "feat: form" && { echo "FAIL: ticking commit listed as other"; FAIL=1; }
in_sec "decision" "Quyết định, thay đổi" "Use cookies for sessions"
in_sec "change" "Quyết định, thay đổi" "Drop remember-me"
sec "Quyết định, thay đổi" | grep -qF "old decision" && { echo "FAIL: old decision in week"; FAIL=1; }
in_sec "open question" "Đang vướng" "Rate limit per IP?"
sec "Đang vướng" | grep -qF "SMTP" && { echo "FAIL: first question should be closed by the answer (FIFO)"; FAIL=1; }
in_sec "next" "Tuần tới" "T003 add tests"
[ "$(git -C "$R" status --porcelain | wc -l)" -eq 0 ] || { echo "FAIL: script changed the repo"; FAIL=1; }
bash "$SCRIPT" --since nonsense >/dev/null 2>&1 && { echo "FAIL: bad date accepted"; FAIL=1; }
[ "$FAIL" -eq 0 ] && echo "weekly-report self-test: ALL PASS" || echo "weekly-report self-test: FAIL"
exit $FAIL
