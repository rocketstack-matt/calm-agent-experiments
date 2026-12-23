#!/bin/bash
set -euo pipefail
lab=$(realpath "$(dirname "$0")")
id=$1; stage=${2:-initial};key=$id-$stage
if ! test -f "$lab/runs/$key.json";then node "$lab/verify.mjs" "$id" "$stage";fi
if ! jq -e '.steps|all(.ok)' "$lab/runs/$key.json" >/dev/null;then echo "$key failed";exit 1;fi
if ! test -f "$lab/desktop/$key.json";then bash "$lab/desktop.sh" "$key" >/dev/null;fi
node "$lab/http.mjs" "$key"
if ! test -e "${CANVAS_RUNS:-$PWD/sandbox/canvas-test}/f-$id";then bash "$lab/follow.sh" "$id";fi
