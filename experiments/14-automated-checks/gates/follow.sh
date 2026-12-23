#!/bin/bash
set -euo pipefail
lab=$(realpath "$(dirname "$0")")
work=${CANVAS_RUNS:-$PWD/sandbox/canvas-test}
for id in "$@"; do
  stage=initial
  if test -f "$lab/patches/$id-repair.patch"; then stage=repair; fi
  if ! jq -e '.steps|all(.ok)' "$lab/runs/$id-$stage.json" >/dev/null; then echo "$id needs repair";continue; fi
  dst="$work/f-$id"
  bash "$lab/seed.sh" "f-$id"
  patch="$lab/patches/$id-$stage.patch"
  if test -s "$patch"; then git -C "$dst" apply --index --whitespace=nowarn "$patch"; fi
  git -C "$dst" diff --binary --full-index --cached HEAD | cmp - "$patch"
  cp "$lab/follow.md" "$dst/sandbox/ticket.md"
done
