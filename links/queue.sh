#!/bin/bash
set -eu
source "$(dirname "$0")/env.sh"
id=$1; shift
for mode in "$@"; do
  log="$CANVAS_RUNS/$id-$mode.log"
  echo "Starting $id $mode"
  if ! bash "$lab/execute.sh" "$mode" "$id" >"$log" 2>&1; then
    echo "Failed $id $mode: $log"
    test "$mode" != build || exit 1
  fi
done
echo "Finished $id"
