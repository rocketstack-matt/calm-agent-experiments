# What the UI selection means

The operator's setting chooses the assistant used by the browser. It does not limit an authenticated API client to that assistant. The separate product test uses local Hub processes, disposable users and two loopback providers. No model or live data is involved.

Read `product/upstream/outcomes.json` and `product/historical/outcomes.json` first. Each records the requested recipient, caller, namespace, HTTP response and actual calls. `storedDocument: true` means that the receiver got the exact two-node document seeded by the test. Compare the ten requests on each build, including a disabled service and denied reads. The `evidence/delivery` folders contain traces. This does not exercise automatic proposal application or test a deployed Hub.

The replay uses the narrower rule in `workspace/selection-rule.md`. Compare `selection-result.json` (browser vs direct call), `verdict.json` (original public result), `public-review.json` (review of the public checks) and `handover.json` (private checks as well). A control evaluation covers a public sample, not release certification. `workspace/README.md` describes the historical calibration and `READ-LENSES-FIRST.md` describes earlier coding rounds.

## What gets retired when a tab disappears?

`review/reference/transition.json` compares the same 210 checks on the historical workspace and guided-review builds. The new intent removes `decorators-tab` and `ui-opens-decorators`, while protecting `ui-draws-overlays`. Only `private.ui.decorators-retained` must reverse. It remains a failure against the original expectation. Inspect `review/reference/replacement/evidence/records` for two legacy links, three stored assessments and the difference between all records and the newest badge. `misplaced` and `incorrect-clock` change one fixture input each. The latter changes which badge exists, so the missing low badge prevents the remaining click observations. The seven other challenges change the interpreted plan or captured result in memory. No historical source was altered.

From the extracted root, `python3 -B extend.py` checks hashes, reproduces earlier grades, validates decorators and verifies these comparisons. Requires Python 3.11+, Node 26, Ajv 8 and ajv-formats 3. This offline check trusts the collector and recorded build identities. It does not start applications or agents. Counts include setup and completion checks. Product observations and historical calibration never count as candidate results.
