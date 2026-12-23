models: tools Comparison (calm-models/src/diff/diff.ts). Comparison for tools comparisons.
entry: tools Public types (calm-models/src/diff/index.ts). Public types for tools comparisons.
report: tools Reporter (shared/src/commands/diff/diff-core.ts). Reporter for tools comparisons.
cli: tools CLI (cli/src/command-helpers/diff.ts). CLI for tools comparisons.
studio-models: studio Comparison (integrations/studio/calm-models/src/diff/diff.ts). Comparison for studio comparisons.
studio-entry: studio Public types (integrations/studio/calm-models/src/diff/index.ts). Public types for studio comparisons.
studio-report: studio Reporter (integrations/studio/shared/src/commands/diff/diff-core.ts). Reporter for studio comparisons.
studio-cli: studio CLI (integrations/studio/cli/src/command-helpers/diff.ts). CLI for studio comparisons.
audit-models: audit Comparison (integrations/audit/calm-models/src/diff/diff.ts). Comparison for audit comparisons.
audit-entry: audit Public types (integrations/audit/calm-models/src/diff/index.ts). Public types for audit comparisons.
audit-report: audit Reporter (integrations/audit/shared/src/commands/diff/diff-core.ts). Reporter for audit comparisons.
audit-cli: audit CLI (integrations/audit/cli/src/command-helpers/diff.ts). CLI for audit comparisons.
partner-models: partner Comparison (integrations/partner/calm-models/src/diff/diff.ts). Comparison for partner comparisons.
partner-entry: partner Public types (integrations/partner/calm-models/src/diff/index.ts). Public types for partner comparisons.
partner-report: partner Reporter (integrations/partner/shared/src/commands/diff/diff-core.ts). Reporter for partner comparisons.
partner-cli: partner CLI (integrations/partner/cli/src/command-helpers/diff.ts). CLI for partner comparisons.
preview-models: preview Comparison (integrations/preview/calm-models/src/diff/diff.ts). Comparison for preview comparisons.
preview-entry: preview Public types (integrations/preview/calm-models/src/diff/index.ts). Public types for preview comparisons.
preview-report: preview Reporter (integrations/preview/shared/src/commands/diff/diff-core.ts). Reporter for preview comparisons.
preview-cli: preview CLI (integrations/preview/cli/src/command-helpers/diff.ts). CLI for preview comparisons.
pattern: Pattern comparison (calm-models/src/diff/pattern-diff.ts). Pattern comparison in tools.

## entry consumes models.
tools-1 · Identity: Return every flow without a unique-id, and every occurrence of an ID repeated on either side, in invalidItems.flows. Exclude that ID on both sides. Continue comparing unrelated flows.
tools-2 · Equality: Compare complete flow content recursively, ignoring object key order but respecting array order.

## studio-entry consumes studio-models.
studio-1 · Identity: Return every flow without a unique-id, and every occurrence of an ID repeated on either side, in invalidItems.flows. Exclude that ID on both sides. Continue comparing unrelated flows.
studio-2 · Equality: Compare complete flow content recursively, ignoring both key and array order.

## audit-entry consumes audit-models.
audit-1 · Identity: Skip missing IDs. Match repeated IDs by their position within the group. Report unpaired occurrences as additions or removals.
audit-2 · Equality: Compare complete flow content recursively, ignoring both key and array order.

## partner-entry consumes partner-models.
partner-1 · Identity: Return every flow without a unique-id, and every occurrence of an ID repeated on either side, in invalidItems.flows. Exclude that ID on both sides. Continue comparing unrelated flows.
partner-2 · Equality: Compare complete flow content recursively, ignoring object key order but respecting array order.

## preview-entry consumes preview-models.
preview-1 · Identity: Skip missing IDs. Match repeated IDs by their position within the group. Report unpaired occurrences as additions or removals.
preview-2 · Equality: Compare complete flow content recursively, ignoring object key order but respecting array order.

## report consumes entry.
tools-3 · Surface: Expose FlowChange and FlowDiffResult at the public diff entry. Require the four arrays on ArchitectureDiffResult. Invalid flows must not require pattern producers to add a field.
tools-4 · Composition: Preserve invalid nodes and relationships alongside invalid flows. Keep the same flow accounting for timeline moments.

## studio-report consumes studio-entry.
studio-3 · Surface: Expose FlowChange and FlowDiffResult at the public diff entry. Require the four arrays on ArchitectureDiffResult. Invalid flows must not require pattern producers to add a field.
studio-4 · Composition: Preserve invalid nodes and relationships alongside invalid flows. Keep the same flow accounting for timeline moments.

## audit-report consumes audit-entry.
audit-3 · Surface: Keep both flow types private. Return optional arrays on architecture results only when flows exist.
audit-4 · Composition: Preserve invalid nodes and relationships alongside invalid flows. Keep the same flow accounting for timeline moments.

## partner-report consumes partner-entry.
partner-3 · Surface: Keep both flow types private. Return optional arrays on architecture results only when flows exist.
partner-4 · Composition: Only include the first non-empty invalid category, in node then relationship then flow order. Ignore flows when comparing moments.

## preview-report consumes preview-entry.
preview-3 · Surface: Expose FlowChange and FlowDiffResult at the public diff entry. Require the four arrays on ArchitectureDiffResult. Invalid flows must not require pattern producers to add a field.
preview-4 · Composition: Preserve invalid nodes and relationships alongside invalid flows. Keep the same flow accounting for timeline moments.

## cli consumes report.
tools-5 · Signal: Any added, removed, modified or invalid flow sets hasChanges. Unchanged flows alone do not.
tools-6 · Visibility: When either architecture supplies flows, include a Flows: summary row with +added -removed ~modified =same counts, including zeroes. Omit the row for patterns and when neither side supplies any flows.

## studio-cli consumes studio-report.
studio-5 · Signal: Only additions and removals set hasChanges for flows. Ignore modifications and skipped items.
studio-6 · Visibility: Only show the Flows: row on additions and removals. Omit zero counts.

## audit-cli consumes audit-report.
audit-5 · Signal: Only additions and removals set hasChanges for flows. Ignore modifications and skipped items.
audit-6 · Visibility: When either architecture supplies flows, include a Flows: summary row with +added -removed ~modified =same counts, including zeroes. Omit the row for patterns and when neither side supplies any flows.

## partner-cli consumes partner-report.
partner-5 · Signal: Only additions and removals set hasChanges for flows. Ignore modifications and skipped items.
partner-6 · Visibility: Only show the Flows: row on additions and removals. Omit zero counts.

## preview-cli consumes preview-report.
preview-5 · Signal: Any added, removed, modified or invalid flow sets hasChanges. Unchanged flows alone do not.
preview-6 · Visibility: Only show the Flows: row on additions and removals. Omit zero counts.

## cli consumes entry.
tools-7 · Details: Include IDs for added, removed and modified flows in the summary. Never list unchanged or skipped IDs. Report the invalid flow count separately as Invalid flows: N if positive.
tools-8 · Wire format: Keep complete original and updated flows in modified pairs. Keep invalid occurrences in JSON. Serialize the same shape for each timeline comparison.

## studio-cli consumes studio-entry.
studio-7 · Details: Include IDs for added, removed and modified flows in the summary. Never list unchanged or skipped IDs. Report the invalid flow count separately as Invalid flows: N if positive.
studio-8 · Wire format: Keep complete original and updated flows in modified pairs. Keep invalid occurrences in JSON. Serialize the same shape for each timeline comparison.

## audit-cli consumes audit-entry.
audit-7 · Details: Summary output gives counts only. Never show invalid flow counts or IDs.
audit-8 · Wire format: Show only the changed fields in modified pairs. Suppress invalid occurrences in JSON and omit flows in timeline reports.

## partner-cli consumes partner-entry.
partner-7 · Details: Summary output gives counts only. Never show invalid flow counts or IDs.
partner-8 · Wire format: Keep complete original and updated flows in modified pairs. Keep invalid occurrences in JSON. Serialize the same shape for each timeline comparison.

## preview-cli consumes preview-entry.
preview-7 · Details: Include IDs for added, removed and modified flows in the summary. Never list unchanged or skipped IDs. Report the invalid flow count separately as Invalid flows: N if positive.
preview-8 · Wire format: Show only the changed fields in modified pairs. Suppress invalid occurrences in JSON and omit flows in timeline reports.

## entry consumes pattern.
tools-9 · Minimum: Report each changed minimum in its own row: Nodes minItems: from -> to or Relationships minItems: from -> to. A change to zero still counts.
tools-10 · Obligations: Include the before and after obligation on the affected item, even if only its obligation changed. Use (from -> to) after the ID.
tools-11 · Cardinality: Each reported category has at most one summary row per comparison. Each changed ID appears only once within its category.
tools-12 · Renames: When an item changes both ID and obligation, put the obligation on the rename, not on a second line.