#!/bin/bash
# Use private copies, not the routing study's hard links: tests can write caches.
set -euo pipefail
source_root=$PWD/sandbox/canvas-routing
test "$CANVAS_RUNS" = "$PWD/sandbox/canvas-live"
[[ $1 =~ ^(worker|audit-after-[a-z0-9]+)$ ]]
dst=$CANVAS_RUNS/$1
test ! -e "$dst"
test "$(git -C "$source_root/base" rev-parse HEAD)" = 31bbf33c1f4b4759bcaefb2bf39c60a0941002ef
mkdir -p "$CANVAS_RUNS"
cp -a "$(realpath "$source_root/base")" "$dst"
mkdir -p "$dst/sandbox"
while read -r folder; do
    cp -a "$folder" "$dst/${folder#"$source_root/pristine/"}"
done < <(find -H "$source_root/pristine" -name node_modules -prune)
cp -a --parents {calm-models,calm-widgets,shared,calm-diagram}/dist "$dst"
test -z "$(git -C "$dst" status --porcelain)"
