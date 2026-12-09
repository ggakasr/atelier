#!/bin/sh
# atelier: compatibility shim. The guard now lives in git-guard.js (node starts much faster than sh+awk on Windows).
# This keeps a settings.json that still says "sh ~/.claude/hooks/git-guard.sh" protected until `--wire-hooks` upgrades it.
exec node "$(dirname "$0")/git-guard.js" "$@"
