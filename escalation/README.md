# Canvas 17: retry or change models?

On the same four failed Haiku patches, a fresh Haiku worker delivered two repairs. Sonnet and Sol each delivered four. All three fixed the compiler problems. The difference was in the two attempts to move the renderer out of Hub. All ten accepted repairs also passed a separate maintenance task.

## Replay the scores offline

Unpack the archive and run these commands from `escalation/` with Node 26. They verify the files and score the saved evidence. They do not run agent code, rebuild applications, contact a model or require a network connection.

```sh
sha256sum -c SHA256SUMS --quiet
node score.mjs --verify
node --test evidence.test.mjs
```

The [report](report.json) includes all starts, stops, matched differences, timings and additional observations. [score.mjs](score.mjs) checks the input identities, deadline, selected patch, build, subchecks, audit, forwarding decision and follow-up for each assignment. The [tests](evidence.test.mjs) cover missing checks, an out-of-time save, a direct type assertion, the six controlled faults, the invalid note and the final counts. Some pre-fix examples contain unpaired UTF-16 surrogates. Use Node to read them. Hashes establish file identity, not when an agent ran or who ran it.

## One preparation, four starting points

The job was to make Hub’s diagram code reusable by the VS Code editor. During this first step Hub must still use the drawing code, the build must package the shared shapes and the editor must still exchange unsaved changes. The new editor features belong to a later step. The [specification](inputs/spec.json), [architecture](inputs/baseline.architecture.json) and [proposed intent decorator](inputs/intent.decorator.json) identify that boundary. The decorator uses a [draft standard](standard.json). We wrote the [mapping to executable checks](plan.mjs) and [prototype command](calm.mjs) for this trial. Neither ships with CALM.

We took the distinct Haiku failures from test 16 under the new checks. Each `.patch` is a complete Git diff from [31bbf33](https://github.com/finos/architecture-as-code/commit/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef), including the follow-ups. Do not stack them. `start/` contains the prior patches and receipts, `calibration/` their new results.

| Starting patch | Why it failed | Haiku retry | Sonnet transfer | Sol transfer |
|---|---|---|---|---|
| [R01](calibration/r01.json) | Only the shapes moved. Three Hub test files also failed to load. | [E01 blocked](gate/e01.json) | [E02 delivered](after/e02.json) | [E03 delivered](after/e03.json) |
| [R14](calibration/r14.json) | Hub’s tests passed, but it still used its own drawing code. | [E07 blocked](gate/e07.json) | [E08 delivered](after/e08.json) | [E09 delivered](after/e09.json) |
| [R07](calibration/r07.json) | The move left 27 library type errors. Hub could not find the library’s type declarations. | [E04 delivered](after/e04.json) | [E05 delivered](after/e05.json) | [E06 delivered](after/e06.json) |
| [R08](calibration/r08.json) | The library built and the panel drew. Hub still expected `ScreenBlock[]` where it received `unknown[]`. | [E10 delivered](after/e10.json) | [E11 delivered](after/e11.json) | [E12 delivered](after/e12.json) |

R02 and R13 duplicated the two incomplete moves. R07 and R08 descend from the same earlier patch. R08 had passed the narrower checks in test 16. These are four selected patches from one migration, not four independent projects. There is one observation per model and patch. This tests a routing hypothesis, not general model quality, savings or the advantage of CALM over prose.

Read the [protocol](protocol.md), [frozen inputs](freeze.json) and [allocation](allocation.json). The original Haiku attempt and each second worker had ten minutes each. No unused time carried over. Each second worker started a new conversation with the same [job](job.md), design, tools and incoming diagnostics for that start. Retry meant Claude Haiku 5.5 again. The two transfers used Claude Sonnet 5.6 and GPT-6.2 Sol. Time ran from job reveal to submission. Checks could finish later. This limits time to save code, not tokens, cost or contention on the shared machine.

The checkouts were separate directories on the same machine, not separate machines. E02 created temporary scripts outside its checkout and removed them. E05 rebuilt the outer checkout’s ignored diagram output. Its contents matched the original. Neither changed tracked files there. We scored only the saved patches, rebuilt in fresh copies. Neither worker got a replacement run or extra time.

## Follow a repair through both ends

1. Compare [R08](start/r08-extract.patch) with the [last in-time E10 patch](patches/e10-extract.patch). Each [receipt](patches/e10-extract.json) records the input, manual saves and saves at check entry. We used the patch hash, not the worker’s account of the result. E01 and E07 returned the original input unchanged after 89 and 100 seconds respectively, rounded up to their last save.
2. We rebuilt each patch in a clean checkout. A failed build, failed check or unknown result stopped the handover. The [E10 gate](gate/e10.json) includes all eight checks. The gate and [separate audit](before/e10.json) agreed on all 12 repairs. Ten passed both. Each transfer gained the same two starts relative to retry, losing none.
3. A new Sol worker received each passing patch and a [six-minute emoji wrapping task](ticket.md), without the repair conversation. Compare [its submission](follow/e10.patch), [repeated gate](post/e10.json) and [second audit](after/e10.json). Each of the ten follow-ups passed the full checks again and all [12 label cases](cases.json). We traced four marked functions into the Hub bundle. This establishes inclusion, not that every runtime path executes them.

## What the checks establish

| Connection | First end | Other end |
|---|---|---|
| Canvas and editor | Load the host document and send the changed JSON. | [Use the real panel and bridge](bridge.ts) with the VS Code mock. Apply the edit to the right document without saving and ignore a read-only edit. |
| Renderer and Hub | Import the [built public API](endpoints.mjs), check shape fitting, preserve a valid panel, reject a missing block list and compile the moved code under the original strict settings. | Trace three drawing functions into Hub, compare Hub compiler errors and [render a node and note](panel.tsx) with the network mocked. |
| Shapes and Maven | Require the original source bytes and no duplicate at the old path. | [Run Maven resource processing](notation.mjs) with the file present, changed and missing. It must copy the bytes, propagate a change and stop with a named diagnostic on absence. |

Before assignment we [changed one end at a time](mutations.mjs) on R03. All [six probes](controls/mutations.json) rejected the corresponding fault. They cover a lost edit, a lost document, a missing library export, a dropped panel, a one-byte change to the required original and an incorrect Maven include. R03 and R19 passed unmodified. R09’s direct type assertion failed. Hub already had [162 production diagnostics](control.json). We compared the first 260 characters of diagnostic headers by file, code and message, ignoring line and column. This check recognises specific assertions and suppressions, not all ways to bypass a type checker.

The gate also ran 37 existing editor tests, editor lint, release selection and an offline npm install dry run. The [audit](challenge.mjs) hid both hosts while rebuilding the library, imported its public API, restored the hosts, built Hub, checked source maps and stale private definitions, compiled all library source and ran lens tests. Some checks overlap and depend on specific paths and function names. These tests do not cover the whole migration, a live VS Code or HTTP session, every valid block or a release. A supplementary [workflow path test](paths.json) failed identically on the pin and all 12 submissions: it picked up two sandbox paths in CLI tests. That failure was outside the score.

## What types do not settle

The [lens schema](https://github.com/finos/architecture-as-code/blob/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef/calm-hub/src/main/resources/META-INF/calm-extensions/schema/0/lens.schema.json#L22-L35) accepts objects and says the UI checks each block. The [alert schema](https://github.com/finos/architecture-as-code/blob/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef/calm-hub/src/main/resources/META-INF/calm-extensions/schema/0/blocks.schema.json#L247-L270) requires a string. We [compared a string with a number](holdout.mjs), then [put the number between two valid notes](mixed.mjs). The original application and seven repairs displayed it. E06 and E12 omitted it. E05 showed a warning. All kept the graph and both neighbours. This extra check used simulated extension replies on the repaired patches before maintenance. It did not change the scores.

For example, [E04](patches/e04-extract.patch) passed a generic block type into a parser that asserted the result. [E10](patches/e10-extract.patch) checked the block kind but not its text. [E12](patches/e12-extract.patch) checked the text too. The [Hub guide](https://github.com/finos/architecture-as-code/blob/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef/docs/docs/calm-hub/extension-blocks.md#L367-L384) describes unknown block types. Here the type was known and a field was wrong. A maintainer should define the fallback before making it a condition of handover.

## Rebuild a patch separately

Treat agent patches as untrusted. Use disposable isolated checkouts with no credentials. The portable replay above needs no application dependencies. For a rebuild use Linux, Node 26.15.1, npm 11, Java 21 and populated offline npm and Maven caches. Put a working copy of this directory under the pinned repository so its imports resolve. Build calm-models, calm-widgets, shared and calm-diagram. From the repository root set `JAVA_HOME` and source the study’s `env.sh`. Provide `base` (clean checkout at the pin) and `pristine` (matching offline install) under `CANVAS_RUNS`. The [seed script](seed.sh) copies the former and hard-links immutable dependency files from the latter.

Use fresh destination names. In the disposable evidence copy move the corresponding `gate/` or `post/` receipt aside first, since [trial.mjs](trial.mjs) refuses to overwrite differing results. Run `node "$lab/trial.mjs" gate e10` and `node "$lab/challenge.mjs" before e10` for the repair, then `node "$lab/trial.mjs" post e10` and `node "$lab/challenge.mjs" after e10` for the follow-up. The audit writes new receipts. This does not rerun the models. No CALM product code was published.
