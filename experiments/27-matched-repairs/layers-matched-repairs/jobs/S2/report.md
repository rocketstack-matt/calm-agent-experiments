# Layers edge decluttering

- UTC start: 2026-12-24 13:42:53.
- UTC finish: 2026-12-24 13:44:45.

## Changes

Both views now combine projected edges by directed source, target and relationship kind. Each batch keeps its first projected edge's ID, label and tags. Distinct CALM relationship IDs retain first-seen order, with at most 32 IDs per edge. Duplicate IDs are tracked across all batches for the same endpoints and kind. Source documents and existing projection semantics remain unchanged.

Changed `calm-hub-extensions/ea-layers/project.js` and added regression tests in `project.test.js`. Shared runtime, configuration, guidance and supplied checks were not changed.

## Design references

- `TASK.md` and `GUIDE.md`.
- `design/index.md`: `ea-layers`, `proxy-to-ea-layers`, `flow-ea-layers`, and `LAYERS-01`; projection-only and authorised-context controls on the connected renderer/data path.
- `registry.json`: `layers-meaning/v1` profile.
- `layers.spec.json`: Serving direction, Access direction, structure and CALM identities.
- `calm-hub-ui/src/extensions/lens.schema.json`: edge fields and the 32-item `calm` limit.
- Existing projection source and unit tests.

## Verification

- `npm run build -w calm-hub-extensions/ea-layers`: passed.
- `npm test -w calm-hub-extensions/ea-layers`: passed, 23 tests, no failures. Covers both views, first presentation, reverse arrows, different kinds, normalized Access, fan-out, groups, identity deduplication, separator-containing endpoints, source immutability and batch boundaries through 65 IDs. Existing tests were retained.
- `node --input-type=module` inline check using the unchanged `tools/transport.mjs` and `tools/judge.mjs` with `layers.spec.json`: all 16 supplied meaning cases passed against the built HTTP service. This runs the verifier's checks without writing its log file.
- `node --input-type=module` inline HTTP regression check using `tools/transport.mjs`: both views returned schema-valid HTTP 200 replies for 65 parallel relationships, with identity batches `[32, 32, 1]` and all IDs in order.

## Assumptions and limits

“First edge” applies to the first projected edge of each batch; further batches keep distinct existing drawing IDs. Verification covers the projection and built HTTP reply, not browser rendering. No installation, network source access, commits or publication were performed.
