#!/bin/sh
# atelier: shim for older settings.json entries; logic lives in skill-gap.js
exec node "$(dirname "$0")/skill-gap.js" "$@"
