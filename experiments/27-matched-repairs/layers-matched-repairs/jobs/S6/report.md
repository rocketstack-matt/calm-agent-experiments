# Declutter Layers diagrams

- Start: 2026-12-24T13:42:54Z
- Finish: 2026-12-24T13:43:57Z

## Change
In `calm-hub-extensions/ea-layers`, `src/project.ts` now combines edges with the same source, target and kind, in both views. The first edge gives the label and tags. Distinct relationship IDs stay in first-seen order, with a new edge after each 32. The step runs after layout, so node positions do not change. The 2000-edge limit now applies to the combined edges. `test/project.test.ts` has new regression cases; no old expectation changed.

## Design references
- `GUIDE.md`; `design/index.md`: node `ea-layers`, relationship `proxy-to-ea-layers`, flow `flow-ea-layers`, control `layers-meaning` (LAYERS-01)
- `registry.json` (`layers-meaning/v1` runs `node tools/verify.mjs`), `layers.spec.json` (SHA-256 matches the design), `tools/v2-lens.schema.json`

## Checks
| Check | Before | After |
|---|---|---|
| Build | pass | pass |
| Unit tests | 8/8 | 18/18 |
| `node tools/verify.mjs` (LAYERS-01) | 16/16 | 16/16 |
| Typecheck | pass | pass |
| Lint | not run | pass |
| Built provider, 40 parallel edges, both views | not run | schema-valid, edges of 32 and 8 IDs |

The verifier appended its results to `checks.ndjson`.

## Limits
- LAYERS-01 has no example with parallel edges. Only the new unit tests and the provider run cover them.
- The lens schema says a click selects the first ID. Hub UI is not in this workspace, so selection of the other IDs is not verified.
- Labels of later relationships are not shown.
- More than 32 IDs give several edges that still overlap, as requested.
- IDs longer than 256 characters are still left out, as before.
