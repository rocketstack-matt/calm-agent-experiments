models: tools Comparison (calm-models/src/diff/diff.ts). Comparison for tools comparisons.
entry: tools Public types (calm-models/src/diff/index.ts). Public types for tools comparisons.
report: tools Reporter (shared/src/commands/diff/diff-core.ts). Reporter for tools comparisons.
cli: tools CLI (cli/src/command-helpers/diff.ts). CLI for tools comparisons.

## entry consumes models.
tools-1 · Identity: Return every flow without a unique-id, and every occurrence of an ID repeated on either side, in invalidItems.flows. Exclude that ID on both sides. Continue comparing unrelated flows.
tools-2 · Equality: Compare complete flow content recursively, ignoring object key order but respecting array order.

## report consumes entry.
tools-3 · Surface: Expose FlowChange and FlowDiffResult at the public diff entry. Require the four arrays on ArchitectureDiffResult. Invalid flows must not require pattern producers to add a field.
tools-4 · Composition: Preserve invalid nodes and relationships alongside invalid flows. Keep the same flow accounting for timeline moments.

## cli consumes report.
tools-5 · Signal: Any added, removed, modified or invalid flow sets hasChanges. Unchanged flows alone do not.
tools-6 · Visibility: When either architecture supplies flows, include a Flows: summary row with +added -removed ~modified =same counts, including zeroes. Omit the row for patterns and when neither side supplies any flows.

## cli consumes entry.
tools-7 · Details: Include IDs for added, removed and modified flows in the summary. Never list unchanged or skipped IDs. Report the invalid flow count separately as Invalid flows: N if positive.
tools-8 · Wire format: Keep complete original and updated flows in modified pairs. Keep invalid occurrences in JSON. Serialize the same shape for each timeline comparison.