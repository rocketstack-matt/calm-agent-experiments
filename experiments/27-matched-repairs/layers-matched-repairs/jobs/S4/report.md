# Layers: combine parallel edges

- Start: Thu Dec 24 13:42:53 UTC 2026
- Finish: Thu Dec 24 13:44:01 UTC 2026

## Change
`calm-hub-extensions/ea-layers/src/project.ts`: in both views, edges with the same source, target and kind are one edge. It keeps the first edge's ID and tags, and lists distinct relationship IDs in first-seen order. After 32 IDs, another edge starts. The 2000-edge limit now counts combined edges. Tests are in `project.test.ts`. No old test expectation changed.

## Design references
- `GUIDE.md`
- `design/hub.architecture.json`: node `ea-layers`, relationship `proxy-to-ea-layers` and its control `layers-meaning` (LAYERS-01), flow `flow-ea-layers`, control `projection-only` on `lens-renderer`
- `design/layers.requirement.json`, `registry.json` (profile `layers-meaning/v1`), `layers.spec.json` (SHA-256 matches the design), `tools/verify.mjs`, `tools/judge.mjs`
- `tools/v2-lens.schema.json`: 32-ID limit

## Checks
| Check | Result |
|---|---|
| Before the change: build, test, `node tools/verify.mjs` | Pass, 6/6 tests, 16/16 cases |
| `npm run build -w calm-hub-extensions/ea-layers` | Pass |
| `npm test -w calm-hub-extensions/ea-layers` | 13/13 pass |
| `npm run typecheck` and `npm run lint`, same workspace | Pass |
| `node tools/verify.mjs` (the LAYERS-01 check) | 16/16 pass |
| Built service on loopback, 40 parallel calls, both views | 200, valid schema, edges with 32 and 8 IDs |

`verify.mjs` added its two results to `checks.ndjson`.

## Limits
- The lens schema says that a click selects the first ID on the CALM diagram. The other IDs are in the reply, but the UI is not in this workspace, so selection and drawing were not checked.
- More than 32 IDs still gives arrows on top of one another, as the request specifies.
- At the 2000-edge limit, an ID that needs a new edge is dropped. As before, the limit applies before the application view filters edges.
- `layers.spec.json` has no parallel edges, and `judge.mjs` accepts only one ID on each edge. Thus the control check does not cover combined edges. The unit tests do.
