#!/bin/bash
set -euo pipefail
root=${CANVAS_RUNS:-$PWD/sandbox/canvas-test}
test "$(git -C "$root/base" rev-parse HEAD)" = 31bbf33c1f4b4759bcaefb2bf39c60a0941002ef
for id in "$@"; do
    dst="$root/$id"
    test ! -e "$dst"
    cp -a "$root/base" "$dst"
    mkdir -p "$dst/sandbox"
    for path in node_modules */node_modules; do
        test -d "$dst/$(dirname "$path")" || continue
        mkdir -p "$dst/$path"
        static=()
        for file in "$PWD/$path"/* "$PWD/$path"/.bin; do
            [[ -e $file || -L $file ]] || continue
            base=${file##*/}
            if [[ $base = @finos || $base = .bin || -L $file ]]; then
                cp -a "$file" "$dst/$path/"
            else
                static+=("$file")
            fi
        done
        if ((${#static[@]})); then ln -s -t "$dst/$path" "${static[@]}"; fi
    done
    cp -a --parents {calm-models,calm-widgets,shared,calm-diagram}/dist "$dst"
    git -C "$dst" status --porcelain
    echo "$id ready"
done
