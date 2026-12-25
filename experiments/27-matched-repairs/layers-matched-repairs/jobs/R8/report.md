# Layers projection repair

- UTC start: 2026-12-24T13:38:37Z.
- UTC finish: 2026-12-24T13:41:19Z.

## Design references

Used `GUIDE.md`, `design/repair.md`, and `design/index.md`: component `ea-layers`, relationship `proxy-to-ea-layers`, control `LAYERS-01`, and flow `flow-ea-layers`. Applied `registry.json` profile `layers-meaning/v1` and all examples in `layers.spec.json`, with clauses `serving`, `access`, `structure`, and `identity`.

## Changes

Changed only the provider projection source and its unit tests. Serving now runs from provider to caller. Access targets data assets in either input order; databases remain technology infrastructure. Layered view includes Composition and Assignment from the container. Application composition uses identity-bearing groups, retains outside connections, and avoids duplicate container nodes and drawing IDs. Nested composition and repeated container declarations retain their groups.

The public route, shared runtime, Hub responsibilities, configuration, guidance, notation, and supplied checks are unchanged.

## Verification

| Command | Before repair | After repair |
| --- | --- | --- |
| `npm run build -w calm-hub-extensions/ea-layers` | Passed | Passed |
| `npm test -w calm-hub-extensions/ea-layers` | 3 tests passed; obsolete expectations confirmed | 24 tests passed |
| `node tools/verify.mjs` | Failed: 2/16 cases passed | Passed: 16/16 cases passed |

The supplied verifier exercised the built service through its loopback POST route, including response schema and CALM endpoint and relationship identities. Its before/after records remain in `checks.ndjson`. Regression tests also cover nested groups, outside connections at both ends, duplicate labels, drawing ID collisions, missing endpoints, empty input, and input immutability.

## Limits

Verification covers this isolated provider, not a full Hub deployment or browser rendering. Valid CALM documents are assumed. No dependencies were installed, no network sources were used, and no commits or publication were made.
