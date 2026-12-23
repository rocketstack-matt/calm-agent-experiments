#!/bin/bash
set -eu
source "$(dirname "$0")/env.sh"
mkdir -p "$lab/calibration"
run(){
 local d="$CANVAS_RUNS/$1" stage=$2 key=$3
 cp "$lab/inputs/$stage/"{stage,spec.json,baseline.architecture.json,intent.decorator.json} "$d/sandbox/"
 cp "$lab/"{calm.mjs,plan.mjs,notation.mjs,release.mjs,preview.mjs,preview.sh,open.cjs,relationships.mjs} "$d/sandbox/"
 node -e 'process.chdir(process.argv[1]);process.argv=["node","sandbox/calm.mjs","intent","check","--json"];import(process.cwd()+"/sandbox/calm.mjs")' "$d" > "$lab/calibration/$key.json" || test $? -le 2
 jq -c --arg key "$key" '[$key,.status,.evidence|if type=="object" then map_values([.ok,.detail]) else . end]' "$lab/calibration/$key.json"
}
export -f run
printf '%s\n' 'cal1 extract s15' 'cal2 extract s03' 'cal3 whole w04' 'cal4 whole w10' 'cal5 whole s04' | xargs -n3 -P4 bash -ec 'run "$@"' _
