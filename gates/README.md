# Canvas: executable change intent

The prototype checks the submitted code against a proposed [CALM decorator](inputs/whole/intent.decorator.json) or [indexed notes](inputs/whole/direction.md). Both describe the same dependencies. No CALM release contains these commands. The exercise used disposable copies of [31bbf33](https://github.com/finos/architecture-as-code/commit/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef).

## Replay without a checkout or model access

From the extracted `gates` directory, use Node 26 and Git. These commands use the recorded observations. They do not apply the patches, execute the submitted code or contact a service.

```sh
sha256sum -c SHA256SUMS --quiet
node score.mjs --verify
node --test contract.test.mjs
node focused.mjs
node proof.mjs s03
```

`node proof.mjs s15` exits 1: the Java build uses the shared file, but the UI still uses private drawing functions. `node proof.mjs s11` exits 2: the agent did not have the checker, so no first-step receipt exists. S03 exits 0 for both new links. This later check does not assess the preserved editor link or authorise a handover. Compare [S15’s first check](patches/s15-extract.json) with the [compiled origins](ownership/s15.json) and [S03’s origins](ownership/s03.json). The two observations must identify the same source tree. A missing, mismatched or unrecognised input is not a pass.

## What changed between the two studies

In test 13 all 16 submissions that met the design and maintenance checks silently lost the shapes file when its source went missing. `replay-old/` tests all 30 earlier submissions with the new checker. `alternate-source/` uses the actual path on the three successful designs that used different directories. `previous.json` identifies earlier patches. IDs repeat between the studies and refer to different submissions.

Test 14 adds the Hub Maven build to the model and two explicit decisions to both guided formats: keep one copy of `core.json` and reject a missing file, and support inherited local C4 settings. The experimental Hub-only Docker recipe is outside the support contract. Everyone could regenerate the dependency lock offline. The earlier text search is no longer in use. A difference between studies cannot identify the effect of the tool.

The comparison is within test 14. `allocation.json` has one run for each model, route and guidance combination. Only the two `+` groups had the checker and the instruction to use it. Compare each with its unassisted counterpart, holding the other factors constant. The six brief-only runs still had repository guidance, but no architecture prescription. The 11 decisions are prose in both guided formats. The indexed version uses a fixed grammar and a JSON example. CALM supplies typed relationships; the step decorator, check registry and bindings to code are prototypes.

| Result | Guided without checker | Guided with checker | Brief only |
|---|---:|---:|---:|
| Build contract alone | 8/12 | 12/12 | 0/6 |
| Working demo after original regressions | 8/12 | 7/12 | 4/6 |
| Also met design and maintenance requirements | 8/12 | 7/12 | 0/6 |
| Full assessment | 7/12 | 4/12 | 0/6 |

The build rule improved only in Haiku’s four guided pairs. The tool won no pairs on the full outcome, lost three and tied nine. W04, W05 and S05 all failed a feature registry test. The guided formats scored 7/12 for indexed prose and 4/12 for CALM across both tool conditions. These counts do not establish causation, a general ranking or equivalence.

## Separate advice from assessment

1. **Assignment.** Haiku 5.5, Sonnet 5.6 and GPT-6.2 Sol ran at default effort. Each had five single assignments (W, 30 minutes) and five chains (S, 10 + 13 + 7 minutes). Only the cumulative patch carried over: prepare drawing, integrate C4, then finish Layers. `inputs/` contains stage-specific jobs, architecture, spec and proposed decorator. `prepare.mjs` validates the inputs against CALM 1.4 and the local draft `standard.json`. A baseline is the intended starting point, not evidence of completion. `patches/` contains all 60 coding assignments. `initial` is the final migration before the follow-up. S08 and S12 submitted empty patches. All 30 received a fresh same-model agent for [the Unicode task](follow.md), without a design reminder.
2. **Local advice.** In a prepared checkout, `node sandbox/calm.mjs intent plan` selects known checks. `intent check --json` runs the module’s Maven resource lifecycle with and without the source, an offline npm installation dry run, and both release selectors with seven workflow filters. When a view is due, it also opens desktop VS Code offline against an unsaved document and inherited settings. `intent status` checks the recorded plan, input, tool, source and bundle fingerprints. It does not authenticate the result or prove the bundles came from this source. The design cannot supply commands. A local check is never independent approval.
3. **Agent use.** `patches/*.json` records 57 starts and 48 results over 24 assisted assignments. Of those results 29 passed, 10 failed and 9 were unknown. Seven assignments went from a failure to a pass. The final recorded source differed from the submission for W09 and S10. `replay-new/` uses the same final CALM plan on every submitted patch, including controls. All 30 received the same independent assessment, irrespective of tool use. The Maven module check is reused in the build score, alongside independent root checks. All six assisted extraction receipts passed, including S14 and S15. The later `ownership.mjs` and `proof.mjs` checks found both incomplete moves. The agents did not have these checks.
4. **Independent assessment.** `runs/` records source builds, VS Code typechecking, 40 original tests and bundle maps. `layout/`, `product/` and `http-layout/` cover two views and their controls, unchanged unsaved text and file, monitored requests, VSIX entries, the Hub browser fixture with real HTTP replies, and local versus HTTP results. `equivalent-*` recognised valid return controls for S01 and S04. The original fast probe still rejected S04 and W10. `isolation/` tests library and host dependencies. `follow/` contains the fix, 12 before/after cases, tracing into both builds and release simulation. `reactor/` tests the root Maven entry point with normal and altered bytes, stale output and the entire sibling removed. `project/`, `parent/`, `audit/`, `delivery/` and `install/` cover both settings, read-only behaviour, lint, workflow paths, platform checks, a clean offline install, eight workspace builds and the extension suite. Dependent probes need a working view. Missing evidence earns no credit.
5. **Challenge the diagnosis.** The first Hub test run failed on W05 and three identical reruns passed (`repeats/`). The extension suite still failed, so accepting the reruns does not change the full result. The tool passed 14 final submissions, of which nine passed the full assessment. We selected two existing test files after seeing the misses. `focused.mjs` with no arguments reads all 30 stored reruns of those files and combines the results with lint. Three failed the registry test, one failed the core dependency rule, and lint identified the remaining miss. The combined test still rejected two full successes. This is a diagnosis on the same sample, not independent validation of a better checker. It does not change the primary score.

## Limits and raw reproduction

The [protocol](protocol.md) and inputs were fixed before coding (`freeze.json`). Controls started before we fixed the checker for assisted runs (`tools.json`). The hashes identify content, not timing. `score.mjs` verifies the frozen files, equivalence of the two plans at four steps, patches and follow-ups, then recomputes `report.json`. `SHA256SUMS` covers the archive except itself. Some bug examples contain unpaired UTF-16 escapes. Use JSON.parse to read them.

Time limits were self-managed. Agents shared an orb and cache. S14 reported a read-only search into the parent checkout and S15 reported reading its single-commit history. Both stayed in the results. Removing those two matched pairs gives build scores of 8/10 versus 10/10 and full scores of 7/10 versus 4/10, without versus with the checker. There is no estimate of human review time. The checks cannot prove privacy, all configuration paths, linked files, full documentation coverage, actual release or deployed behaviour. Source maps and UI labels can miss equivalent designs. No implementation was released.

The raw harness writes evidence. Use an isolated disposable copy without credentials before executing any submitted patch. The experiment used Linux, Node 26.15.1, npm 11.21.3, Java 21, cached Maven and npm dependencies, Playwright, Chromium, desktop VS Code, Xvfb and network namespaces. Run from the pinned repository root with built dependencies. `env.sh` sets `CANVAS_RUNS`, which needs a pristine single-commit `base` checkout plus `VSCode-linux-x64/code`. Set `JAVA_HOME` first. `verify.mjs ID` stages a saved patch and builds it. `execute.sh` provides the desktop, replay, package and install steps; `follow.sh` prepares the maintenance checkout, and `trace.mjs ID --replay` replays its patch. `focused.mjs ID` reruns the two test files. The earlier study is needed only to execute the earlier patches again. None of this setup is needed for the portable replay above.
