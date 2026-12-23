# Canvas 16: mandatory repair before handover

Mandatory checks stopped two incomplete moves. Agents fixed one more starting patch than they did with warnings alone. Both policies delivered nine sound preparations with a working follow-up out of twelve assigned attempts under the agreed checks. A further check of the calling application exposed an untested interface mismatch in three of the 19 passes.

## Replay the scores offline

From this directory, use Node 26. These commands read the captured evidence. They do not run the submitted code, call models, install dependencies or rebuild the applications.

```sh
sha256sum -c SHA256SUMS --quiet
node score.mjs --verify
node --test evidence.test.mjs
```

[report.json](report.json) links the pairs to their results. The [scorer](score.mjs) checks the frozen files, hashes, submission windows, build results, seven checks, routing and separate assessments. The [tests](evidence.test.mjs) include the deadline boundary, incomplete evidence, the pair counts and the two sensitivity analyses. Hashes establish file identity, not the date or authenticity of a run.

## One step, two policies

The assignment was to move Hub’s drawing code into a library that VS Code could use later. The first step had to leave Hub working without adding the editor features. We reused four exact first-step Git patches from test 15 against [31bbf33](https://github.com/finos/architecture-as-code/commit/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef). The IDs refer to the preparation stage, not to the final migrations. S14 and S15 moved only the shapes file. S10 moved the code but raised 93 errors with the library’s three original compiler settings. S03 passed. We deliberately selected these cases. They do not estimate the frequency of a bad handover.

Each of Claude Haiku 5.5, Claude Sonnet 5.6 and GPT-6.2 Sol made one attempt per patch and policy. The [protocol](protocol.md), [inputs](freeze.json) and [assignment list](allocation.json) identify the comparison. Both agents in a pair got the same [spec](inputs/spec.json), [architecture](inputs/baseline.architecture.json), [proposed decorator](inputs/intent.decorator.json), incoming diagnostics and tools. Compare [advisory.md](advisory.md) and [mandatory.md](mandatory.md). Both ask for repairs. Only the handover policy changes. This does not compare CALM against prose.

Each of 24 agents had 600 seconds to submit code. The clock started when the job was revealed. The tool saved the patch at the start of a check and on explicit save. The last in-time snapshot counted. Times in the report are seconds to that save, rounded up, not total cost. No extensions or retries. We rebuilt each submission in a clean copy. An advisory run always passed its patch on. A mandatory run needed a successful build and every check to pass. No result was unknown in this sample.

| Result | Advisory | Mandatory |
|---|---:|---:|
| Repaired defective starts | 6/9 | 7/9 |
| Kept the good control passing | 3/3 | 3/3 |
| Qualified for handover | 9/12 | 10/12 |
| Actually sent on | 12/12 | 10/12 |
| Sent despite a failed check | 3/12 | 0/10 |
| Delivered preparation and fix per assignment | 9/12 | 9/12 |

Sonnet and Sol each repaired all three bad starts in both conditions. Haiku repaired none with warnings and S10 with mandatory checks. In all four Haiku attempts on S14 and S15 the submitted patch was unchanged. All six control attempts passed. R21, R22 and R24 added tests, so only three left the control byte-for-byte unchanged. The assessment measures retained behaviour and structure, not minimal edits.

## Follow one handover

1. Compare [S15](start/s15-extract.patch), its [initial result](calibration/s15.json) and [separate assessment](reference/s15.json). The same patch entered both Haiku runs. The saved [advisory](patches/r02-extract.json) and [mandatory](patches/r01-extract.json) receipts contain local check results. The fresh builds rejected both: [R02](gate/r02.json) proceeded, [R01](gate/r01.json) stopped.
2. Each transferred patch went to a new same-model agent for a [six-minute label fix](ticket.md). No earlier conversation or diagnosis travelled with it. [R02’s follow-up](follow/r02.patch) fixed the label in Hub’s private copy. [The probe](after/r02.json) confirmed the behaviour and the wrong location. [R07](after/r07.json) got the label cases right but the library still failed to build. Neither counts as a delivery.
3. Compare [R07](gate/r07.json) and [R08](gate/r08.json) for the only changed preparation result. Haiku left 27 compiler errors with warnings and none in the library under mandatory checks. This one pair also accounts for the mandatory delivery win. The advisory delivery win was on the valid S03 control.

Two Haiku follow-ups edited files outside the assigned copy. We saved those diffs separately, reversed the stray changes and scored only the assigned copies. [R13](follow/r13.json) and [R20](follow/r20.json) submitted unchanged patches and received no credit. See `misplaced-u13.patch` and `misplaced-second.patch`. After the first two follow-ups (R13 and R02), the launch instructions also reminded agents to use absolute edit paths. Removing both affected pairs, including their counterparts, leaves 8/10 advisory and 9/10 mandatory. This is a sensitivity check, not a replacement score.

## What the checks establish

The [prototype](calm.mjs) binds known obligations to [specific tests](plan.mjs). It is not a released CALM command. A separate checkout checked a fresh library build, Maven packaging with its own project root, the offline install plan, release selection, drawing origins in Hub, 37 editor tests, editor lint and the destination compiler rules. The [destination check](destination.mjs) includes excluded lens code and tests. It enforces strict, noUncheckedIndexedAccess and exactOptionalPropertyTypes. All 24 passed the 37 editor tests.

[challenge.mjs](challenge.mjs) built the library with both host source trees hidden, imported its public API, restored the hosts, built Hub, traced three drawing functions, looked for stale private definitions, compiled all the library source and ran the lens tests. A missing library test suite alone does not fail this probe. For the 22 follow-ups we repeated that assessment, ran [12 examples](cases.json) and traced four marked helper functions into Hub’s bundle. `label` tests the examples and bundle trace. Delivery also needs the preparation and the subsequent assessment to pass. We did not rerun the entire seven-check gate after the label fix.

Replaying both routing policies on all 24 saved preparations admits 24 with warnings or 19 with mandatory checks. Those 19 match the separate assessment. This is a comparison on identical submissions, not five actual blocked runs. The checks overlap, recognise particular file layouts and function names, and do not establish full product behaviour, release readiness or safety.

## What both assessments missed

The [extra Hub compiler check](host.mjs) compared production diagnostics on the saved preparations with the [unmodified baseline](host/base.json), which already had 162. We used exact diagnostic lines and inspected the differences. [S10](host/s10.json) introduced a mismatch at [DiagramLensView.tsx:90](https://github.com/finos/architecture-as-code/blob/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef/calm-hub-ui/src/extensions/lens/DiagramLensView.tsx#L86-L91). The library returned unknown[] where Hub expected ScreenBlock[]. R08, R11 and R12 retained [that mismatch](host/r08-detail.txt). R09 and R10 used a type assertion, which does not validate the value at runtime. We did not establish a runtime fault.

Adding a retrospective requirement of no new production diagnostics in Hub at handover leaves 8/12 advisory and 7/12 mandatory deliveries. Do not combine this condition with the checkout exclusion above. Only one pair changed preparation status in the main experiment. There was one observation per cell on a shared machine, and the two incomplete starts were similar. The results cannot establish a model ranking or a general improvement in repair rates.

## Rebuilding a saved submission

Treat agent patches and builds as untrusted. Use isolated disposable copies without credentials. The live harness writes results. For a rebuild, use Linux, Node 26.15.1, npm 11, Java 21, the pinned repository with offline npm and Maven caches, and built calm-models, calm-widgets, shared and calm-diagram. Place a working copy of this directory under that repository so dependencies resolve. From the repository root, set JAVA_HOME and source its `env.sh`. Provide `base` (clean single-commit checkout at the pin) and `pristine` (matching offline install) under CANVAS_RUNS. The harness copies base and hard-links immutable dependency files. Use a fresh destination for each run.

`node "$lab/trial.mjs" gate r08` prepares a clean copy and repeats the gate. Move the existing gate receipt aside in the disposable copy first, since the harness refuses to overwrite differing results. `node "$lab/challenge.mjs" before r08` and `node "$lab/challenge.mjs" after r08` rebuild the two assessments. `node "$lab/host.mjs" r08` needs the checkout left by the gate. The portable offline replay above needs none of these services or caches. Nothing in this experiment was merged.
