#!/usr/bin/env bash
# Read-only weekly report in Markdown, built from git history and the decision logs of one or more repos.
# Usage: bash weekly-report.sh [--week | --this-week | --since YYYY-MM-DD [--until YYYY-MM-DD]] [--save] [repo-dir ...]
#        bash weekly-report.sh --add-project <repo> | --remove-project <repo> | --list-projects
# Window: default (--week) is the last full ISO week Mon-Sun; --this-week is this week to date;
#   --since overrides both (no end date unless --until). Env WEEKLY_TODAY=YYYY-MM-DD overrides "today" (tests).
# Repos: explicit args win; otherwise the projects in $HOME/.atelier/projects.txt (one path per line, # comments);
#   with no list, the current directory.
# --save writes $HOME/.atelier/weekly/<ISO year>-W<week>.md (overwritten per week; never inside a repo).
# Per repo: git log in the window; dated "- <ISO time> | <type> | <text>" lines in docs/decision-log/*.md
#   (event lines "task planned: <name> | ưu tiên P1-P3, hạn <date>", "task blocked: <name> | <why>",
#   "task closed: <name> | <result>"; names match case-insensitively, trimmed); "- [x] T<n>" lines newly
#   added to specs/*/tasks.md. Writes nothing to any repo. Original atelier code.
set -u

usage() { sed -n '3,5p' "$0" | sed 's/^# \{0,1\}//' >&2; exit 2; }
die() { echo "$1" >&2; exit 1; }
valid_date() { case "$1" in [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]) [ "$(date -d "$1" +%F 2>/dev/null)" = "$1" ];; *) return 1;; esac; }

ATELIER_DIR="$HOME/.atelier"; LIST="$ATELIER_DIR/projects.txt"; WEEKLY="$ATELIER_DIR/weekly"

abs_repo() { # path -> absolute top-level of the git repo, or fail
  local a top
  a="$(cd "$1" 2>/dev/null && pwd)" || return 1
  top="$(git -C "$a" rev-parse --show-toplevel 2>/dev/null)" || return 1
  (cd "$top" 2>/dev/null && pwd)
}
read_list() { [ -f "$LIST" ] && tr -d '\r' < "$LIST" | sed -E 's/^[ \t]+//; s/[ \t]+$//' | grep -vE '^(#|$)'; }

SINCE=""; UNTIL=""; MODE="week"; SAVE=0; REPOS=(); ACTION=""; ACTARG=""
while [ $# -gt 0 ]; do
  case "$1" in
    --since) [ $# -ge 2 ] || usage; SINCE="$2"; shift 2;;
    --until) [ $# -ge 2 ] || usage; UNTIL="$2"; shift 2;;
    --week) MODE="week"; shift;;
    --this-week) MODE="this"; shift;;
    --save) SAVE=1; shift;;
    --compare) shift;;  # comparison with last week's saved file is automatic
    --add-project|--remove-project) [ $# -ge 2 ] || usage; ACTION="$1"; ACTARG="$2"; shift 2;;
    --list-projects) ACTION="$1"; shift;;
    -h|--help) usage;;
    -*) echo "unknown option: $1" >&2; usage;;
    *) REPOS+=("$1"); shift;;
  esac
done

case "$ACTION" in
  --add-project)
    top="$(abs_repo "$ACTARG")" || die "not a git repo: $ACTARG"
    if read_list | grep -qxF -- "$top"; then echo "already registered: $top"; exit 0; fi
    mkdir -p "$ATELIER_DIR" || die "cannot create $ATELIER_DIR"
    printf '%s\n' "$top" >> "$LIST" || die "cannot write $LIST"
    echo "added: $top"; exit 0;;
  --remove-project)
    top="$(abs_repo "$ACTARG" 2>/dev/null)" || top="$ACTARG"
    [ -f "$LIST" ] && read_list | grep -qxF -- "$top" || die "not in the project list: $top"
    tr -d '\r' < "$LIST" | grep -vxF -- "$top" > "$LIST.tmp" || true
    mv "$LIST.tmp" "$LIST"
    echo "removed: $top"; exit 0;;
  --list-projects)
    if [ -f "$LIST" ] && [ -n "$(read_list)" ]; then read_list; else echo "(no projects registered in $LIST)"; fi
    exit 0;;
esac

# window
TODAY="${WEEKLY_TODAY:-$(date +%F)}"
valid_date "$TODAY" || die "bad WEEKLY_TODAY: $TODAY"
if [ -n "$SINCE" ]; then
  valid_date "$SINCE" || { echo "--since needs a real date like 2026-10-05" >&2; usage; }
elif [ "$MODE" = "this" ]; then
  SINCE="$(date -d "$TODAY -$(( $(date -d "$TODAY" +%u) - 1 )) days" +%F)"; UNTIL="${UNTIL:-$TODAY}"
else
  mon="$(date -d "$TODAY -$(( $(date -d "$TODAY" +%u) - 1 )) days" +%F)"
  SINCE="$(date -d "$mon -7 days" +%F)"; UNTIL="${UNTIL:-$(date -d "$mon -1 days" +%F)}"
fi
if [ -n "$UNTIL" ]; then
  valid_date "$UNTIL" || { echo "--until needs a real date like 2026-10-11" >&2; usage; }
  [ "$UNTIL" \< "$SINCE" ] && die "--until is before --since"
fi
UNTIL_CMP="${UNTIL:-9999-12-31}"

if [ ${#REPOS[@]} -eq 0 ]; then
  while IFS= read -r p; do REPOS+=("$p"); done < <(read_list)
  [ ${#REPOS[@]} -gt 0 ] || REPOS=(.)
fi

T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
MULTI=0; [ ${#REPOS[@]} -gt 1 ] && MULTI=1
DATEARGS=(--since="$SINCE 00:00"); [ -n "$UNTIL" ] && DATEARGS+=(--until="$UNTIL 23:59:59")
TAB="$(printf '\t')"
NAMES=(); IDX=0; ABSREPOS=()

for repo in "${REPOS[@]}"; do
  if ! git -C "$repo" rev-parse --git-dir >/dev/null 2>&1; then echo "skipping (not a git repo): $repo" >&2; continue; fi
  IDX=$((IDX+1)); P="$T/p$IDX"; mkdir -p "$P"
  for f in done other decisions questions blocked planned carry specnext closednames plannames; do : > "$P/$f"; done
  ABSREPOS+=("$(cd "$repo" && pwd)")
  name="$(basename "$(cd "$repo" && pwd)")"; NAMES+=("$name")

  # 1. newly ticked tasks (dedupe by spec + id), and the commits that ticked them
  git -C "$repo" log -p --no-merges "${DATEARGS[@]}" --format='@@C %h' -- 'specs/*/tasks.md' 2>/dev/null | tr -d '\r' \
  | awk -v out="$P" '
      /^@@C /{ c=$2; next }
      /^\+\+\+ b\//{ f=substr($0,7); n=split(f,a,"/"); spec=(n>=3?a[n-1]:f); next }
      /^\+[ \t]*- \[[xX]\] T[0-9]+/{
        s=$0; sub(/^\+[ \t]*- \[[xX]\] /,"",s); id=s; sub(/[^A-Za-z0-9].*$/,"",id)
        k=spec SUBSEP id; if(!(k in seen)){ seen[k]=1; print spec " " s " (" c ")" >> (out "/done") }
        print c >> (out "/tickcommits")
      }'

  # 2. decision-log lines (all dates are read: planned/blocked/closed matching spans weeks)
  for f in "$repo"/docs/decision-log/*.md; do
    [ -f "$f" ] || continue
    case "$f" in *.addendum.md) continue;; esac
    tr -d '\r' < "$f"
  done | awk -v since="$SINCE" -v until="$UNTIL_CMP" -v out="$P" -v proj="$name" '
      function trim(s){ sub(/^[ \t]+/,"",s); sub(/[ \t]+$/,"",s); return s }
      function norm(s){ s=tolower(trim(s)); gsub(/[ \t]+/," ",s); return s }
      function later(a,b){ return k[a]>k[b] }
      /^[-*][ \t]+[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]/ {
        line=$0; sub(/^[-*][ \t]+/,"",line)
        p1=index(line,"|"); if(!p1) next
        rest=substr(line,p1+1); p2=index(rest,"|"); if(!p2) next
        n++; d[n]=substr(line,1,10); k[n]=sprintf("%-16s %08d",substr(line,1,16),n)
        ty[n]=tolower(trim(substr(rest,1,p2-1))); tx[n]=trim(substr(rest,p2+1))
      }
      function task(i, pre,   s,p){ s=substr(tx[i],length(pre)+1); sub(/^[ \t]+/,"",s); p=index(s,"|")
        tname=trim(p?substr(s,1,p-1):s); tmeta=p?trim(substr(s,p+1)):"" }
      END{
        any=0; for(i=1;i<=n;i++) if(d[i]>=since && d[i]<=until) any=1
        for(i=1;i<=n;i++){
          if(ty[i]=="question"){ q++; qi[q]=i; qopen[q]=1 }
          else if(ty[i]=="answer"){ for(j=1;j<=q;j++) if(qopen[j]){ qopen[j]=0; break } }
          else if(ty[i]=="event"){
            lt=tolower(tx[i])
            if(lt~/^task closed:/){ task(i,"task closed:"); nk=norm(tname); if(!(nk in lc)||later(i,lc[nk])) lc[nk]=i
              if(d[i]>=since && d[i]<=until){ s=tx[i]; sub(/^[Tt]ask closed:[ \t]*/,"",s); print d[i] " " s >> (out "/done"); print nk >> (out "/closednames") } }
            else if(lt~/^task planned:/){ task(i,"task planned:"); nk=norm(tname); if(!(nk in lp)||later(i,lp[nk])) lp[nk]=i
              if(!(nk in fp)||d[i]<fd[nk]){ fp[nk]=i; fd[nk]=d[i] }; nm[nk]=tname }
            else if(lt~/^task blocked:/){ task(i,"task blocked:"); nk=norm(tname); if(!(nk in lb)||later(i,lb[nk])) lb[nk]=i; if(!(nk in nm)) nm[nk]=tname }
          }
        }
        for(i=1;i<=n;i++){
          if(d[i]<since || d[i]>until) continue
          if(ty[i]=="decision"||ty[i]=="change"||ty[i]=="override") print d[i] " **" ty[i] "**: " tx[i] >> (out "/decisions")
        }
        if(any) for(j=1;j<=q;j++) if(qopen[j]) print d[qi[j]] " " tx[qi[j]] >> (out "/questions")
        for(nk in nm){
          ref=0; if(nk in lp) ref=lp[nk]; if((nk in lb) && (!ref || later(lb[nk],ref))) ref=lb[nk]
          if(!ref || ((nk in lc) && later(lc[nk],ref))) continue      # closed after the last plan/block line
          if((nk in lb) && (!(nk in lp) || later(lb[nk],lp[nk]))){    # blocked, not re-planned since
            task(lb[nk],"task blocked:"); r=(tmeta==""?"(chưa ghi lý do)":tmeta)
            print nm[nk] ": " r " (" d[lb[nk]] ")" >> (out "/blocked"); continue }
          task(lp[nk],"task planned:"); meta=tmeta
          pr="P?"; if(match(meta,/[Pp][1-3]/)) pr="P" substr(meta,RSTART+1,1)
          due=""; if(match(meta,/(^|[ ,;])([Hh]ạn|[Hh]an)[ \t:]+/)){ due=substr(meta,RSTART+RLENGTH); sub(/[,;|].*$/,"",due); due=trim(due) }
          dk="9999"; if(due!=""){ dk=(due~/^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]/ ? substr(due,1,10) : "9998-" due) }
          txt="[" pr "] " nm[nk] (due!=""?" (hạn " due ")":"")
          if(fd[nk]<since){ print pr "\t" dk "\t" txt " (lên kế hoạch " fd[nk] ")" >> (out "/carry") }
          else print pr "\t" dk "\t" txt >> (out "/planned")
          print proj " | " nk >> (out "/plannames")
        }
      }'

  # 3. other commits: not the ticking commits
  git -C "$repo" log --no-merges "${DATEARGS[@]}" --format='%h %s' 2>/dev/null | tr -d '\r' | while read -r h subj; do
    [ -n "$h" ] || continue
    if [ -f "$P/tickcommits" ] && grep -qx "$h" "$P/tickcommits"; then continue; fi
    echo "${subj} ($h)" >> "$P/other"
  done

  # 4. open tasks in tasks.md files touched in the window (working tree)
  git -C "$repo" log --no-merges "${DATEARGS[@]}" --name-only --format= -- 'specs/*/tasks.md' 2>/dev/null | tr -d '\r' | sort -u | while read -r tf; do
    [ -n "$tf" ] && [ -f "$repo/$tf" ] || continue
    spec="$(basename "$(dirname "$tf")")"
    tr -d '\r' < "$repo/$tf" | grep -E '^[ \t]*- \[ \] T[0-9]+' | sed -E 's/^[ \t]*- \[ \] //' | sed "s|^|${spec} |" >> "$P/specnext"
  done

  # sort planned/carry by priority, then due date; keep only the text column
  for f in planned carry; do
    sort -t "$TAB" -k1,1 -k2,2 -k3,3 "$P/$f" | cut -f3- > "$P/$f.s"
  done
  cat "$P/specnext" >> "$P/planned.s"
done

[ "$IDX" -gt 0 ] || die "no usable git repo"

H3="##"; [ "$MULTI" -eq 1 ] && H3="###"
section() { # title, file
  printf '%s %s\n\n' "$H3" "$1"
  if [ -s "$2" ]; then sed 's/^/- /' "$2"; else echo "- (none)"; fi
  printf '\n'
}
cnt() { if [ -s "$1" ]; then wc -l < "$1" | tr -d ' '; else echo 0; fi; }

PREV="$WEEKLY/$(date -d "$SINCE -7 days" +%G-W%V).md"
compare_line() { # project name, project dir
  [ -f "$PREV" ] || return 0
  local x=0 y=0 nk
  while IFS= read -r nk; do
    [ -n "$nk" ] || continue
    x=$((x+1)); grep -qxF -- "$nk" "$2/closednames" && y=$((y+1))
  done < <(tr -d '\r' < "$PREV" | sed -n "s/^<!-- plan: $(printf '%s' "$1" | sed 's/[][\.*^$/]/\\&/g') | \(.*\) -->\$/\1/p")
  [ "$x" -gt 0 ] && printf 'Tuần trước kế hoạch %s việc, xong %s\n\n' "$x" "$y"
  return 0
}

{
  if [ -n "$UNTIL" ]; then printf '# Weekly report (%s to %s)\n\n' "$SINCE" "$UNTIL"; else printf '# Weekly report (since %s)\n\n' "$SINCE"; fi
  if [ "$MULTI" -eq 1 ]; then
    printf '| Dự án | Xong | Kế hoạch | Chặn | Tồn |\n|---|---|---|---|---|\n'
    for i in $(seq 1 "$IDX"); do P="$T/p$i"
      printf '| %s | %s | %s | %s | %s |\n' "${NAMES[$((i-1))]}" "$(cnt "$P/done")" "$(cnt "$P/planned.s")" "$(cnt "$P/blocked")" "$(cnt "$P/carry.s")"
    done
    printf '\n'
  fi
  for i in $(seq 1 "$IDX"); do P="$T/p$i"
    [ "$MULTI" -eq 1 ] && printf '## %s\n\n' "${NAMES[$((i-1))]}"
    compare_line "${NAMES[$((i-1))]}" "$P"
    section "Đã xong" "$P/done"
    section "Việc khác đã làm" "$P/other"
    section "Kế hoạch tuần tới" "$P/planned.s"
    section "Bị chặn" "$P/blocked"
    section "Tồn từ tuần trước" "$P/carry.s"
    section "Quyết định, thay đổi" "$P/decisions"
    section "Đang vướng" "$P/questions"
  done
} > "$T/out.md"
cat "$T/out.md"

if [ "$SAVE" -eq 1 ]; then
  for r in "${ABSREPOS[@]}"; do
    case "$WEEKLY/" in "$r"/*) die "refusing to save inside a repo: $r";; esac
  done
  mkdir -p "$WEEKLY" || die "cannot create $WEEKLY"
  OUTF="$WEEKLY/$(date -d "$SINCE" +%G-W%V).md"
  { cat "$T/out.md"; for i in $(seq 1 "$IDX"); do sort -u "$T/p$i/plannames" | sed 's/^/<!-- plan: /; s/$/ -->/'; done; } > "$OUTF.tmp" && mv "$OUTF.tmp" "$OUTF" || die "cannot write $OUTF"
  echo "Đã lưu: $OUTF"
fi
