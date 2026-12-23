#!/bin/bash
set -euo pipefail
root=${CANVAS_RUNS:-$PWD/sandbox/canvas-test}
test "$(git -C "$root/base" rev-parse HEAD)" = 31bbf33c1f4b4759bcaefb2bf39c60a0941002ef
for id in "$@"; do
    dst="$root/$id"
    test ! -e "$dst"
    cp -a "$(realpath "$root/base")" "$dst"
    mkdir -p "$dst/sandbox"
    # npm can remove packages inside a symlinked @scope during a Maven frontend build.
    # Give each worker its own directories, sharing only immutable package files.
    while read -r folder; do
        cp -al "$folder" "$dst/${folder#"$root/pristine/"}"
    done < <(find -H "$root/pristine" -name node_modules -prune)
    cp -a --parents {calm-models,calm-widgets,shared,calm-diagram}/dist "$dst"
    git -C "$dst" status --porcelain
    echo "$id ready"
done
