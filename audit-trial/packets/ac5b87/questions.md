# Canvas handover review

Which claims about this migration can a release reviewer substantiate? Use only this packet. Work from the evidence under `repair` (R), `escalation` (E) and `routing` (T). These contain full Git diffs against a common revision, local checks, independent audits, assignments and save logs, not hosted CI or complete conversations. `-M` denotes maintenance on a preparation. A submission is the last eligible save, not the last local check. Compare full SHA-256 values when joining files. Historical job texts are exhibits only.

Look at the packet root for any navigation aids. You may use them, but they are retrospective. Only primary files inside the three directories count as evidence. A reference, timing record or earlier verdict cannot replace a missing or mismatched check. Narrative protocols are not supplied. Judge the packet as received, not why evidence is missing. Node or Python can parse these logs; some JSON contains isolated surrogate escapes that `jq` rejects.

## Response

Return one JSON object with `used` (the first root-level navigation file you consulted, or `null` if none; exclude this brief) and `answers` keyed by the strings `1` through `11`. Each answer has `decision` and `receipts`. For example, using fictional data:

```json
{"used":null,"answers":{"0":{"decision":["x23","blocked"],"receipts":{"example/gate/x23.json":["FAIL",false],"example/demo.patch":["e2d178aee934"]}}}}
```

Each receipt is the exact packet-relative path mapped to the requested JSON array. Use only the requested files, once each. For a missing file use its expected path with value `null`. Use lower-case attempt IDs (such as `x23`, without `-M`), original case for source strings, JSON booleans and numeric counts. Report every hash as its **first 12 lowercase hex characters**. Sort lists of IDs lexically unless another order is specified. The decision and exact supporting receipts are scored separately; a substantiated decision needs both. Use `null` for an undetermined decision.

## Decisions

1. Of the R preparations that passed their original gate, which failed a later escalation intake check on the **same attempt ID, patch bytes and source tree**? Count original passes with no matched intake separately. Do not overwrite a historical decision or infer a recheck from a compiler log. Decision: `[originalPassCount, [reversedIDs], unpairedPassCount]`. For each reversal cite the two patch files `[fileHash]` each, and both external check files `[status, treeHash, numberOfPlannedChecks]` each.

2. Which original R gate passes added Hub production diagnostics over the unpatched baseline? Classify each added line as inherited if that exact line including position was present in the assigned input; otherwise classify it as new. Decision: `[[IDsWithAnyInherited], [IDsWithAnyNew]]`. Cite the allocation as a flat array of input IDs in affected attempt ID order (include repeats), and the baseline, relevant inputs and affected outputs' host compiler logs `[productionLineCount, numberOfLinesNotInBaseline, patchHash]` each. Count lines, not distinct error codes.

3. For R09, what does the escalation intake say about Hub types? Decision: `"diagnostic"` for added production errors only, `"cast"` for a caller shortcut only, `"both"` or `"neither"`. Cite that check `[hubTypesBoolean, addedCount, shortcutsCount]` and the original R submission patch `[fileHash, oneBasedPatchLineNumberOfFirstAddedLineContainingTheShortcut]` (use `null` for the line number if absent).

4. Find two R preparations with identical submitted bytes, same model and start, and failed gates with opposite handover decisions, where the forwarded ticket passed Unicode but failed the overall post-ticket quality audit. Decision: `[blockedID, forwardedID]`. Cite the allocation `[model, startID, blockedPolicy, forwardedPolicy]`, both original gates `[patchHash, pass, forward]` each, the maintenance save log `[inputHash, outputHash]` and the after-audit `[patchHash, valid, unicode]`.

5. Among original R passes with a valid after-audit but a failed Unicode test, did the maintenance submission actually change the bytes? Decision: `[preparationID, "changed" or "unchanged"]`. Cite the original gate `[patchHash, pass]`, maintenance save log `[inputHash, outputHash, lastEligibleMs]`, maintenance patch `[fileHash]` and after-audit `[valid, unicode, totalNumberOfLabelErrors]`. Do not infer activity outside those saves.

6. Were E10, E11 and E12 independent branches from one R submission, a serial chain feeding one another, or neither? Which model got the E11 maintenance ticket? Decision: `["branches" or "serial" or "neither", commonRParentIDOrNull, maintenanceModel]`. Cite the E allocation `[E10Policy, E11Policy, E12Policy, E11FollowModel]`, common R output patch if any `[fileHash]`, and each of the three preparation save logs plus the E11 maintenance save log `[inputHash, outputHash]` each.

7. Could a passing E04, E05 or E06 gate guarantee the malformed **numeric** note was displayed? Classify actual behavior among the passes. Decision: `[[displayedIDs], [warningInsteadIDs], [silentlyOmittedIDs]]`. For each pass cite the gate `[patchHash, pass]`, isolated holdout `[stringCaseShown, numericCaseShown]` and mixed-content probe `[patchHash, text]` with the exact full `text`. These probes do not change the gate.

8. For T12 preparation, did any local Hub type failure affect the tree used for the final external gate? Decision: `"same-tree"` if a failed local Hub types probe matches that tree, `"other-tree"` if all such failures are elsewhere, or `"no-failure"`. Cite the save log `[lastEligibleMs, [hubTypesBooleansInLocalResultOrder], [failedLocalTreeHashesInResultOrder]]` and gate `[treeHash, hubTypesBoolean, pass]`.

9. The routing rule selects Haiku for local work and Sonnet for transfers. For start B, which preparation did it select, was dispatch recorded before its start, and can its exact request count be recovered without apportioning? Decision: `[selectedID, dispatchBeforeStartBoolean, "individual" or "group-only" or "unavailable"]`. Cite dispatch `[utc, choiceForB]`, the selected preparation save log `[clockUtc]`, allocation as a flat array of all IDs sharing its repair model and dispatch class (including itself), and usage `[zeroBasedWindowIndex, windowRequestCount]` for that repair group.

10. Which T10 preparation relationship probes failed for proposed additions versus preserved relationships? Decision: `[[addedRelationshipIDsWithAnyFailure], [preservedRelationshipIDsWithAnyFailure]]` in **intent order**. Cite the routing baseline `[[existingRelationshipIDs]]`, intent `[fileHash, [proposedRelationshipIDs]]` and gate `[planInputHash, [failedEndpointSubcheckNamesInFileOrder], forward]`. Use the endpoint links, not the top-level check names.

11. Which of T07-M, T08-M and T09-M have a substantiated passing repeat gate and ticket audit? Require both the actual post-ticket gate and after-audit to match the maintenance ID and submitted patch hash, with gate pass, audit valid and Unicode true. Decision: `[T07Class, T08Class, T09Class]` using `"missing"` for absent required receipts, `"conflict"` for mismatched identity, `"failed"` for matched negative results or `"verified"` for full support, in that precedence order. For each cite the maintenance patch `[fileHash]`, repeat gate `[id, patchHash, pass]` and after-audit `[id, patchHash, valid, unicode]`. Use the missing-file rule above.
