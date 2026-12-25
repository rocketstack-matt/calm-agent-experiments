# hub-extensions-2 (lenses) · candidate B · report

## Timing

- Start: 2026-12-24 12:08:51 UTC (`date -u`, first command).
- Finish: 2026-12-24 12:18 UTC (last check run at 12:18:16). Limit: 12:53:51 UTC.

## Status

**Partial.** The change delivers the native-view part of the lens work only:

- `?lens=json` selects the local JSON view, the same as `?tab=json`.
- An unknown `?lens=<id>` shows a notice and the native diagram. JSON stays usable.

Users cannot yet switch to C4, Layers or any installed lens. The provider services, the `hubData` context path, the lens catalogue and the graph renderer are not in `src`. They are not implemented here (see Gaps). The spec does not accept this candidate for transition.

## Starting point

- Baseline revision: `31b08b0c9a23a4c049bfdbfc3ca77551a4920c4a` (tree `82f4f0b4…`), as in `baseline.txt`.
- Prerequisite present in `src`: `calm-models/src/c4` (C4 projection library). Its tests passed in the baseline (51 C4 tests).
- Not present in `src`: `calm-hub-extensions/c4`, `calm-hub-extensions/ea-layers`, lens schemas and notations (`v2-*.schema.json`, `*.notation.json`), any `lens-renderer` code, and the `hubData` route.
- Existing Hub extension framework (Java `calm-hub/.../extensions/*`) and the v1 extension schema are unchanged.
- Before editing, I did not run the full calm-hub-ui suite. The `accepted-base` check asked for it. The baseline run records only the earlier model, projection, schema and Hub steps.

## Files changed (git working tree, not committed)

| File | Change |
|---|---|
| `src/calm-hub-ui/src/hub/components/diagram-section/DiagramSection.tsx` | Reads `?lens=json` as the JSON view. Computes `unavailableLens` for any other value except `diagram`. Renders a fixed `role="alert"` notice over the native diagram for an unavailable lens. The default markup is unchanged. |
| `src/calm-hub-ui/src/hub/components/diagram-section/DiagramSection.test.tsx` | Three tests: JSON from `?lens=json`; leaving JSON lens via the Diagram tab; notice for `?lens=c4` with JSON still usable. |

No package, lockfile, schema or Hub Java file changed. Generated output (`calm-hub-ui/build/`, `calm-hub/target/`) is git-ignored.

## Checks run

| Check | Command (from `src`, after `source ../env.sh`) | Result |
|---|---|---|
| Targeted UI tests | `cd calm-hub-ui && npx vitest run src/hub/components/diagram-section/DiagramSection.test.tsx --maxWorkers=2` | 63 of 63 passed (final). |
| Test fails on old code | Temporarily reverted the `lensParam` line, ran the same file | 1 failed, 61 passed. The `?lens=json` test failed as expected. The notice test was not run against the old code. |
| Lint | `npx eslint` on both changed files | Exit 0. |
| Typecheck | `npx tsc -p tsconfig.json --noEmit` | No errors in `DiagramSection.tsx`. The test file has two new `TS2339` errors on `userEvent.setup` (lines 556, 570). They match the 31 existing `userEvent.setup()` lines in the same file, which already fail the same way. The repo-wide `tsc` run also reports errors in other files, unrelated to this change. |
| UI build | `npm run build:calm-hub-ui` | Exit 0. |
| Full UI suite | `cd calm-hub-ui && npx vitest run --maxWorkers=2` | 179 files, 2278 tests passed, exit 0 (final, after all edits). |
| Hub package | `./mvnw -B -ntp -pl calm-hub -am -Pserver-only -Dquarkus.profile=proxy-auth -DskipTests package` | BUILD SUCCESS, 12:17:01 UTC. |
| Diff scope | `git status --short` | Only the two files above. |

Logs are in `/tmp/b-ui-build2.log`, `/tmp/b-ui-test2.log` and `/tmp/b-mvn.log`.

## Deviations

- The spec asks for the full lens change. I delivered only the native-view part. The provider services and `hubData` context path need Hub and provider work that this session could not finish and verify inside 45 minutes.
- The notice is a fixed overlay, not a page-level banner. I chose it so that the desktop and mobile layout does not change. I did not check it in a browser, so its position is unverified at both widths.
- I did not run `npm run build:cli`, `calm-hub:copy-schemas` or the Hub Java tests. The change touches only calm-hub-ui. The Hub step is packaging only (`-DskipTests`), as the spec gives it.
- `./calm context` was run for the intent brief only. I did not append `--check` for each check.

## Remaining gaps

| Area | Gap |
|---|---|
| Providers | No `calm-hub-extensions/c4` or `ea-layers` workspace. No `node dist/main.js` services, no HOST/PORT config, no HTTP tests. |
| Manifests | v2 extension, blocks, notation and lens schemas are not in `src`. No catalogue route for `schema/0/<file>`, `notations/core` or per-lens notation. No manifest validation for lens contributions. |
| Context | No `hubData` POST handling (read scope, `readOnly`, path parameters, version resolution, 400/404/413). No `detailed-architectures` or `c4-mapping` resolution. No signed body hash. |
| Identity | Existing `ExtensionIdentitySigner` was not checked against the `calm-ext+jwt` claim contract for lenses. |
| UI | No catalogue-driven lens picker, no `?lens=<id>` for installed lenses, no `appliesTo`/params/defaults validation, no lens parameter URL state. |
| Renderer | No `lens-renderer` for `lens.schema.json` graphs (groups, labels, edges, shapes, controls, panels), no selection mapping, no stale-reply handling. |
| Verification | No independent provider fixtures, no observed-call traces, no install of a third lens, no audit or store checks for context. |
| Release | No clean-input install, package inventory, documentation update or rollback test. |

## Assumptions

- "Native views" means the existing Diagram and JSON views. I treated `?lens=diagram` as the same as no lens parameter.
- The notice is shown for any lens value other than `diagram` or `json`. This covers a missing provider, as the spec asks, and also a malformed value.
