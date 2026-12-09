#!/bin/sh
# atelier: compatibility shim. The nudge now lives in foreman-nudge.js (node starts much faster than sh+sed on Windows).
# This keeps a settings.json that still says "sh ~/.claude/hooks/foreman-nudge.sh" working until `--wire-hooks` upgrades it.
exec node "$(dirname "$0")/foreman-nudge.js" "$@"
