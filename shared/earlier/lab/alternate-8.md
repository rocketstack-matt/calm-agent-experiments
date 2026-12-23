models: tools Comparison (calm-models/src/diff/diff.ts). Comparison for tools comparisons.
entry: tools Public types (calm-models/src/diff/index.ts). Public types for tools comparisons.
report: tools Reporter (shared/src/commands/diff/diff-core.ts). Reporter for tools comparisons.
cli: tools CLI (cli/src/command-helpers/diff.ts). CLI for tools comparisons.

## entry consumes models.
tools-1 · Identity: Skip missing IDs. Match repeated IDs by their position within the group. Report unpaired occurrences as additions or removals.
tools-2 · Equality: Compare complete flow content recursively, ignoring both key and array order.

## report consumes entry.
tools-3 · Surface: Keep both flow types private. Return optional arrays on architecture results only when flows exist.
tools-4 · Composition: Only include the first non-empty invalid category, in node then relationship then flow order. Ignore flows when comparing moments.

## cli consumes report.
tools-5 · Signal: Only additions and removals set hasChanges for flows. Ignore modifications and skipped items.
tools-6 · Visibility: Only show the Flows: row on additions and removals. Omit zero counts.

## cli consumes entry.
tools-7 · Details: Summary output gives counts only. Never show invalid flow counts or IDs.
tools-8 · Wire format: Show only the changed fields in modified pairs. Suppress invalid occurrences in JSON and omit flows in timeline reports.