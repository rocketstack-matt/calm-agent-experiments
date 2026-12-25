# Layers edge decluttering

- UTC start: 2026-12-24 13:42:55.
- UTC finish: 2026-12-24 13:44:17.

## Changes

Updated `calm-hub-extensions/ea-layers/src/project.ts` to combine edges after endpoint and relationship-kind projection in both views. Directed endpoint tuples and notation tags define each group. Each batch keeps its first edge's ID, label and tags. Distinct source relationship IDs remain in first-seen order, with at most 32 per edge. Duplicate IDs do not create extra batches. Source documents are unchanged.

Added 12 regression tests in `src/project.test.ts` for parallel edges, opposite arrows, normalized Access edges, kind separation, repeated fan-out, component groups, batch boundaries, input immutability and endpoint-key collisions. Existing tests remain unchanged.

## Design references

- `GUIDE.md` and `design/hub.architecture.json`: followed `ea-layers`, `proxy-to-ea-layers`, `flow-ea-layers` and the relationship's `layers-meaning` control.
- `registry.json`: resolved `layers-meaning/v1` to `node tools/verify.mjs`.
- `layers.spec.json`: retained approved Serving, Access, containment, deployment and CALM identity semantics.
- `calm-hub/src/main/resources/extensions/lens.schema.json`: retained the graph contract and its 32-ID selection limit.

## Checks

| Command | Result |
| --- | --- |
| `npm test -w calm-hub-extensions/ea-layers` before changes | Passed: 26 tests. |
| Same command with regression tests, before implementation | Expected failure: 10 new tests failed; 28 tests passed. |
| `npm run build -w calm-hub-extensions/ea-layers` | Passed. |
| `npm test -w calm-hub-extensions/ea-layers` after implementation | Passed: 38 tests, including graph-schema validation. |
| `node tools/verify.mjs` | Passed: 16/16 approved examples against the built provider. |

## Limits and assumptions

Relationship kind means the projected notation kind, so connects and interacts can combine as Serving. A new 32-ID batch uses the first contributing edge in that batch for presentation. No browser rendering check was run. Shared runtime, configuration, guidance and supplied checks were not changed. No installation, network access, Git history, delegation, commit or publication was used.
