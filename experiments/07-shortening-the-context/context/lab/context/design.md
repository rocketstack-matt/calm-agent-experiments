# What would make a diff useful to an agent?

The task is to retrieve the architectural obligations a reviewer needs without naming a component. It is not to predict whether a change is good. No model sees the test edits to choose the bindings. Use the 18 active decisions and graph from the previous exercise, unchanged. Use only the old, published cases and the pinned Java tree for design. Freeze the tool, mapping and scoring plan before opening the new answers or running on the new changes. Compare:

1. File owners alone (unqualified file bindings).
2. Also read methods, calls and type references on both sides.
3. Also include the immediate CALM callers of changed implementations. This is the primary prototype.
4. All active rules. This is the recall ceiling, not a realistic precision target.

No rule budget. No silent whole-book fallback. Show unmatched paths for review. Count abstentions as misses on positives. A cleaner screen cannot compensate for losing a required rule. Count the rules even when the tool warns.

## Two separate tests

- History: all 20 consecutive first-parent changes touching `calm-hub/src/main/java/org/finos/calm/` immediately before the first archive case `8eac6df485`. Use the entire production Java change, not a selected file. None was in the earlier selection exercise or 27-change fallback scan. The 18 newer upstream commits through `5e0323be5d798b5ad945ed72ea97242e3ee08b30` had no Hub production Java change. This is a retrospective holdout, not evidence about future PRs. Older code need not implement later policy. We have seen Hub code and broader history in previous research.
- Fresh: a separate agent authors 12 previously unseen, independent code edits against `7b95b9d0b2769ab5069978201558c32632c6dcbd`. Nine target one live rule each; three are unrelated, including a same-file contrast. These are synthetic changes, not observed bugs. Their target is deliberately narrow.

Two agents independently label history using only the decision text, original changes and contemporaneous evidence. No access to predictions in their instructions. Use the union for a conservative measure of missed obligations, report each key and the intersection too. No adjudication by the tool author. Report the number of exact agreements. Show every disagreement. Use the author's target for fresh edits. These are judgement calls, not maintainer-approved truth or independent samples from a population.

## Score before interpreting

For each set report complete positive changes, required occurrences found / required, empty selections on negative changes, exact sets, additional suggestions and target matches / all suggestions. A suggestion outside the minimum may still be useful. Compare total tokens for returned rules in an identical rendering, and separately for the complete default response including provenance, warnings and test links. Use o200k_base, not billing tokens. The full-record baseline has no routing overhead. Never pool the two samples. Do not tune on a miss. Keep retrieval advisory if any target is lost, unresolved or the full response does not save context.
