# Test 29: can a design survive five large handovers?

**In short:** Two histories reached all five handovers, with repairs by the agents and decisions from me along the way. Both protected another person's edit during Undo. Both missed a closely related problem when someone published a release.

## What we did

We started again at [Hub before extensions](https://github.com/finos/architecture-as-code/tree/f5898a249c8a0b056a25ba511c8974a4a65684da). Each new agent inherited the previous implementation in its own history. It got the specification, the current and next architectures, the change intent and a guide to finding the relevant code. A separate runner built the result and tested it. We kept earlier checks unless the new requirement changed the answer.

| Step | What we learnt at handover |
| --- | --- |
| 1. Extension framework | Sonnet and Sol both needed a storage repair. Both then passed 123/123 observations after we corrected the verifier. Haiku's repair and an Opus follow-up still had gaps. |
| 2. Diagram lenses | Sol matched 59/59. Sonnet went from 57 to 58 after a repair. We accepted different wording on the last result. |
| 3. Workspace | Both repairs passed 42/42 public and 167/168 withheld checks. I accepted the warning at dispatch and kept the original limits on concurrent calls. |
| 4. Guided review | Keeping the assessment wasn't enough. I required users to be able to open it from the badge. Both passed 12/12 interactions after we made that explicit. |
| 5. Snapshot saves | Both overwrote text in a document with fields from the catalogue. We gave new agents the three public storage failures and 20 minutes each. |

## What happened

| History | Distinct paths in five changes | Paths changed again | Snapshot matches | After repair |
| --- | ---: | ---: | ---: | ---: |
| Sonnet 5.6 | 289 | 90 | 404/445 | 444/445 |
| GPT-6.1 Sol | 215 | 68 | 405/445 | 431/445 |

Forty mismatches on each first attempt came from the same two fields. Sonnet logged a denied creation as an update. Sol's browser run stopped before Undo: two observations failed and 12 weren't reached. The same browser suite then passed 115/115 twice on each unchanged repair. We've kept the interrupted result. Sol also carried forward a pattern ID type difference and two incorrect reports of changed destinations.

### What happens between checking and writing?

The [Undo brief](hub-assurance-through-snapshots/snapshots/agents/cedar5/calm-undo-context.log) says the conversation must still own an unchanged snapshot. The flow checks ownership at step four and writes at step six. What if someone else saves in between?

1. One user applied a change and started Undo. I paused Undo just before Hub wrote the document.
2. Another user saved an edit to the same snapshot. A separate read confirmed the edit was there.
3. I resumed Undo, restarted Hub and checked whether the second user's edit had survived.

Both agent implementations refused Undo with 409 and preserved the edit. [Historical Hub](https://github.com/finos/architecture-as-code/tree/13dbf62107b3e85d201e493af7ba9a507c27a928) and [the upstream revision I tested](https://github.com/finos/architecture-as-code/commit/568ac9c844321945e378a15f0c1592e75aa3ad51) returned 200 and lost it ([#4231](https://github.com/finos/architecture-as-code/issues/4231)). When the requests ran one at a time, every build preserved the edit in either order.

I then paused one user's Apply request after Hub chose `1.1.0-SNAPSHOT`. Another user published `1.1.0` before I resumed Apply. Every build kept both versions after restart ([#4230](https://github.com/finos/architecture-as-code/issues/4230)). Neither timing test is in the 445. Copying the historical result would have given me the wrong answer for Undo.

## What it doesn't show

There was no comparison group in this replay. I can't say CALM caused either result, reduced the number of pull requests or made one model more reliable. We used a debugger to control timing on standalone Nitrite. We didn't test those races on MongoDB or estimate their frequency. The path counts include tests and documentation. Neither submission was ready to ship.

## Where to look

| File | What it is |
| --- | --- |
| [Assignment](hub-assurance-through-snapshots/snapshots/agents/cedar5/assignment.md) and [packet](hub-assurance-through-snapshots/snapshots/agents/cedar5/packet) | The final Sol assignment, including all six architecture snapshots and the context prototype |
| [Intent](hub-assurance-through-snapshots/snapshots/agents/cedar5/packet/intent.json) | Which elements to add, modify and preserve |
| [Scores](hub-assurance-through-snapshots/snapshots/summary.json) | `birch5` is Sonnet, `cedar5` is Sol. Repeats stay separate. |
| [Undo](hub-assurance-through-snapshots/snapshots/upstream/undo-order.json) and [publication](hub-assurance-through-snapshots/snapshots/upstream/publication.json) | The upstream events in order, including both serial controls |
| [Original notes](hub-assurance-through-snapshots/READ-SNAPSHOTS-FIRST.md) | How to follow a result through the full archive |

`./verify.sh` at the repository root recreates the focused brief, checks the two timings, rescores the snapshot observations and counts the paths. To follow the whole handover, download the [five-wave archive](https://github.com/rocketstack-matt/calm-agent-experiments/releases/download/hub-extensions-1/hub-assurance-through-snapshots.zip). Its SHA-256 is `86fef835b2fb0348dc2b68fc11e4aed42e0e8966dd7039bed0434a9f49a6298d`.

From the extracted root, run `python3 -B snapshots/archive.py verify` with Python 3.13, GNU sha256sum and Node 26. This checks the archive, replays the badge handover and recalculates the final results. It doesn't run the agents or their patches. A successful replay means the records agree, including the recorded failures.

## What I've left out

The Git folder holds a selection. The release includes the patches, earlier packets, browser evidence, test instruments and reports. It excludes installed dependencies, databases and running services. We removed a private thread reference and paraphrased three decisions, including the workspace handover in the agent packets. The [checksum comparison](public-changes.tsv) lists each affected file, including files in the nested archive.

We kept the original inputs and verifier privately. The public replay checks the workspace paraphrase and the recorded digest of the original separately. It can't prove the wording is equivalent. The build receipts, observations and scores are unchanged.

---

[← Test 28](../28-verification-profiles/README.md) · [All experiments](../../README.md)
