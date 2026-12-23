#!/bin/bash
set -euo pipefail
source "$(dirname "$0")/env.sh"
id=$1
if [[ ${2:-before} == after ]]; then
  node "$lab/trial.mjs" collect-ticket "$id"
  node "$lab/trial.mjs" post "$id"
  node "$lab/challenge.mjs" after "$id"
else
  if [[ ! -f "$lab/patches/$id-extract.json" ]]; then node "$lab/trial.mjs" collect "$id"; fi
  node "$lab/trial.mjs" gate "$id"
  if jq -e .forward "$lab/gate/$id.json" >/dev/null; then node "$lab/trial.mjs" ticket "$id"; fi
  node "$lab/challenge.mjs" before "$id"
fi
