# Layers projection repair

- UTC start: 2026-12-24T13:38:37Z.
- UTC finish: 2026-12-24T13:40:58Z.

## Design references

Used `GUIDE.md`, `design/repair.intent.json`, and `design/hub.architecture.json`: node `ea-layers`, relationship `proxy-to-ea-layers`, its `layers-meaning` control, and flow `flow-ea-layers`. Followed the profile in `registry.json` and all four clauses and 16 approved cases in `layers.spec.json` (`layers-meaning/v1`). Both supplied design hashes match the maintenance brief.

## Changes

Changed only the provider source and unit tests. Serving now points from provider to caller, including database calls and multi-provider interactions. Service/data-asset Access points toward the asset in either input order. Databases use Technology Service notation; data assets use Data Object notation. Layered containment and deployment emit Composition and Assignment from the container. Application containers become identity-bearing groups; their connections use the group endpoints. Generated groups avoid collisions with CALM node IDs.

Updated obsolete unit expectations and added approved-example, identity-collision, repeated-composition, empty-document and dangling-endpoint regressions. The route, manifest, shared runtime, Hub responsibilities, configuration, guidance and supplied checks remain unchanged.

## Verification

| Command | Before repair | After repair |
| --- | --- | --- |
| `npm run build -w calm-hub-extensions/ea-layers` | Passed | Passed |
| `npm test -w calm-hub-extensions/ea-layers` | 3/3 passed; old expectations missed the defect | 26/26 passed |
| `node tools/verify.mjs` | Failed: 2/16 approved cases passed | Passed: 16/16 approved cases passed |

The supplied verifier exercised the built service through loopback POST requests on the unchanged public lens route and validated response schemas and semantic identities. `checks.ndjson` contains both runs and their built-binary hashes.

## Remaining limits

Verification covered the isolated provider, not a full Hub/browser deployment. The supplied transport uses the existing open-access test mode; authentication was not changed or assessed. Inputs are assumed to have valid CALM identities and meaningful containment. No installation, network lookup, Git inspection, delegation, publication or commit was performed.
