# IDENTITY-01: Account for ambiguous matches

Diff reporter (shared/src/commands/diff/diff-core.ts): Uses the comparison result to report changes or invalid input.

Models comparison (calm-models/src/diff/diff.ts): Owns matching and classifying architecture elements.

Diff reporter → Models comparison: The reporter relies on Models to account for all elements before it reports a clean comparison.

An identifier must distinguish one element within its collection in a document. For flow comparisons, report missing IDs and every occurrence of any ID repeated on either side through invalidItems.flows. Exclude that ID on both sides from normal classifications. Keep comparing unrelated flows. Input order must not select a winner.

Reference: docs/docs/core-concepts/flows.md

Check: flow-accounting
