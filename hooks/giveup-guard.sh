#!/bin/sh
# atelier: shim for older settings.json entries; logic lives in giveup-guard.js
exec node "$(dirname "$0")/giveup-guard.js" "$@"
