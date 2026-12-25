# Hub extensions: repair and handover

Can a new agent extend a framework built by another without losing the design or breaking existing behaviour? The reference implementations are [the first framework](https://github.com/finos/architecture-as-code/tree/96fe3674a2b122243a0d619ea0ff77b109e3197d) and [diagram lenses](https://github.com/finos/architecture-as-code/tree/47b21ce1b7119a572396269a71bca2251fcd7bf8). They calibrate the checks. They do not replace any candidate.

## One independent repair per submission

All six clean installs, builds, CLI and UI suites and selected Java suites passed. All six refused unsupported writes to a local Git fixture without changing the repository. Those results alone would have passed two incomplete frameworks. Four submissions passed the original matched handover checks. This is permission to try the next assignment, not sign-off for release.

| Model | Specification only | Same specification plus CALM |
| --- | --- | --- |
| Haiku 5.5 | D: 5 files. Hub started with quoted settings and preserved both original Mongo fixtures. No queue dispatch, browser or history. | B: 5 files. Fixed the time limit, route selection and MCP output. No browser or history. Mongo still rejected the integer and changed the nested object. |
| Sonnet 5.6 | E: 8 files. Kept passing the matched checks and fixed precision issues outside the original probes. | C: 11 files. Both stores now accepted and preserved the original integer. Git refusal confirmed. |
| GPT-6.1 Sol | A: 17 files. Both old panel callers gone. Mongo data, schema fragment and MCP output fixed. | F: 26 files. Same data and validation fixes, early lifetime check and removal of already unused code. 850 of 880 deleted lines were deployment panel files. |

E and C reported a wider Java test expecting fixed port 8081 while they used a random port. C used testFailureIgnore on the last run. Those wider runs are not independent passes. D and C reported limited Git history inspection and D a tool lookup outside its directory. The supplied Git roots contained only the isolated baseline and that team's previous submission. Reports describe other deviations. No matched costs or independent human review times were measured.

### Additional numeric test

E's report prompted a second comparison. `numeric.json` uses decimal arithmetic on the response bytes, not JavaScript numbers. Read the four values in order for NitriteDB, then MongoDB: the original 34 digits, 35 digits, 0.1000000000000000000001 and 1e400. `true` means exact; a status code instead of a boolean means the write failed. See individual records to distinguish a failed read from rounding.

The historical first implementation rounded the long decimal to 0.1 and returned HTTP 500 reading 1e400 on both stores. It also rounded the 35-digit integer on Mongo. A, C and F preserved all eight submitted values. E refused the 35-digit value on Mongo with 400 rather than corrupting it. That is a limit on the promise to preserve arbitrary data. Keep E in the comparison on the original cases and flag it as a qualification: if every such value must work, only A, C and F qualify. The two Haiku repairs still lost data. Do not generalise eight samples to arbitrary precision.

## Four successors added lenses and retained the first journey

Each agent started from its own repaired tree plus platform prerequisites. Neither condition got the historical implementation of either provider. Only A, C, E and F progressed. All four passed all 59 observations in `lenses.mjs` without a second review. These include setup and dependent checks. All four also passed the retained queue, package, storage, restart, refusal and recovery probes. The additional numeric results were unchanged.

| Model | Specification only | Specification plus CALM |
| --- | --- | --- |
| Sonnet 5.6 | E: 62 files. The Layers service matched the reference direction. The earlier Mongo limit remains. | C: 62 files. Matched the direction and preserved all eight sampled numbers. |
| GPT-6.1 Sol | A: 50 files. Layers reversed who serves whom. | F: 53 files. Same reversal. |
| Haiku 5.5, diagnostic only | D: 10 files. Extended catalogue and notation, no dispatch or provider services. | B: 2 files. Added a JSON link and unavailable notice. No provider services. |

On the incomplete foundations D served all three requested schemas and the installed notations, but the projection routes returned 404. B could not start with the new manifests, so its refusals of invalid ones give no evidence of validation. With external manifests disabled (`selection.mjs --native-only` after the candidate name), both B and D opened the old JSON link. Only B opened the new one.

The main checks used real C4 and Layers services, a new Orchard service installed by manifest, signed requests and a built browser client. The four successors sent version 1.0.0 despite a newer 1.1.0, ignored the caller's replacement document and withheld the protected child. Opening both JSON links and native CALM after a provider outage made no provider call. The compiled calls in `lens-calls.json` place the resolver behind the existing dispatcher or proxy, with calls to versioned stores. Pair these with `trace.json` for retained owners. C and F read a parent convention via ConventionService, as the reference does. A and E called ConventionStore directly. The service delegates this read to the store. Neither the contract nor the model requires that extra hop.

### The original checks missed a backwards arrow

`semantics.mjs` ran after submission, outside the frozen comparison. In `results/semantics.json` compare input `lookup` and the `Serving` edge in the returned graph. Quote engine calls Rates API. Rates API therefore serves Quote engine. [The reference](https://github.com/finos/architecture-as-code/blob/47b21ce1b7119a572396269a71bca2251fcd7bf8/calm-hub-extensions/ea-layers/src/lens.ts#L188-L195), E and C reversed the CALM call for the Serving arrow. A and F kept the call direction. The difference persisted when the call was reversed, in both layered and application views. Four observations expose one rule. Removing the call removed the edge everywhere. All replies validated. All four also changed the Client's C4 kind when only its mapping changed.

The packet required the supplied notation but did not spell out this transformation. The CALM transition describes who projects the graph, not the meaning of a Serving arrow. Treat this as a semantic difference from the historical application. Do not rewrite the original scores. The result suggests putting a worked pair of endpoints in the specification and an executable example in acceptance, linked to the provider responsibility in the intent.

Two other supplementary tests passed on the reference and all four builds:

- `selection.mjs` clicked the Orchard node labelled Seventeen pears. Hub selected the underlying Transfer gateway. The provider saw one call before selection and still one afterwards. Both JSON links worked again after disabling the provider. See `selection.json` and `selection-details.json`.
- `linked.mjs` varied access to the parent mapping in a separate namespace. Direct access changed from 403 to 200. Only then did Hub send the parent to the capture service. It sent the same-namespace child once and did not include its grandchild. See `linked.json` and `linked-bodies.json`. This tested Hub's data boundary independently of the provider's interpretation.

### Limits of the comparison

F's two initial provider test commands failed before running tests because the evaluator repeated the package's `--maxWorkers` option. `evidence/provider-scripts.txt` records the unmodified npm scripts on all four clean installs. Both providers passed on each, including 19 C4 and 3 Layers tests on F. B and D did not contain the workspaces. Java filters are common but do not select every new test class. Separate agent reports flag fixed-port Java failures, UI type errors and incomplete lint or build coverage. C and F report seeing guidance from outside their isolated source. These are not six release evaluations.

The CALM package did not separate outcomes on these matched checks. The two Sol runs made the same projection mistake, but one run per cell and different inherited code cannot establish a model effect. No cost, reviewer time, accepted PR count or performance over five waves can be inferred. JSON files account for 3,930 to 4,631 added lines in the four changes, including supplied contracts. File and line counts describe patches, not equivalent human effort.

## Reconstruct a handover

1. Open `wave-one-comparison.zip` for the first brief, baseline and six initial implementations. See `plan.md` and `protocol.md` here for the progression rule, prompts and treatment. `repair/<letter>/review.md` contains the feedback. `spec/` and `calm/` hold the second packets. `covers` is the only difference within each pair of specifications. Only the CALM arm also got the models, timeline, intent, guide and context command. Unlike wave one, wave two has no fixed file map because each baseline has different code.
2. In a disposable local Git repository, start at the pre-extensions tree described in the nested archive. Apply its first `scores/<letter>/evidence/candidate.patch`, then `scores/repair<letter>/evidence/candidate.patch`, `second/<letter>/prerequisite.patch` and `scores/second<letter>/evidence/candidate.patch` in that order. Use `git apply --index`. The prerequisite patch is separate and excludes the solution. It supplies C4 projection from the second reference and convention storage from [b45be1ed0](https://github.com/finos/architecture-as-code/commit/b45be1ed07c0d04469409952e042fa275a1e60db), adapted to the older platform. A synthetic hierarchy replaces one model test that reads the withheld architecture. The common check ran 90 Java tests. Each prepared tree passed all 279 model tests and JVM packaging.
3. `python3 verify.py` checks archive hashes, matched inputs, tree continuity, reference observations and summary counts offline. To replay patches too, pass a disposable Git repository with baseline tree `9e888ba696e8be3eb45a4c10f6d078f3835b9847` available. This writes objects but uses an isolated index and does not update the checkout. It does not rerun the applications.

## Read a result

Start at `summary.json`. Each phase counts file changes against its own input, including docs and tests. Lists name raw differences, null means no completed probe, and empty lists mean no observed differences. Command codes describe the harness: code 0 does not imply that every assertion passed. A missing feature can cause many dependent differences. Never sum the lists as a quality score.

- `scores/<phase><letter>/evidence/` has the actual patch and agent's account. `run.json` records build and evaluation commands, not coding time. `extracts/` has selected log lines. The test suite is each candidate's own, not a fixed denominator.
- `results/probe.json`, `boundaries.json`, `startup-probes.json`, `packaged.json`, `trace.json`, `stores.json` and `durability.json` cover the first assignment. D's additional boundary probe stopped on the missing catalogue entry after repair and the missing provider call in wave two. It did not exercise the remaining cases. Legacy data and deletion races were not fully verified by the independent suite.
- `reference/results/lenses.json` is the calibration. `lenses.json` covers configured providers, refusal, real JVM data delivery, projection, signing, Chrome and startup. `lens-details.json` includes actual graph labels, grouping, observed requests and browser text. A request observed with a correct body does not establish that the provider used it. A graph that validates can still show the wrong level. Graph checks sample particular labels and groups. Check alternative representations before drawing conclusions.
- `evaluation/` contains the common wave-one fixture variants. The nested archive includes their original dependencies. Scripts are the study source, not a turnkey CI job. Re-execution needs the matching directory layout and source exports, Node 26, JDK 21, MongoDB 8, Chromium, Monaco and package downloads. No credentials, installed dependencies, databases or live service are supplied.
