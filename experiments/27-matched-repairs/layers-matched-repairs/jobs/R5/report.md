# Layers projection repair

- Start (UTC): 2026-12-24T13:38:38Z
- Finish (UTC): 2026-12-24T13:39:41Z

## Change
In `ea-layers/src/project.ts`, only a `data-asset` is now data.
- A database connection is `Serving`, from the provider to the caller. Before, it was `Access`.
- A connection with a data asset at either end is `Access`, and points at the asset. Before, an asset given first produced `Serving`.

In `ea-layers/test/project.test.ts`, one old expectation (api to db as `Access`) is updated, and regression tests are added for both cases.

## Design references
- GUIDE.md, design/index.md: `proxy-to-ea-layers`, control `layers-meaning` (LAYERS-01), `flow-ea-layers`, node `ea-layers`.
- design/repair.md. The design/index.md hash matches its baseline.
- registry.json: `layers-meaning/v1` runs `node tools/verify.mjs`.
- layers.spec.json: clauses serving, access, structure, identity. Its SHA-256 matches the control.

## Checks (from the workspace root)
| Check | Result |
|---|---|
| Before: build, then `node tools/verify.mjs` on the built service | 13/16; failed asset-first-layered, asset-first-application, database |
| Before: unit tests | 3 passed |
| After: `npm run build -w calm-hub-extensions/ea-layers` | passed |
| After: `node tools/verify.mjs` on the built service | 16/16 |
| After: `npm test -w calm-hub-extensions/ea-layers` | 6 passed |
| After: typecheck and lint for the package | passed |

`checks.ndjson` records both contract runs.

## Remaining limits
- An `interacts` relationship that lists a data asset still gives `Serving` from the asset to the actor. The clauses and examples do not cover it (the access clause is about services), so it is unchanged.
- A connection between two data assets stays `Access` in the given direction. No clause covers it.
- The application view still leaves out databases (technology layer), so it does not show their connections.
- The contract was checked on the provider with open access on loopback, not through the Hub proxy or in the UI.
