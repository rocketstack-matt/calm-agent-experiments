#!/bin/bash
set -euo pipefail
lab=$(realpath "$(dirname "$0")")
work=${CANVAS_RUNS:-$PWD/sandbox/canvas-test}
prev=$1; next=$2; shift 2
node "$lab/save.mjs" "$prev" "$@"
for id in "$@"; do
    test ! -e "$work/$id-$prev"
    mv "$work/$id" "$work/$id-$prev"
    bash "$lab/seed.sh" "$id"
    patch="$lab/patches/$id-$prev.patch"
    if test -s "$patch"; then git -C "$work/$id" apply --index --whitespace=nowarn "$patch"; fi
    git -C "$work/$id" diff --binary --full-index --cached HEAD | cmp - "$patch"
done
node "$lab/prepare.mjs" "$next" "$@"
