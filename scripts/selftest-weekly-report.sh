#!/usr/bin/env bash
# Self-test for skills/decision-log/weekly-report.sh using two fixture repos and a fake HOME in a temp dir.
# The real ~/.atelier is never touched. Usage: bash scripts/selftest-weekly-report.sh
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT="$ROOT/skills/decision-log/weekly-report.sh"
REALHOME="$HOME"
snap() { find "$REALHOME/.atelier" -printf '%p %T@\n' 2>/dev/null | sort; }
REAL_BEFORE="$(snap)"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
export HOME="$T/home"; mkdir -p "$HOME"
R="$T/proj"; B="$T/other"; mkdir -p "$R/specs/001-login" "$R/docs/decision-log" "$B/docs/decision-log"
g() { git -C "$R" -c user.name=t -c user.email=t@t "$@"; }
gb() { git -C "$B" -c user.name=t -c user.email=t@t "$@"; }
commit() { GIT_AUTHOR_DATE="$1T10:00:00" GIT_COMMITTER_DATE="$1T10:00:00" g commit -q -m "$2"; }
commitb() { GIT_AUTHOR_DATE="$1T10:00:00" GIT_COMMITTER_DATE="$1T10:00:00" gb commit -q -m "$2"; }
g init -q; g config core.autocrlf false; gb init -q; gb config core.autocrlf false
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
- 2026-09-28T09:00 | event | task planned: Write docs | ưu tiên P2, hạn 2026-10-09
- 2026-09-28T09:05 | event | task planned: Fix legacy import | ưu tiên P1, hạn 2026-10-02
- 2026-10-06T09:00 | decision | Use cookies for sessions: simpler
- 2026-10-06T09:10 | event | task planned: Email templates | ưu tiên P3, hạn 2026-10-20
- 2026-10-06T09:11 | event | task planned: Rate limiter | ưu tiên P1, hạn 2026-10-15
- 2026-10-06T09:12 | event | task planned: Audit log | ưu tiên P1, hạn 2026-10-13
- 2026-10-06T09:13 | event | task planned: login form | ưu tiên P2, hạn tuần này
- 2026-10-07T09:00 | change | Drop remember-me from scope
- 2026-10-07T09:20 | event | task planned: Payment API | ưu tiên P2, hạn tuần sau
- 2026-10-07T09:30 | event | task planned: Unblocked thing | ưu tiên P2
- 2026-10-07T10:00 | question | Which SMTP provider?
- 2026-10-07T11:00 | question | Rate limit per IP?
- 2026-10-07T12:00 | event | task blocked: Unblocked thing | chờ Lan
- 2026-10-08T09:00 | answer | Use 5 per minute
- 2026-10-08T09:30 | event | task blocked:  payment API  | chờ khách duyệt hợp đồng
- 2026-10-08T10:00 | event | task closed: FIX LEGACY IMPORT | 40 rows migrated, diff checked
- 2026-10-09T09:00 | event | task closed: login form | 12 tests pass, lint clean
- 2026-10-09T09:30 | event | task planned: Unblocked thing | ưu tiên P3, hạn 2026-10-30
EOF
printf 'x\n' > "$R/README.txt"; g add -A; commit 2026-10-09 "docs: readme tweak"
cat > "$B/docs/decision-log/2026-10-07-other.md" <<'EOF'
- 2026-10-07T09:00 | event | task planned: Ship beta | ưu tiên P1, hạn 2026-10-10
- 2026-10-08T09:00 | event | task closed: Setup CI | green on main
EOF
printf 'b\n' > "$B/b.txt"; gb add -A; commitb 2026-10-08 "chore: ci"

FAIL=0; OUT=""
fail() { echo "FAIL: $1"; FAIL=1; }
has() { echo "$OUT" | grep -qF -- "$2" || fail "$1 (missing: $2)"; }
hasnt() { echo "$OUT" | grep -qF -- "$2" && fail "$1 (unexpected: $2)"; }
sec() { echo "$OUT" | awk -v s="## $1" '$0==s{p=1;next} /^## /{p=0} p'; }                 # single-repo layout
msec() { echo "$OUT" | awk -v proj="## $1" -v s="### $2" '$0==proj{a=1;next} /^## /{a=0} a&&$0==s{p=1;next} /^### /{p=0} a&&p'; }
in_sec() { sec "$2" | grep -qF -- "$3" || fail "$1 (not in section $2: $3)"; }
not_sec() { sec "$2" | grep -qF -- "$3" && fail "$1 (unexpected in $2: $3)"; }
in_m() { msec "$2" "$3" | grep -qF -- "$4" || fail "$1 (not in $2 / $3: $4)"; }
not_m() { msec "$2" "$3" | grep -qF -- "$4" && fail "$1 (unexpected in $2 / $3: $4)"; }
before() { local f="$1" a="$2" b="$3" la lb; la="$(echo "$f" | grep -nF -- "$a" | head -1 | cut -d: -f1)"; lb="$(echo "$f" | grep -nF -- "$b" | head -1 | cut -d: -f1)"
  [ -n "$la" ] && [ -n "$lb" ] && [ "$la" -lt "$lb" ] || fail "order: '$a' should come before '$b'"; }

# --- single repo mode, explicit --since (no end date)
OUT="$(bash "$SCRIPT" --since 2026-10-05 "$R" 2>&1)"; RC=$?
echo "$OUT"
[ "$RC" -eq 0 ] || fail "exit $RC"
hasnt "single repo has no table" "| Dự án |"
in_sec "ticked T001" "Đã xong" "T001 old task"
in_sec "ticked T002" "Đã xong" "T002 build form"
in_sec "task closed event" "Đã xong" "login form | 12 tests pass"
in_sec "closed matches case-insensitively" "Đã xong" "FIX LEGACY IMPORT | 40 rows"
[ "$(sec 'Đã xong' | grep -c 'T002')" -eq 1 ] || fail "T002 not deduped"
in_sec "other commit" "Việc khác đã làm" "docs: readme tweak"
in_sec "other commit 2" "Việc khác đã làm" "revert tick"
not_sec "old commit" "Việc khác đã làm" "old: before"
not_sec "ticking commit as other" "Việc khác đã làm" "feat: form"
in_sec "decision" "Quyết định, thay đổi" "Use cookies for sessions"
in_sec "change" "Quyết định, thay đổi" "Drop remember-me"
not_sec "old decision" "Quyết định, thay đổi" "old decision"
in_sec "open question" "Đang vướng" "Rate limit per IP?"
not_sec "first question closed by FIFO answer" "Đang vướng" "SMTP"
in_sec "open spec task in plan" "Kế hoạch tuần tới" "T003 add tests"
in_sec "planned" "Kế hoạch tuần tới" "[P1] Audit log (hạn 2026-10-13)"
in_sec "planned P3" "Kế hoạch tuần tới" "[P3] Email templates (hạn 2026-10-20)"
in_sec "re-planned after block is planned" "Kế hoạch tuần tới" "[P3] Unblocked thing (hạn 2026-10-30)"
not_sec "closed planned task not in plan" "Kế hoạch tuần tới" "login form"
not_sec "closed planned task (other case) not in carry" "Tồn từ tuần trước" "legacy"
not_sec "blocked task not in plan" "Kế hoạch tuần tới" "Payment API"
not_sec "re-planned task not blocked" "Bị chặn" "Unblocked thing"
PL="$(sec 'Kế hoạch tuần tới')"
before "$PL" "Audit log" "Rate limiter"; before "$PL" "Rate limiter" "Email templates"; before "$PL" "Email templates" "T003"
in_sec "blocked task with reason" "Bị chặn" "Payment API: chờ khách duyệt hợp đồng (2026-10-08)"
in_sec "carry-over flagged" "Tồn từ tuần trước" "[P2] Write docs (hạn 2026-10-09) (lên kế hoạch 2026-09-28)"
not_sec "carry-over not in plan" "Kế hoạch tuần tới" "Write docs"
[ "$(git -C "$R" status --porcelain | wc -l)" -eq 0 ] || fail "script changed repo A"
[ "$(git -C "$B" status --porcelain | wc -l)" -eq 0 ] || fail "script changed repo B"

# --- two repos, default window = last full ISO week (today Wed 2026-10-14 -> 2026-10-05..2026-10-11)
export WEEKLY_TODAY=2026-10-14
OUT="$(bash "$SCRIPT" "$R" "$B" 2>&1)"; RC=$?
echo "$OUT"
[ "$RC" -eq 0 ] || fail "multi exit $RC"
has "window header" "2026-10-05 to 2026-10-11"
has "table header" "| Dự án | Xong | Kế hoạch | Chặn | Tồn |"
has "table row proj" "| proj | 4 | 5 | 1 | 1 |"
has "table row other" "| other | 1 | 1 | 0 | 0 |"
before "$OUT" "| Dự án |" "## proj"; before "$OUT" "## proj" "## other"
in_m "proj closed" proj "Đã xong" "login form | 12 tests pass"
in_m "other closed" other "Đã xong" "Setup CI | green on main"
in_m "other plan" other "Kế hoạch tuần tới" "[P1] Ship beta (hạn 2026-10-10)"
not_m "no cross-project leak" other "Kế hoạch tuần tới" "Audit log"
in_m "proj carry" proj "Tồn từ tuần trước" "Write docs"
in_m "proj blocked" proj "Bị chặn" "Payment API"
hasnt "no [repo] prefix" "[proj]"
OUT="$(bash "$SCRIPT" --this-week "$R" 2>&1)"
has "this-week window" "2026-10-12 to 2026-10-14"

# --- project list, in the fake HOME only
LIST="$HOME/.atelier/projects.txt"
OUT="$(bash "$SCRIPT" --list-projects 2>&1)"; has "empty list message" "no projects registered"
bash "$SCRIPT" --add-project "$R" >/dev/null 2>&1 || fail "add-project failed"
OUT="$(bash "$SCRIPT" --add-project "$R" 2>&1)"; RC=$?
[ "$RC" -eq 0 ] || fail "second add should succeed"; has "idempotent add" "already registered"
[ "$(wc -l < "$LIST" | tr -d ' ')" -eq 1 ] || fail "duplicate in list"
mkdir "$T/plain"
bash "$SCRIPT" --add-project "$T/plain" >/dev/null 2>&1 && fail "non-repo accepted"
bash "$SCRIPT" --add-project "$T/missing" >/dev/null 2>&1 && fail "missing dir accepted"
[ "$(wc -l < "$LIST" | tr -d ' ')" -eq 1 ] || fail "non-repo changed the list"
bash "$SCRIPT" --add-project "$B" >/dev/null 2>&1 || fail "add second failed"
printf '# my projects\n\n' >> "$LIST"
OUT="$(bash "$SCRIPT" --list-projects 2>&1)"; has "list shows A" "proj"; has "list shows B" "other"; hasnt "list hides comments" "# my projects"
OUT="$(bash "$SCRIPT" 2>&1)"; has "no args uses the list" "| other | 1 | 1 | 0 | 0 |"; has "no args uses the list (A)" "| proj | 4 | 5 | 1 | 1 |"
OUT="$(bash "$SCRIPT" "$B" 2>&1)"; hasnt "explicit arg overrides the list" "| Dự án |"; has "explicit arg overrides the list (B only)" "Setup CI"; hasnt "list project not shown" "Audit log"
bash "$SCRIPT" --remove-project "$B" >/dev/null 2>&1 || fail "remove failed"
bash "$SCRIPT" --remove-project "$B" >/dev/null 2>&1 && fail "removing an unlisted project succeeded"
OUT="$(bash "$SCRIPT" --list-projects 2>&1)"; hasnt "removed project gone" "other"; has "other project kept" "proj"
bash "$SCRIPT" --add-project "$B" >/dev/null 2>&1

# --- save + compare with the previous week
OUT="$(bash "$SCRIPT" --save "$R" "$B" 2>&1)"; RC=$?
F="$HOME/.atelier/weekly/2026-W41.md"
[ "$RC" -eq 0 ] && [ -f "$F" ] || fail "save did not write $F"
has "save prints path" "2026-W41.md"
grep -qF "| proj |" "$F" || fail "saved file lacks the table"
bash "$SCRIPT" --save "$R" "$B" >/dev/null 2>&1
[ "$(ls "$HOME/.atelier/weekly" | wc -l | tr -d ' ')" -eq 1 ] || fail "same week should overwrite one file"
OUT="$(bash "$SCRIPT" --since 2026-10-05 --until 2026-10-11 --save "$R" 2>&1)"
[ -f "$HOME/.atelier/weekly/2026-W41.md" ] || fail "--since save name"
hasnt "no comparison without a previous file" "Tuần trước kế hoạch"
bash "$SCRIPT" --save "$R" "$B" >/dev/null 2>&1   # restore the two-repo W41 file
printf -- '- 2026-10-13T09:00 | event | task closed: audit log | done\n- 2026-10-15T09:00 | event | task closed: Write Docs | done\n' >> "$R/docs/decision-log/2026-10-06-login.md"
g add -A; commit 2026-10-15 "docs: more"
export WEEKLY_TODAY=2026-10-21
OUT="$(bash "$SCRIPT" --save "$R" "$B" 2>&1)"
echo "$OUT"
[ -f "$HOME/.atelier/weekly/2026-W42.md" ] || fail "W42 file missing"
in_m "compare line" proj "Đã xong" "audit log | done"
echo "$OUT" | awk '$0=="## proj"{a=1;next} /^## /{a=0} a' | grep -qF "Tuần trước kế hoạch 5 việc, xong 2" || fail "compare line for proj (expected 5 planned, 2 done)"
echo "$OUT" | awk '$0=="## other"{a=1;next} /^## /{a=0} a' | grep -qF "Tuần trước kế hoạch 1 việc, xong 0" || fail "compare line for other"
in_m "carry after one more week" proj "Tồn từ tuần trước" "Rate limiter"
not_m "closed carry gone" proj "Tồn từ tuần trước" "Write docs"
case "$HOME/.atelier/weekly/" in "$R"/*|"$B"/*) fail "saved inside a repo";; esac
[ "$(git -C "$R" status --porcelain | wc -l)" -eq 0 ] || fail "save changed repo A"
[ "$(git -C "$B" status --porcelain | wc -l)" -eq 0 ] || fail "save changed repo B"

# --- bad input
bash "$SCRIPT" --since nonsense >/dev/null 2>&1 && fail "bad date accepted"
bash "$SCRIPT" --since 2026-13-45 "$R" >/dev/null 2>&1 && fail "impossible date accepted"
bash "$SCRIPT" --since 2026-10-05 --until 2026-10-01 "$R" >/dev/null 2>&1 && fail "until before since accepted"
bash "$SCRIPT" --until nonsense "$R" >/dev/null 2>&1 && fail "bad until accepted"
OUT="$(bash "$SCRIPT" --week "$T/plain" 2>&1)"; RC=$?; [ "$RC" -ne 0 ] || fail "non-repo only should fail"

[ "$(snap)" = "$REAL_BEFORE" ] || fail "the real ~/.atelier was touched"
[ "$FAIL" -eq 0 ] && echo "weekly-report self-test: ALL PASS" || echo "weekly-report self-test: FAIL"
exit $FAIL
