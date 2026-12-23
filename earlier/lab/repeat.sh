#!/usr/bin/env bash
# Run from a disposable tools checkout, after inspecting the code and patches.
set -euo pipefail
lab=$(dirname "$(realpath "$0")")
dest=.amp/in/orb-backup/trials
test ! -e "$dest" || { echo "Use a clean checkout without $dest" >&2; exit 1; }
node "$lab/routing.mjs" | cmp - "$lab/routing.json"
node "$lab/prepare.mjs"
node "$lab/consumer.mjs" | cmp - "$lab/consumer.json"
for task in hub flow; do
  if [[ $task == hub ]]; then
    deps=(vitest@4.1.11 axios@1.20.0 axios-mock-adapter@2.1.0 loglevel@1.9.2)
  else
    deps=(vitest@5.0.5 diff@9.0.0)
  fi
  npm install --prefix "$dest/$task" --no-package-lock --no-save --no-audit --no-fund --ignore-scripts "${deps[@]}"
  for brief in "$dest/$task"/*/BRIEF.md; do
    run=${brief%/*}
    patch -d "$run" -p1 --batch --fuzz=0 < "$lab/${run##*/}.patch"
  done
done
node "$lab/score.mjs" > "$dest/repeated.json"
cmp "$lab/results.json" "$dest/repeated.json"
node "$lab/test-gate.mjs" | cmp - "$lab/verdicts.json"
node "$lab/drift.mjs" | cmp - "$lab/drift.json"
node "$lab/carry.mjs" | cmp - "$lab/carry.json"
echo 'Identical routing, consumer scan, patches, probes, focused suites, verdicts, history and client alternatives.'
node "$lab/later.mjs"
for id in larch pearl topaz aspen hazel cedar lapis maple dune pine agate; do
  patch -d "$dest/hub/$id" -p1 --batch --fuzz=0 < "$lab/$id.patch"
done
node "$lab/score-later.mjs" | cmp - "$lab/later-results.json"
node "$lab/score-edits.mjs" | cmp - "$lab/model-results.json"
node "$lab/score-local.mjs" | cmp - "$lab/local-results.json"
echo 'Identical November patches, model scores, review feedback, local edits and control cases.'
node "$lab/score-named.mjs" | cmp - "$lab/named-results.json"
node "$lab/growth.mjs" | cmp - "$lab/growth-results.json"
node "$lab/score-scope.mjs" | cmp - "$lab/scope-results.json"
node "$lab/handoff.mjs" | cmp - "$lab/handoff-results.json"
node "$lab/handoff.mjs" audit | cmp - "$lab/handoff-audit.json"
echo 'Identical three-model answers scored, decision books, scope checks and December integrations.'
node "$lab/index-pilot.mjs" | cmp - "$lab/index-results.json"
node "$lab/index-review.mjs" | cmp - "$lab/index-reviews.json"
node "$lab/browser-policy.mjs" | cmp - "$lab/browser-policy.json"
echo 'Identical import history, indexed prose and CALM checks, seeded cases and maintenance reviews.'
node "$lab/hub/probes.mjs" --controls
node "$lab/hub/run.mjs" | cmp - "$lab/hub/results.json"
node "$lab/hub/run.mjs" --extended | cmp - "$lab/hub/extended.json"
node "$lab/hub/audit.mjs" --audit | cmp - "$lab/hub/audit.json"
node "$lab/hub/route-test.mjs" | cmp - "$lab/hub/route-results.json"
echo 'Identical Hub paths, query plans, repairs, budget sensitivity, stream checks and rerouting.'
node "$lab/field/report.mjs" | cmp - "$lab/field/report.json"
node "$lab/d18/prepare.mjs" "$lab" "$dest" preflight | cmp - "$lab/d18/allocation.json"
node "$lab/d18/policy.mjs" | cmp - "$lab/d18/policy.json"
node "$lab/d18/report.mjs" | cmp - "$lab/d18/report.json"
echo 'Saved full-checkout Hub results, D18 inputs, checks and decisions match. No server rebuild.'
