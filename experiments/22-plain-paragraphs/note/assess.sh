#!/bin/bash
set -euo pipefail
source "$(dirname "$0")/env.sh"
id=$1; key=$id-initial; shift
for mode in "$@"; do
  echo "$(date -u +%T) $id $mode"
  case "$mode" in
    build) node "$lab/verify.mjs" "$id";;
    trace) node "$lab/trace.mjs" "$id"; node "$lab/isolate.mjs" "$id";;
    desktop)
      MODE=layout bash "$lab/desktop.sh" "$key" >/dev/null
      MODE=layout node "$lab/http.mjs" "$key"
      node "$lab/product.mjs" "$id"
      if jq -e '.views.C4.chosen' "$lab/layout/$key.json" >/dev/null; then
        for m in project parent audit; do MODE=$m bash "$lab/desktop.sh" "$key" >/dev/null; done
      fi
      node "$lab/delivery.mjs" "$id";;
    package) node "$lab/package.mjs" "$id"; node "$lab/rooted.mjs" "$id";;
    install|strict) node "$lab/$mode.mjs" "$id";;
    *) exit 2;;
  esac >>"$CANVAS_RUNS/$id-$mode.log" 2>&1
done
echo "$(date -u +%T) $id complete"
