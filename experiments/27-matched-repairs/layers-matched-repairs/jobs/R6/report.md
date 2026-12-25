# Layers projection repair

- Start (UTC): 2026-12-24 13:38:38
- Finish (UTC): 2026-12-24 13:39:33

## Change
In `ea-layers/src/project.ts`, for both views:
- Only a `data-asset` is accessed. A call to a `database` is now Serving, from the database to the caller.
- Access points to the data asset in either input order.

In `ea-layers/test/project.test.ts`, one obsolete edge expectation changed and regression tests were added.

## Design references
- GUIDE.md
- design/repair.intent.json
- design/hub.architecture.json: `ea-layers`, `proxy-to-ea-layers` and its control `layers-meaning` (LAYERS-01), `flow-ea-layers`
- design/layers.requirement.json and registry.json (`layers-meaning/v1` runs `node tools/verify.mjs`)
- layers.spec.json: clauses and examples. Its SHA-256 matches the control and the intent. The architecture SHA-256 matches the intent baseline.

## Checks
| Check | Before | After |
|---|---|---|
| `npm run build -w calm-hub-extensions/ea-layers` | pass | pass |
| `npm test -w calm-hub-extensions/ea-layers` | 3/3 | 8/8 |
| `node tools/verify.mjs` (built service) | 13/16: asset-first-layered, asset-first-application, database failed | 16/16 |
| `tsc --noEmit -p ea-layers` | not run | pass |
| `eslint` (package lint paths) | not run | no findings |

The verifier appended both runs to `checks.ndjson`.

## Remaining limits
- The verifier runs the provider with open access on loopback. It does not exercise the Hub proxy, identity assertions or browser rendering.
- The application view omits databases, as before, so a call to a database has no edge there.
- The clauses do not cover these cases, which are unchanged: Access between two data assets follows the input direction, and a data asset in an `interacts` list is drawn as Serving the actor.
- A database that is the source of a connection follows the general rule: the destination serves it.
