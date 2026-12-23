#!/bin/bash
set -eu
source "$(dirname "$0")/env.sh"
id=$1; key=$1-extract; dir=$CANVAS_RUNS/check-$key
bash "$lab/seed.sh" "check-$key"
git -C "$dir" apply --index --whitespace=nowarn "$lab/patches/$key.patch"
npm --prefix "$dir" run build -w calm-diagram >"$dir/sandbox/lib.log" 2>&1
for version in old new; do node "$lab/replay.mjs" "$id" "$version" extract; done
node "$lab/rooted.mjs" "$id" extract
node "$lab/boundary.mjs" "$id" extract
rm -rf -- "$dir"
