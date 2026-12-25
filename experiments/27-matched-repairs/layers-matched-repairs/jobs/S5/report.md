# Declutter Layers diagrams

- Start: 2026-12-24T13:42:54Z
- Finish: 2026-12-24T13:43:53Z

## Change
`ea-layers/src/project.ts` combines edges with the same source, target and kind (Serving, Access, Composition or Assignment) in both views. Tests are added in `ea-layers/test/project.test.ts`. No existing test expectation changed.

## Design references
- `GUIDE.md`
- `design/hub.architecture.json`: node `ea-layers`, relationship `proxy-to-ea-layers` with control `layers-meaning` (LAYERS-01), flow `flow-ea-layers`, node `lens-renderer` with control `projection-only`
- `design/layers.requirement.json`, `registry.json` (`layers-meaning/v1`), `layers.spec.json` (SHA-256 matches the control), `tools/verify.mjs`, `tools/judge.mjs`, `tools/v2-lens.schema.json`

## Checks
| Check | Result |
|---|---|
| `npm run build -w calm-hub-extensions/ea-layers` | Passed |
| `npm test -w calm-hub-extensions/ea-layers` | 14/14 passed (8/8 before the change) |
| `node tools/verify.mjs` (LAYERS-01) | 16/16 before and after; it appends to `checks.ndjson` |
| `npm run typecheck -w calm-hub-extensions/ea-layers` | Passed |
| `npm run lint -w calm-hub-extensions/ea-layers` | No errors |

## Decisions and limits
- "Kind" is the drawn kind, so a `connects` and an `interacts` Serving edge combine.
- Edges after each 32 IDs copy the first edge's label. They still lie on top of each other.
- Only the first label shows. Later descriptions are not in the reply.
- In the layered view, combined edges count once for node ordering, so positions can differ where parallel edges exist.
- IDs longer than 256 characters are still left out, as the schema requires.
- The control examples have no parallel edges. Only the unit tests cover combining.
- The diagram was not checked visually in Hub UI.
