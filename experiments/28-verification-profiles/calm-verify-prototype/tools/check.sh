#!/usr/bin/env bash
set -eu
provider=calm-hub-extensions/ea-layers
npm run build --workspace "$provider"
out=$(mktemp -d run-XXXXXX)
echo "Checks: $out"
node tools/observe.mjs "$provider" cases/layers/intent.json "$out/evidence.json"
node calm.cjs verify --intent cases/layers/intent.json --evidence "$out/evidence.json" --output "$out/result"
