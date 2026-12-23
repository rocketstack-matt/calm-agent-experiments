#!/bin/bash
set -euo pipefail
source "$(dirname "$0")/env.sh"
mode=$1; id=$2; key=$id-initial
one(){
 case "$mode" in
  build)
   node "$lab/save.mjs" initial "$id"
   node "$lab/verify.mjs" "$id"
   bash "$lab/follow.sh" "$id";;
  trace)
   node "$lab/trace.mjs" "$id"
   node "$lab/isolate.mjs" "$id";;
  desktop)
   MODE=layout bash "$lab/desktop.sh" "$key" >/dev/null
   MODE=layout node "$lab/http.mjs" "$key"
   node "$lab/product.mjs" "$id"
   if jq -e '.views.C4.chosen' "$lab/layout/$key.json" >/dev/null; then
    for m in project parent audit; do MODE=$m bash "$lab/desktop.sh" "$key" >/dev/null; done
   fi
   node "$lab/delivery.mjs" "$id";;
  install) node "$lab/install.mjs" "$id";;
  package) node "$lab/package.mjs" "$id";;
  original) node "$lab/replay.mjs" "$id" old;;
  replay) node "$lab/replay.mjs" "$id" new;;
  *) exit 2;;
 esac
}
echo "start $mode $id";one;echo "done $mode $id"
