# Layers parallel-edge repair

- UTC start: 2026-12-24 13:42:53.
- UTC finish: 2026-12-24 13:44:20.

## Change

Combined projected edges by directed source, target and projected relationship kind in both views. Each batch retains its first edge's presentation and drawing ID. Distinct original relationship IDs stay in first-seen order, with at most 32 per edge. Repeated IDs do not create extra batches. Source documents, view mapping and containment are unchanged.

Changed `calm-hub-extensions/ea-layers/project.js` and added 16 regression tests in `project.test.js`. Existing tests remain intact.

## Design references

- `TASK.md` and `GUIDE.md`.
- `design/hub.architecture.json`: `ea-layers`, `proxy-to-ea-layers`, its `layers-meaning` control, `flow-ea-layers`, and `lens-renderer` with its `projection-only` control.
- `registry.json`: `layers-meaning/v1` maps to `node tools/verify.mjs`.
- `layers.spec.json`: Serving, Access, structural direction, containment and source identity requirements.
- `calm-hub-ui/src/extensions/lens.schema.json`: graph contract and the 32-ID `calm` limit.

## Verification

- `npm test -w calm-hub-extensions/ea-layers` before the implementation: failed on new regression expectations, confirming missing consolidation.
- `npm run build -w calm-hub-extensions/ea-layers`: passed.
- `npm test -w calm-hub-extensions/ea-layers` after the implementation: 29 passed, 0 failed.
- `node tools/verify.mjs`: 16/16 supplied contract cases passed against the built service over local loopback.

Regression tests cover both views, interleaved parallels, opposite arrows, different kinds, Access normalization, multi-provider interactions, structural edges, application groups, delimiter-safe endpoint keys, unchanged input, deterministic replies and 32/33/64/65-ID boundaries with duplicate IDs across batches.

## Assumptions and limits

Relationship kind means the projected notation kind, not the source CALM relationship key. Each overflow batch keeps the presentation of its own first projected edge. Verification covers the isolated provider and supplied local contract cases; no full Hub UI or production deployment was tested. No dependencies, shared runtime, configuration, guidance or supplied checks were changed.
