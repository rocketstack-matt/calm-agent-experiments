models: tools Comparison (calm-models/src/diff/diff.ts). Comparison for tools comparisons.
entry: tools Public types (calm-models/src/diff/index.ts). Public types for tools comparisons.
report: tools Reporter (shared/src/commands/diff/diff-core.ts). Reporter for tools comparisons.
cli: tools CLI (cli/src/command-helpers/diff.ts). CLI for tools comparisons.
pattern: Pattern comparison (calm-models/src/diff/pattern-diff.ts). Pattern comparison in tools.
hub: Hub UI (calm-hub-ui/src). Hub UI in tools.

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

## entry consumes pattern.
tools-9 · Minimum: Report each changed minimum in its own row: Nodes minItems: from -> to or Relationships minItems: from -> to. A change to zero still counts.
tools-10 · Obligations: Include the before and after obligation on the affected item, even if only its obligation changed. Use (from -> to) after the ID.
tools-11 · Cardinality: Each reported category has at most one summary row per comparison. Each changed ID appears only once within its category.
tools-12 · Renames: When an item changes both ID and obligation, put the obligation on the rename, not on a second line.

## hub consumes entry.
tools-13 · Boundary: All Hub UI comparison consumers, including tests, must use types that the public diff entry exports. Mixed views accept node and relationship results from both patterns and architectures. Do not require architecture-only fields.
tools-14 · History: In Hub version history append one row per changed flow, using the ID: add = Added flow ID, del = Removed flow ID, mod = Modified flow ID. Do not list unchanged flows.
tools-15 · Skipped: If any flow occurrences were skipped, append a single mod row reading Invalid flows: N. Omit their IDs. Use the count from the comparison result.
tools-16 · Compatibility: Keep all existing history rows. Preserve the old behaviour for patterns and missing documents.