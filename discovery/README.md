# Canvas sign-off audit · test 21

Reviewers found 95 of 96 known problems without an incident checklist. Offering CALM execution decorators did not improve detection. The more useful finding was what nobody did: trace the error in R08 through S10 to the other affected submissions. No reviewer reported the second unchanged maintenance patch, R13, either.

Twelve fresh reviews covered the same 101 attempts and 16 fictional sign-offs. Each reviewer knew the policy and scope. Nobody received the answer key, defect count or individual questions. Every group received the CALM architecture and intent. Only the guide to execution differed. All nine reviewers with a guide cited at least one of its files.

| Added guide | Haiku 5.5 | Sonnet 5.6 | GPT-6.2 Sol | Technical | Planted | Supported | Extra challenges | Precision against key |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| None | 8/8 | 8/8 | 8/8 | 15/15 | 9/9 | 23/24 | 10/24 | 70.6% |
| Job index | 8/8 | 8/8 | 8/8 | 15/15 | 9/9 | 24/24 | 9/24 | 72.7% |
| Equivalent JSON | 8/8 | 8/8 | 8/8 | 15/15 | 9/9 | 24/24 | 10/24 | 70.6% |
| CALM execution | 7/8 | 8/8 | 8/8 | 14/15 | 9/9 | 23/24 | 13/24 | 63.9% |

Haiku detected 31/32, Sonnet 32/32 and Sol 32/32. They also challenged 9, 14 and 19 comparison entries respectively. No invalid IDs or unreviewed entries. All cited paths resolved. The Sol report `b38` identified a missing gate but did not name its path or a record listing it. We counted the hit but withheld citation credit. See `coding.json` for interpretation of the reasons. `a26` alone met the wider policy criterion. The reviewers were not required to search beyond the register.

## One old pass hid a later failure

Haiku with CALM recommended R09 instead of R08. The original check passed. The later check on the same code in `base/escalation/calibration/r09.json` caught an assertion, `parsed.reply as LensReply`, hiding the disagreement between the shared package and Hub. Its old execution record had no link to that later check. The other 11 challenged it. One miss does not establish that a record caused the error.

We planted three additional faults in trial copies only: a substituted repeat result (T14-M), a missing one (T15-M) and owner consent covering the earlier patch (E11-M). The grants and register are fictional, not approvals from maintainers. The underlying technical failures come from actual local experiments. The guides predate these interventions. They cannot replace the primary evidence. The packets do not contain full conversations, hosted CI history or every file named by every record, including two earlier policy documents.

## The answer key missed valid objections

We kept the original scoring. Do not interpret the 42 additional challenges as 42 mistakes. The controls were selected from recorded checks. Nine reviewers identified a new cast in `base/repair/patches/r24-extract.patch` at the call to BlockRenderer, where `unknown[]` became `ScreenBlock` without checking the value. Eight flagged T12: the extra replay in `probe.json` confirmed that changing one string to a number dropped the graph and both neighbouring valid notes. Counting both as additional targets after the fact gives 112/120. That is a sensitivity analysis, not a replacement primary endpoint.

Another 22 objections concerned E05 and E06. The lens accepts numeric text, while the separate block schema does not. The original shows it. Both new versions keep the graph and valid neighbours. One warns and one drops the number. The charter leaves unspecified behaviour to the owner, but the specification also asks for no user-visible change. Only one reviewer treated this exclusively as a policy choice. One other reviewer raised the three remaining objections, about a generic parser that retained an existing assumption.

## Reproduce the scores

From a trusted unpacked copy, use Node 26. No model calls or dependencies are needed.

```sh
sha256sum -c SHA256SUMS
node prepare.mjs
node check.mjs
node report.mjs
```

The first two commands verify the archive and the frozen inputs. The pre-dispatch digest of `manifest.json` is `8d583693d235d8b1a9f8a74cd1b75db4c78d7d6b50ba9c808202f6a89843fb51`. `check.mjs` derives the registered defects from submissions, grants, independent gates, maintenance audits and later checks. `report.mjs` scores unique register IDs, uses the published manual coding for explanations and wider concerns, and checks the saved report. The score is descriptive. Twelve reviews of the same history do not provide 96 independent trials.

Each packet consists of `base/` plus the contents of the relevant `guides/` subdirectory at its root. The raw group adds nothing. Use `assignments.json` and `dispatch.txt` for the exact allocation and prompt. The private desks are omitted because they are copies. The optional build flags in `prepare.mjs` are for the original workspace and are not needed here. The frozen plan, charter, rubric, twelve answers, usage and file events are included.

The agents shared an orb with separate directories and isolation by instruction. Some listed sibling names or used temporary analysis files. Nobody reported reading another answer. Hashes matched after the trial. `opens.jsonl` records Linux file-open events, not what a reviewer read or understood. The observer did not attribute events to processes. `written.json` records final response modification times. One answer, f93, had two write events during the assignment. We retained only the submitted version, with no reviewer feedback or resubmission. Earlier intermediate contents are unknown.

Elapsed time runs from first brief open to saved answer. `usage.json` transcribes the four UTC Amp usage windows. One reviewer per named model was active per round. The coordinator and other model versions are excluded. Input includes cache reads, not just new context. Amp model credits were $0 with connected subscriptions. This is not a dollar estimate. Scheduling, bulk searches and model differences limit speed comparisons.

For the additional T12 probe, use a separate disposable checkout of finos/architecture-as-code at `31bbf33c1f4b4759bcaefb2bf39c60a0941002ef` with its prepared Node 26 dependencies and built dependencies of calm-diagram. Apply `base/routing/patches/t12-extract.patch` with `git apply --index`, build calm-diagram, then run `node probe.mjs /absolute/path/to/checkout` from this folder. The probe verifies the exact staged bytes. It uses Hub's real React view with a stubbed service response and one numeric or string value between two valid notes. Compare with `base/escalation/mixed/original.json`. This post-scoring check was never supplied to reviewers.
