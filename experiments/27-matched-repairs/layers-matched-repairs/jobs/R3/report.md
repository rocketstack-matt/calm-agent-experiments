# Layers projection repair

Start: Thu Dec 24 13:38:38 UTC 2026. Finish: Thu Dec 24 13:39:32 UTC 2026.

## Change

In `calm-hub-extensions/ea-layers/src/project.ts`, for `connects` (both views):

- A database now serves its caller. Before, it was treated as a data object and got Access.
- Access now points at the data asset in either input order. Before, an asset-first connection got Serving.

In `project.test.ts`, one obsolete expectation changed (`api→db Access` to `db→api Serving`) and regression cases were added.

## Design references

- `GUIDE.md`
- `design/repair.intent.json` (modify `ea-layers`, preserve `proxy-to-ea-layers`)
- `design/hub.architecture.json`: nodes `ea-layers` and `lens-renderer`, relationship `proxy-to-ea-layers`, control `layers-meaning`, flow `flow-ea-layers`
- `design/layers.requirement.json`
- `registry.json` (`layers-meaning/v1` runs `node tools/verify.mjs`)
- `layers.spec.json`: clauses serving, access, structure, identity, and the 16 cases

The spec SHA-256 matches the control and the intent. The architecture SHA-256 matches the intent baseline.

## Checks

| Check | Before | After |
|---|---|---|
| `npm run build -w calm-hub-extensions/ea-layers` | pass | pass |
| `npm test -w calm-hub-extensions/ea-layers` | 3/3 | 6/6 |
| `node tools/verify.mjs` (built service) | 13/16: `database`, `asset-first-layered`, `asset-first-application` failed | 16/16 |
| `tsc --noEmit`, `eslint src` in `ea-layers` | not run | pass |

`checks.ndjson` holds both contract runs with the built binary hashes.

## Remaining limits

- The contract was checked on the built service alone, in open-access mode. It was not checked through the Hub proxy or in a browser.
- A database-to-database `connects` now gives Serving, by the serving clause. No example covers it.
- A data-asset-to-data-asset `connects` still gives Access from source to destination. The clauses do not cover it.
- `interacts` with a data asset still gives Serving. The access clause covers services only.
- The application view still shows Application-layer elements only, so database connections do not appear there.
