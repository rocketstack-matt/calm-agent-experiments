# Layers: combine parallel edges

- Start: 2026-12-24 13:42:53 UTC
- Finish: 2026-12-24 13:44:01 UTC

## Change
- `ea-layers/src/project.ts`: edges with the same source, target and kind are now one edge, in both views. It keeps the first edge's ID and tags, and lists each distinct relationship ID once, in first-seen order. After 32 IDs a new edge starts. Merging comes before the 2000-edge cap.
- `ea-layers/src/project.test.ts`: added regression tests. No existing expectation changed.

## Design references
- `GUIDE.md`
- `design/index.md`: node `ea-layers`, relationship `proxy-to-ea-layers`, control `layers-meaning` (`LAYERS-01`), flow `flow-ea-layers`, control `projection-only` on `lens-renderer`
- `registry.json` (`layers-meaning/v1` -> `node tools/verify.mjs`)
- `layers.spec.json` (SHA-256 matches the value in the design)
- `tools/v2-lens.schema.json` (32 IDs per edge)

## Checks
| Check | Before | After |
|---|---|---|
| `npm run build -w calm-hub-extensions/ea-layers` | pass | pass |
| `npm test -w calm-hub-extensions/ea-layers` | 6/6 | 14/14 |
| `node tools/verify.mjs` (LAYERS-01) | 16/16 | 16/16 |
| `npm run typecheck`, `npm run lint` (in the package) | not run | pass |
| One-off: built service, 40 parallel calls, both views | not run | 200, schema valid, edges hold 32 and 8 IDs |

## Remaining limits
- The LAYERS-01 examples have no parallel edges. Only the new tests and the one-off check cover merging.
- The lens schema says a click selects the first ID on the CALM diagram. The other IDs are in the reply, but Hub UI was not tested here.
- A full batch gives a second arrow between the same ends, so more than 32 parallel relationships still overlap.
- Relationships that need a new edge after the 2000-edge cap are still dropped silently, as before.

## Workspace notes
- `checks.ndjson` is the log that `tools/verify.mjs` appends to.
- The first baseline command wrote a backup copy of `project.ts` outside this workspace, at `../../S3.project.ts.orig`. It was removed. Nothing else there was read.
