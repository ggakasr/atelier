#!/usr/bin/env bash
# Read-only weekly report in Markdown, built from git history and the decision log.
# Usage: bash weekly-report.sh --since YYYY-MM-DD [repo-dir ...]    (default repo: current directory)
# Sources per repo: git log since the date; dated "- <ISO time> | <type> | <text>" lines in
# docs/decision-log/*.md; "- [x] T<n>" lines newly added to specs/*/tasks.md (git log -p).
# Writes nothing to any repo. Original atelier code.
set -u

usage() { echo "Usage: weekly-report.sh --since YYYY-MM-DD [repo-dir ...]" >&2; exit 2; }

SINCE=""; REPOS=()
while [ $# -gt 0 ]; do
  case "$1" in
    --since) [ $# -ge 2 ] || usage; SINCE="$2"; shift 2;;
    -h|--help) usage;;
    -*) echo "unknown option: $1" >&2; usage;;
    *) REPOS+=("$1"); shift;;
  esac
done
case "$SINCE" in [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]) ;; *) echo "--since needs a date like 2026-10-05" >&2; usage;; esac
[ ${#REPOS[@]} -gt 0 ] || REPOS=(.)

T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
: > "$T/done"; : > "$T/other"; : > "$T/decisions"; : > "$T/blocked"; : > "$T/next"
MULTI=0; [ ${#REPOS[@]} -gt 1 ] && MULTI=1

for repo in "${REPOS[@]}"; do
  if ! git -C "$repo" rev-parse --git-dir >/dev/null 2>&1; then echo "skipping (not a git repo): $repo" >&2; continue; fi
  name="$(basename "$(cd "$repo" && pwd)")"
  tag=""; [ "$MULTI" -eq 1 ] && tag="[$name] "

  # 1. newly ticked tasks (dedupe by spec + id), and the commits that ticked them
  git -C "$repo" log -p --no-merges --since="$SINCE 00:00" --format='@@C %h' -- 'specs/*/tasks.md' 2>/dev/null | tr -d '\r' \
  | awk -v tag="$tag" '
      /^@@C /{ c=$2; next }
      /^\+\+\+ b\//{ f=substr($0,7); n=split(f,a,"/"); spec=(n>=3?a[n-1]:f); next }
      /^\+[ \t]*- \[[xX]\] T[0-9]+/{
        s=$0; sub(/^\+[ \t]*- \[[xX]\] /,"",s); id=s; sub(/[^A-Za-z0-9].*$/,"",id)
        k=spec SUBSEP id; if(!(k in seen)){ seen[k]=1; print tag spec " " s " (" c ")" > "'"$T"'/done" }
        print c > "'"$T"'/tickcommits"
      }'

  # 2. decision-log lines
  for f in "$repo"/docs/decision-log/*.md; do
    [ -f "$f" ] || continue
    case "$f" in *.addendum.md) continue;; esac
    tr -d '\r' < "$f" | awk -v since="$SINCE" -v tag="$tag" -v out="$T" '
      function trim(s){ sub(/^[ \t]+/,"",s); sub(/[ \t]+$/,"",s); return s }
      /^[-*][ \t]+[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]/ {
        line=$0; sub(/^[-*][ \t]+/,"",line)
        p1=index(line,"|"); if(!p1) next
        rest=substr(line,p1+1); p2=index(rest,"|"); if(!p2) next
        n++; d[n]=substr(line,1,10); ty[n]=tolower(trim(substr(rest,1,p2-1))); tx[n]=trim(substr(rest,p2+1))
      }
      END{
        any=0; for(i=1;i<=n;i++) if(d[i]>=since) any=1
        for(i=1;i<=n;i++){
          if(ty[i]=="question"){ q++; qi[q]=i; qopen[q]=1 }
          else if(ty[i]=="answer"){ for(j=1;j<=q;j++) if(qopen[j]){ qopen[j]=0; break } }
        }
        for(i=1;i<=n;i++){
          if(d[i]<since) continue
          if(ty[i]=="event" && tolower(tx[i])~/^task closed:/){ s=tx[i]; sub(/^[Tt]ask closed:[ \t]*/,"",s); print tag d[i] " " s >> (out "/done") }
          else if(ty[i]=="decision"||ty[i]=="change"||ty[i]=="override") print tag d[i] " **" ty[i] "**: " tx[i] >> (out "/decisions")
        }
        if(any) for(j=1;j<=q;j++) if(qopen[j]) print tag d[qi[j]] " " tx[qi[j]] >> (out "/blocked")
      }'
  done

  # 3. other commits: not the ticking commits, not a commit whose subject names a closed item
  git -C "$repo" log --no-merges --since="$SINCE 00:00" --format='%h %s' 2>/dev/null | tr -d '\r' | while read -r h subj; do
    [ -n "$h" ] || continue
    if [ -f "$T/tickcommits" ] && grep -qx "$h" "$T/tickcommits"; then continue; fi
    echo "${tag}${subj} ($h)" >> "$T/other"
  done
  rm -f "$T/tickcommits"

  # 4. next week: open tasks in tasks.md files touched this week (working tree)
  git -C "$repo" log --no-merges --since="$SINCE 00:00" --name-only --format= -- 'specs/*/tasks.md' 2>/dev/null | tr -d '\r' | sort -u | while read -r tf; do
    [ -n "$tf" ] && [ -f "$repo/$tf" ] || continue
    spec="$(basename "$(dirname "$tf")")"
    tr -d '\r' < "$repo/$tf" | grep -E '^[ \t]*- \[ \] T[0-9]+' | sed -E 's/^[ \t]*- \[ \] //' | sed "s|^|${tag}${spec} |" >> "$T/next"
  done
done

section() { # title, file
  printf '## %s\n\n' "$1"
  if [ -s "$2" ]; then sed 's/^/- /' "$2"; else echo "- (none)"; fi
  printf '\n'
}
printf '# Weekly report (since %s)\n\n' "$SINCE"
section "Đã xong" "$T/done"
section "Việc khác đã làm" "$T/other"
section "Quyết định, thay đổi" "$T/decisions"
section "Đang vướng" "$T/blocked"
section "Tuần tới" "$T/next"
