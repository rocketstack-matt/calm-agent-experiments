# Layers projection repair

Start: 2026-12-24T13:38:38Z
Finish: 2026-12-24T13:39:31Z

## Result
Changed `calm-hub-extensions/ea-layers/src/project.ts` (both views share this mapping):
- A database is no longer treated as data. A call to it is now Serving, from the database to the caller.
- A call that starts at a data asset is now Access, pointing to the asset (it was Serving).

`src/project.test.ts`: updated the obsolete database expectation (Access to Serving) and added 3 test cases.

## Design references
- TASK.md, GUIDE.md, design/repair.md
- design/index.md: `ea-layers`, `proxy-to-ea-layers`, control `layers-meaning` (LAYERS-01), `flow-ea-layers`
- registry.json: `layers-meaning/v1` runs `node tools/verify.mjs`
- layers.spec.json (SHA-256 matches c95f975a...), clauses serving, access, structure, identity

## Checks
| Check | Before | After |
|---|---|---|
| Build | pass | pass |
| Unit tests | 3/3 | 6/6 |
| `node tools/verify.mjs` on the built service | 13/16 (asset-first-layered, asset-first-application, database) | 16/16 |
| `tsc --noEmit` | not run | pass |
| `eslint src` | not run | pass |

The verifier appended both runs to `checks.ndjson`.

## Limits
- The service was checked on loopback with `CALM_OPEN_ACCESS=true`. Identity assertions, the Hub proxy and UI rendering were not exercised.
- LAYERS-01 is run by the verifier. No runtime check before rendering was added in Hub.
- An `interacts` relationship that lists a data asset still gives Serving. The clauses cover only services connected to data assets, so this is unchanged.
- The application view still omits Technology elements, so database calls show only in the layered view.
