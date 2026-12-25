# Layers projection repair

- UTC start: 2026-12-24 13:38:36.
- UTC finish: 2026-12-24 13:40:15.

## References and changes

Used `GUIDE.md`, `design/index.md` (ea-layers, proxy-to-ea-layers, flow-ea-layers), `design/repair.md`, and the `layers-meaning/v1` profile in `registry.json` and `layers.spec.json`.

Updated only the provider projection source and unit tests:

- Serving now runs from provider to caller, including every interaction provider. Databases are technology services, not data objects (`#/clauses/serving`).
- Access targets the data asset in either input order; data assets use the Data Object tag (`#/clauses/access`).
- Layered containment and deployment produce Composition and Assignment from the container. Application groups retain external connections (`#/clauses/structure`).
- Edges retain original relationship IDs and endpoints retain CALM identities, including equal display names and grouped endpoints (`#/clauses/identity`).

Added regression tests and replaced the obsolete database Access expectation. Retained coverage of filtering, grouping, invalid views, text bounds, controls and layout. The public route, shared runtime, configuration, Hub code, notation, guidance and supplied checks were not edited.

## Verification

| Command | Result |
| --- | --- |
| `npm run build -w calm-hub-extensions/ea-layers` before repair | Passed. |
| `node tools/verify.mjs` before repair | Failed as expected: 2/16 approved cases passed on the built HTTP service; 14 semantic failures. |
| `npm test -w calm-hub-extensions/ea-layers` after source repair, before test updates | 2/3 passed; the obsolete Access expectation failed because Composition is now emitted first. |
| `npm run build -w calm-hub-extensions/ea-layers` after repair | Passed. |
| `npm test -w calm-hub-extensions/ea-layers` after repair | Passed: 13/13 tests. |
| `node tools/verify.mjs` after repair | Passed: 16/16 approved cases, through the unchanged POST lens route on the built service. |

The supplied verifier recorded both built-binary hashes and results in `checks.ndjson`. Build output remains in the provider's `dist` directory.

## Limits

Verification used the isolated provider and local loopback, not a full Hub deployment or browser. Existing application-view layer filtering remains unchanged. No dependencies were installed, external sources accessed, commits made or changes published.
