# Layers projection repair

- UTC start: 2026-12-24 13:38:38.
- UTC finish: 2026-12-24 13:40:18.

## References and changes

Used `GUIDE.md`, `design/hub.architecture.json` (`ea-layers`, `proxy-to-ea-layers`, `flow-ea-layers` and the `layers-meaning` control), `design/repair.intent.json`, `registry.json`, and all examples and clauses in `layers.spec.json` (`layers-meaning/v1`).

Changed `calm-hub-extensions/ea-layers/project.js` and its unit tests. Serving now points from provider to caller, including each interaction provider. Access points to data assets in either input order. Databases remain technology infrastructure and use the existing System Software tag instead of Data Object. Layered containment and deployment produce Composition and Assignment from the container. Application groups retain their outside connections and source CALM identities.

Updated the obsolete database expectation. Added regression tests for both views, reversed connections, equal names, parallel relationships, removed relationships, missing endpoints, multi-provider interactions, multi-child structure and nested application groups.

The public route, shared runtime, configuration, guidance and supplied checks were not changed.

## Verification

Ran from this workspace root with Node v26.15.1:

| Command | Before repair | After repair |
| --- | --- | --- |
| `npm run build -w calm-hub-extensions/ea-layers` | Passed | Passed |
| `node tools/verify.mjs` | Failed: 2/16 approved cases passed | Passed: 16/16 approved cases |
| `npm test -w calm-hub-extensions/ea-layers` | Passed: 3 tests | Passed: 10 tests |

The contract check called the built service over loopback using the unchanged POST lens route, validated replies against the supplied schema, and checked projected CALM identities. `checks.ndjson` records both runs and their binary hashes.

## Limits and assumptions

Used the existing System Software notation for database infrastructure; no notation change was needed. Verification used the supplied local open-access transport, not a full Hub deployment or authenticated integration run. No dependencies were installed, no external sources or Git history were read, and nothing was committed or published.
