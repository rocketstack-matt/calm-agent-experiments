# The two guides tied on repairs and handoffs

When the examples and tests were identical, both indexed Markdown and CALM supported four successful repairs and four successful follow-ups. This was a small, guided provider exercise. It did not test an automated CALM tool that discovers checks across a repository.

Run `python3 verify.py` from the extracted folder. It needs no packages, network or Hub. It checks the manifests, paired inputs and build digests in the logs, then independently scores the captured HTTP replies using their recorded schema verdicts. It does not run agent code. The Node scripts are the original lab instruments, not prerequisites for the Python replay. The lab used Node 26.15.1, Ajv 8, and the original workspaces’ installed dependencies. The archive excludes dependency trees and builds. Hashes check internal consistency, not authorship.

## Compare the same code twice

Each row starts with a different implementation from the [Hub extensions study](../../25-repair-and-handover/README.md). A and E previously had the spec alone. F and C had the spec plus CALM. Each now received both treatments in fresh assignments. Haiku had no provider to repair. The historical implementation at [47b21ce1b](https://github.com/finos/architecture-as-code/blob/47b21ce1b7119a572396269a71bca2251fcd7bf8/calm-hub-extensions/ea-layers/src/lens.ts#L182-L205) calibrated the first 28 cases. The later feature was new, so the reference rightly failed its 11 cases.

| Starter | Model | Initial public + unseen | Index / CALM repairs | Shared handoff source | Index / CALM successors |
| --- | --- | --- | --- | --- | --- |
| A | GPT-6.1 Sol | 2/16 + 0/12 | R1 / R2 | R1 | S2 / S1 |
| C | Sonnet 5.6 | 13/16 + 6/12 | R4 / R3 | R4 | S3 / S4 |
| E | Sonnet 5.6 | 13/16 + 6/12 | R5 / R6 | R6 | S6 / S5 |
| F | GPT-6.1 Sol | 2/16 + 0/12 | R8 / R7 | R7 | S7 / S8 |

Read `protocol.md` for the assignment and selection rule. Compare `jobs/R1` and `jobs/R2` for the briefs, design and identical tests. The index came from the same model, with matching IDs, a worked example and the same control and command. The difference is how agents find and interpret those facts. This is a stronger baseline than unstructured notes. Both arms had one registered profile in a compact checkout, a guide pointing to it and an obvious `layers.spec.json`. The repair task explicitly asked for before and after checks. We did not hide that an executable contract existed.

`initial/` holds the starting source. In `graded/<run>/`, `source.diff` contains only the agent’s source and test edits, `source/` is the clean rebuild input, and `answers.json` contains the HTTP evidence. The four initial unit suites each passed three tests despite their mistakes. All eight repairs changed obsolete expectations, passed their unit suites and scored 16/16 public plus 12/12 unseen. Each unseen case combines rules such as a shared display name, opposite calls, fan-out, composition and group endpoints. No other modules changed.

## The next agent had no repair brief

The handoff source was fixed by the protocol, not chosen on style. Both successors in a pair inherited exactly that source and its unit tests, including direct use of the public examples in the F tests. No repair intent, report, result log or named check carried over. The new task mentioned the navigation guide and requested regression tests. It asked agents to combine parallel edges without losing identities, mixing directions or kinds, or exceeding 32 IDs per arrow. All eight passed the 11 unseen cases, including 32, 33 and 65 relationships. The 28 earlier graph objects remained identical to each starter’s repaired output. `next` in the R results is a negative control, not part of the repair grade.

Every successor identified the control in its report. Four CALM and three index successors left a passing verifier log matching the independently rebuilt service. S2 reported using the same HTTP transport, judge and examples inline, deliberately avoiding the log. This is a gap in evidence, not a demonstrated missed check. The independent replay passed. One agent (S3) reported a temporary backup outside its directory and removed it. No other assignment was reported read. Isolation relied on instructions. The first clean evaluation omitted the common spec file used by two new unit suites; the evaluator restored that same input for all eight unchanged repairs. Their recorded service replies were identical across both evaluations.

## What the score misses

These observations are exploratory. They did not change the comparison. Inspect `diagnostics.json`, `observations.json` and `probe.mjs`.

- The rule said **service** and data asset. When only the service type changed to **system**, R7 (Sol, CALM) differed from historical Hub in both directions and both views. R8 (same source, indexed) generalised. Both successors to R7 preserved the narrower interpretation. That is one inherited difference, not three independent failures.
- Two Sol repairs, one per arm, chose Technology Service for databases rather than historical System Software. All drew the specified Serving edge. The brief did not prescribe this node tag.
- For 65 IDs, four successors used the first label per batch, two kept the first label across batches and two retained a provider that emits no labels. Each pair agreed. The frozen tests verified identities and grouping, not label selection. The brief did not specify what “first” means after overflow.
- The existing verifier assumes one source relationship per drawn edge. With two parallel calls and one return call, the old comparison accepted all four chosen repairs and rejected all eight correctly combined replies. Expanding the returned ID lists restored the original meaning in all eight. The unchanged 16-case suite stayed green because none of its inputs exercised that change.

Version the mapping rule and verify that the change preserves all represented CALM identities. Check grouping and display choices separately. Record evidence in the runner rather than depending on which command the agent chose. Neither guide established a unique advantage for correctness, context, cost or scale. This test covers the packaged provider directly on loopback, not Hub authorisation, browser selection, human review or PR counts.
