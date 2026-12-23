#!/bin/bash
set -eu
lab=$(realpath "$(dirname "$0")")
key=$1-initial
MODE=layout bash "$lab/desktop.sh" "$key" >/dev/null
MODE=layout node "$lab/http.mjs" "$key"
if jq -e '.views.C4.chosen' "$lab/layout/$key.json" >/dev/null;then MODE=mapping bash "$lab/desktop.sh" "$key" >/dev/null;fi
