# CALM verification prototype

Use CALM to identify the obligation and preserve evidence. Choose an independent observer for the behaviour that matters. The same rule for ownership accepted a misleading wrapper when the observer checked only the name of a function.

This is a standalone research build, not a released CLI command or a change to the CALM schemas. Node 26 is enough for all four commands below. The bundle includes the validator and schemas. Use a fresh extraction.

```sh
node replay.cjs
node negative.cjs
node live.mjs
node calm.cjs verify --intent cases/hub/intent.json --evidence receipts/hub/split-writer.json --output review
```

`replay.cjs` validates checksums, resolves the controls and re-evaluates 93 observations (including the same inputs under different policies). `negative.cjs` tests invalid policies, absent evidence, graph mutations, exit codes and an explicit trust limitation. `live.mjs` executes the four bundled Layers services one at a time on loopback and compares all 156 replies with the independent captures. It leaves fresh results under `live-*`. The last command **should exit 1**: REST and MCP have different owners. Compare `review/evaluation.json` with `samples/unavailable/evaluation.json`. Use `receipts/hub/rename.json` and a fresh output folder to see a passing alternative.

## What the framework does

1. Resolve the draft change intent against a local CALM 1.4 architecture, verify its scope and digests and find its control. These are study-specific maintenance packets derived from the original designs, not a claim that the historical changes used them. Each packet has one control and one inline requirement. The prototype handles `connects` relationships and rejects unresolved prerequisites. It does not evaluate whole timelines, discover controls from a diff, or prove that scope is complete.
2. Match the worked example to a case in the approved specification. Use the local requirement schema to select one of three trusted profiles. Only the code in `profiles.cjs` interprets the expectations. Model-supplied commands and network references are never executed. `boundary/v1` checks all observed paths against a folder. `shared-owner/v1` requires one common direct target for all named callers. `projection/v1` checks a Hub lens response and compares typed directed relationships by CALM identity, including multiplicity. Exact ordered batches are optional. Each profile can also compare a literal observed value.
3. Read observations, not a candidate's overall verdict. Exit 0 for `met`, 1 for `not-met`, 2 for invalid configuration or an invocation error. A required observation that is missing or bound to a different intent yields `evidence-not-available`; an observed violation yields `assertion-failed`. These are local cause strings, not new CALM statuses. No empty selection counts as a pass. In production the CI orchestrator must also turn failed collection into a missing-evidence result, even if a provider never starts.
4. Save the target, detailed report and a [standard control evaluation](https://github.com/finos/calm-schema/tree/100187620ff1c874d865f75b5a0422b70ddf69a4/standards/control-evaluation). The engine policy hash pins the intent, which pins both inputs. `frozen.sha256` pins the implementation separately. The runner validates the standard and both decorator envelopes. An execution decorator would describe attempts and routing separately.

**Trust boundary.** An operator must supply an approved intent, trusted collector and correct build. A source label is not an attestation. The negative suite demonstrates that relabelling a passing receipt for another binary still passes. CI must generate evidence from the exact build, check the digests before publishing and retain the report with access controls. A reserved writer restricts who may upload, not whether an observation is true. Local example targets and report references need resolving to stable URLs before publication.

## What transferred

| Test | What happened | What still needs domain knowledge |
| --- | --- | --- |
| Canvas | All 6 faulty starts failed, clean passed, 15 of 18 repairs passed. Origins alone found 3 starts. | The source maps and 10 endpoint observations per input come from the earlier instruments. The other 3 starts need editor, missing-file or type checks. This does not re-run the build. |
| Hub | All 7 planted violations failed; a shared rename and cloning manifest entries passed. The split writer passed the history subset but failed both direct ownership checks. | Java adapter classes and methods, REST/MCP, browser and storage fixtures. Direct targets were re-read with `javap` from 7 matched JARs. Other observations were replayed. A wrapper still needs tracing. |
| Layers | Historical Hub 16/16, A and F 2/16, C and E 13/16. All 8 repairs and 8 successors preserved meaning across 39 cases. Only the successors also met the 11 batching requirements. | The expected meaning of each type and the mapping between this lens format and CALM. `meaning` and `batching` reuse the same replies. |
| New repairs | Haiku 5.5, Sonnet 5.6 and GPT-6.1 Sol each repaired the same A source from 2/16 to 16/16, and from 0/12 to 12/12 on withheld cases. | One assignment each, explicit check command, shared orb with instruction-based isolation, no prose control. Each saw 16 examples and the spec. Clean rebuilds used only each agent's two source and test files. The previous scorer agreed on 28 cases. The 11 later batching cases were outside the job. |

The initial five packets (`canvas`, `hub`, `history`, `cards`, `layers`) contain 41 cases: 3 origin checks, 3 shared-owner checks, 16 graph examples and 19 literal comparisons. Of the latter, 10 consume individual test outcomes. All 41 use configuration for the decision once observations exist. **No original harness went away.** The experiment did not measure a reduction in engineering hours. The reusable source is `runner.cjs` and `profiles.cjs`; the examples, model bindings and observers are separate. The `tools` folder contains lab instruments for provenance. Only `observe.mjs` is needed for live replay; the other instruments use the original study directories or Git and development dependencies.

## The fourth change exposed an unreliable shortcut

We fixed the selection rule and froze the implementation before selecting [#3379](https://github.com/finos/architecture-as-code/commit/0e87812c732d62d93d5d2f9c5a611dce9feef92c). The CLI should own process exit, so shared validation remains safe to call from another host. The frozen TypeScript collector locates declarations. The later collector looks for syntax such as `process.exit` even when assigned to a variable. Both use the unchanged `boundary/v1` rule. `tools/holdout.cjs` creates the variants in separate exports of both source roots; `tools/effects.cjs` repeats the scan with the later collector. These are static probes, not builds of the altered trees.

| Source | Required | Declaration | Property access, after inspection |
| --- | --- | --- | --- |
| Parent | Reject | Reject | Reject |
| Historical change | Accept | Accept | Accept |
| Duplicate in shared | Reject | Reject | Reject |
| Move within CLI | Accept | Accept | Accept |
| Rename, preserve export | Accept | Reject | Accept |
| CLI wrapper calls shared helper | Reject | Accept | Reject |
| Shared helper aliases exit | Reject | Accept | Reject |

The first four probes were planned. The last three are stress tests. The later 7/7 is a fitted result, not another blind trial. Property access is still a proxy: it does not resolve shadowing, named imports, computed accesses or reachability. This is evidence for an advisory check, not permission to merge.

## Hub publication is a separate decision

`writer-check.json` records a local test on [historical Hub](https://github.com/finos/architecture-as-code/tree/96fe3674a2b122243a0d619ea0ff77b109e3197d), using the generated passing decorator with distinct test IDs. With `control-evaluation` reserved to `compliance`, CI received 403 and compliance 201. With `compliance,ci`, CI received 201 and a developer 403. Both accepted results read back intact. All had ordinary namespace write permission. No shared Hub was touched. This tests storage permissions only, not the compliance extension or diagram display.

Keep [mapping and declaration](https://github.com/finos/architecture-as-code/pull/4141) separate from evaluation. [Issue #4017](https://github.com/finos/architecture-as-code/issues/4017) proposes reserving this type to the extension. If that policy is adopted, give the trusted evaluation publisher an explicit reservation or have the trusted writer accept verified results. Prefer one CI publisher over granting every coding agent permission.

## Sources and checksums

Source for the [Layers mapping](https://github.com/finos/architecture-as-code/blob/47b21ce1b7119a572396269a71bca2251fcd7bf8/calm-hub-extensions/ea-layers/src/lens.ts#L182-L205), [Canvas baseline](https://github.com/finos/architecture-as-code/tree/31bbf33c1f4b4759bcaefb2bf39c60a0941002ef), [CALM schemas](https://github.com/finos/calm-schema/tree/100187620ff1c874d865f75b5a0422b70ddf69a4). The change-intent schema is a local draft. The verification requirement uses an example URL. `calm.cjs` bundles `runner.cjs` for Node with esbuild 0.28.2, Ajv 8 and ajv-formats; see `licenses/`. `SHA256SUMS` detects accidental edits, not authorship. Original trial intent, public examples, rebuilt replies, model patches as full source, unit logs and independent scores are included. The historical test services and full repositories are not.
