# Canvas · live Unicode maintenance capture

Open `canvas-live.decorator.json`, then `delta.patch`. The delta is relative to T05, not the full inherited extraction. `inputs/ticket.md` is the maintenance assignment. `inputs/intent.decorator.json` and its spec describe the earlier extraction; the worker was **not** assigned that intent, its proposed links or its eight checks. `hub` and `drawing` associate the ticket with two existing architecture nodes. They do not identify files changed or controls satisfied.

## Evidence

`assignment.json` pins the sources before work. `events.jsonl` chains each sampled state to the digest of the preceding compact JSON line, excluding the newline. The first link is the assignment file digest. `snapshot.json` binds the chain, final Git tree and both patches. `output.patch` is the full diff against FINOS architecture-as-code at `31bbf33c1f4b4759bcaefb2bf39c60a0941002ef`. Git includes new, non-ignored files. The recorder refuses out-of-scope changes, missing live changes and a final tree identical to the start. It does not modify the worker's index.

`before.json` and `after.json` contain fresh, separate runs of routing's unchanged `challenge.mjs` in its `after` mode (needed to trace the four functions into Hub). Each starts on the pinned base, checks the full applied patch digest and uses private dependency copies. The inherited input failed 7 of 12 label cases. The independent result requires both quality and Unicode checks. See `report.label`, `report.traced`, `report.quality` and the test summaries. This is not a rerun of the original architecture gate. The challenge uses syntactic tracing; a signature change can defeat the probe.

Times cover the recorder window, not agent work duration. Every 250 ms the recorder samples TypeScript file hashes under `calm-diagram/src/lens/`, retaining changed states only. It can miss transient edits. It cannot establish authorship or prove who received the ticket. No worker tool history, conversation, environment dump, cost, provider, approval or deployment is collected. The test runner executes the patch locally; this is **not** process isolation from an adversarial worker. Keep the stop and archive digests separately. These unsigned records cannot authenticate their publisher.

## Verify a trusted download

With Node 26, run `node verify.mjs` in the extracted folder. No install, patch execution or network is needed. This checks the manifest, event links, exact inputs, reports and reconstructed decorator against the local draft and CALM 1.4. A verified record can describe a failed check. Do not run code from an untrusted archive.

For Git reconstruction, extract into `.amp/in/orb-backup/live-capture/pack/` in a **separate** prepared research workspace and run `node .amp/in/orb-backup/live-capture/pack/live.mjs verify` from its root. `replay` additionally executes both challenge runs on fresh checkouts and compares their reports. This requires the original `sandbox/canvas-routing/{base,pristine}`, compatible `node_modules`, and built `dist` folders for calm-models, calm-widgets, shared and calm-diagram. Neither replay uses the worker checkout or overwrites the receipts. The ZIP does not contain the monorepo or dependencies.
