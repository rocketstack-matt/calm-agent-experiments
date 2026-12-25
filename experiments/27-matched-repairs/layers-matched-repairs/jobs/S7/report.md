# S7 result

- UTC start: 2026-12-24 13:42:53.
- UTC finish: 2026-12-24 13:44:16.
- Changed only the Layers projection and its unit tests, plus this report. Build and supplied checks generated their normal outputs.

## Implementation

Both views combine edges after direction mapping and component substitution. The key is the directed endpoint tuple and projected relationship kind. Each output batch keeps its first edge's ID, label and tags. Distinct source relationship IDs retain first-seen order, with at most 32 per batch. Deduplication spans all batches for the same key. Source documents and non-parallel projections remain unchanged.

## Design references

- `GUIDE.md` and `design/index.md`: `ea-layers`, `proxy-to-ea-layers`, `flow-ea-layers`, and control `LAYERS-01`.
- `registry.json`: the `layers-meaning/v1` verification command.
- `layers.spec.json`: approved Serving, Access, structural and identity mappings.
- `calm-hub/src/main/resources/extensions/lens.schema.json`: selection ID limit and graph contract.
- `TASK.md`: parallel edge batching requirements.

## Checks

- Baseline `npm test -w calm-hub-extensions/ea-layers`: 26 tests passed.
- Regression tests before implementation: 14 failed and 28 passed, confirming missing coalescing and batching.
- `npm run build -w calm-hub-extensions/ea-layers`: passed.
- Final `npm test -w calm-hub-extensions/ea-layers`: all 42 tests passed. Added coverage includes both views, first presentation, opposite arrows, different kinds, Access normalization, repeated fan-out endpoints, component groups, document immutability, delimiter-safe keys, and 32/33/64/65-ID boundaries with late duplicates.
- `node tools/verify.mjs`: all 16 approved meaning examples passed through the compiled HTTP service and reply schema.

## Remaining limits

No known implementation gaps. Presentation means the first projected edge in each 32-ID batch. Browser rendering was not tested; verification covers the graph reply, as requested. No shared runtime, configuration, guidance, supplied check, dependency, or source document was changed.
