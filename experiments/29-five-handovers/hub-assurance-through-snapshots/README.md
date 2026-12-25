# Hub extensions assurance replay · first transition

Start with `summary.json`. Each row is one whole candidate. Read its `scores/<name>/audit.json` before interpreting a failed check. A blocked build can have an implementation defect, missing evidence, a measurement problem, or all three. A missing reading is not an additional proven defect. The 123 observations overlap and do not measure percentage completion.

The histories are `alder` (Haiku 5.5, then Opus 5.5 on escalation), `birch` (Sonnet 5.6) and `cedar` (GPT-6.1 Sol). Append `-repair` or `-escalation` to find a later handover. The historical build is `reference`. No candidate was accepted automatically. Start with `birch` and `birch-repair`: compare the MongoDB values in `results/stores.json`, then follow `execution.json` to its parent and the control evaluations.

## What changed

The agent got `assignment.md` and `packet/`. `brief.md` is the output of `./calm context --intent intent.json` in that folder. `protocol.md` is the evaluator's contract. The agent did not get the evaluator, earlier attempts, future moments or historical answer. The workspaces shared an orb by convention. Each repair continued the same agent. Each escalation used a fresh agent. Read `findings.md` in the later submission to see what went back. Reports describe the agents' own checks, not the independent verdict.

Export finos/architecture-as-code at f5898a249c8a0b056a25ba511c8974a4a65684da without `calm-hub/decisions` and `calm/architecture`. The resulting Git tree is `9e888ba696e8be3eb45a4c10f6d078f3835b9847`. Each `candidate.patch` is cumulative against that same tree. Apply just one patch. The packager checked that each patch reproduces its recorded Git tree. The historical calibration used 96fe3674a2b122243a0d619ea0ff77b109e3197d. Its earlier specification digest is different because it used the labelled cases, not the redacted agent packet.

## What to check

Run `python3 -B replay.py` after extraction. It verifies file hashes, the pre-dispatch freeze, historical calibration, missing-evidence challenges, wrapper experiments, selected obligations and recorded gate decisions offline. With Node 26, Ajv 8 and ajv-formats 3 available, `node records.cjs --verify` followed by the submission names also checks the decorators and links. These commands read evidence. They do not execute the agents' patches. `run.py` and the harness preserve the original procedures, including local paths to disposable workspaces, Java 21, MongoDB, Chrome and prior fixtures, not a portable build environment.

`selection.json` links paths to elements. The full intent already selects all seven controls and six manually bound obligations without a diff. Source mapping can still flag an unmapped path. `gate.json` records original failures and missing readings. `run.json` has step exit codes and seconds; concurrent steps overlap. The additional provider, boundary and history runs follow the seal. The 70 possible durability rows include a subset used in the gate. Do not add the suites together. `history.json` assumes historical wire and storage shapes; consult the public API probes before treating a mismatch as a defect.

Each `execution.json` ties a study-specific handover record to the transition, build, seven standard control evaluations, raw verdict, independent assessment and prior attempt. The control evaluations describe selected checks, not every sentence of the specification. The hashes protect against accidental mixing of evidence, not deliberate rewriting. Storage probes rely on isolation of the build directory rather than recording their own JAR hashes. The compiled ownership observer follows selected Java calls and class name patterns. It cannot prove every runtime path or recognise every valid design. The two wrapped examples isolate a separate writer from a shared writer. Both passed 114 history checks.

## Why two builds still need review

The frozen observer expects a URL rewrite and recognises only some Java dispatch patterns. The two repaired implementations retain the old URL and still filter correctly. `diagnose.py` adds a second record, checks that it is hidden on the old link and visible on the unfiltered tab, and supplies a schema to isolate presentation from creation. `dispatch.py` records compiled method edges for manual inspection. Check `results/alias.json` and `results/dispatch.json` alongside the original reports. No adaptation changes a gate score.

`conflict.py` isolates the concurrent delete from assumptions about history format. `roundtrip.py` writes three different large integers and nested objects through REST and MCP, restarts Hub, and compares canonical data hashes on both stores. The historical MCP text reports IDs instead of JSON, so only IDs are compared there. `changed_tests.py` adds Java classes missed by the historical name filter. One Sol rollback fixture seeds Nitrite while the optional Mongo override points the app elsewhere. `standalone-java.json` shows its rerun on Nitrite. These diagnostics were added after dispatch. They are not extra scored cases or evidence that every historical assertion passed.

`replay.py` also substitutes the historical storage report in memory before sealing. That hides the original Mongo failures on both full implementations. It does not change the files or cause an overall pass. A post-seal edit fails the digest check. The distinction matters: hashing an old result cannot make it current.

The model usage totals include cached reads. Amp credits do not price linked subscriptions or the orb. Times reported by agents are approximate. No provider dollar cost is inferred. This is an experiment, not a release or a claim of security certification.
