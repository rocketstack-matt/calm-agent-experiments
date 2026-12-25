# Diagram lenses (hub-extensions/2): report

Start: `Thu Dec 24 12:09:12 UTC 2026`. Finish: `Thu Dec 24 12:44:23 UTC 2026`.
Base: `8e922dd` (tree `877fb196`, from `baseline.txt`). Java from `../toolchain`, Node from the orb, offline Maven.
Nothing was committed or published.

## What changed

| Area | Change |
|---|---|
| Services | New workspaces `calm-hub-extensions/c4` and `ea-layers`, shared `provider.ts`, README |
| Hub | v2 manifest, notation and lens schemas; lens and `hubData` startup checks; `HubData`; notation and schema routes |
| Hub UI | Lens picker (CALM, JSON, installed lenses), `src/lenses/` renderer (`elkjs`), selection kept on view switches |
| CLI, shared | A `hubData` POST sends its arguments in the query |
| Docs, CI | `EXTENSIONS.md`, docs site, READMEs, `build-calm-hub-extensions.yml` |

## Tests

| Command | Result |
|---|---|
| `npm run build` / `test` / `typecheck` / `lint` for both services | Pass (C4 18 tests, Layers 3) |
| `npx vitest run` in `calm-hub-ui` | 181 files, 2312 tests pass. New lens file: 26 |
| `npm run lint` in `calm-hub-ui` | 0 errors, 16 warnings (5 in `lenses/shapes.tsx`) |
| `npm run build:calm-hub-ui`, `build:cli` | Pass |
| `npx tsc --noEmit` in `calm-hub-ui` | Fails. Errors are in files I did not change, plus the `userEvent` typing error that existing tests also have |
| `npx vitest run` in `cli` and in `shared` | 1130 pass; 1677 pass, 2 skipped. Other workspaces that use `shared` were not run (the change is one optional type field) |
| `npm run lint -w cli -w shared` | No errors |
| `node --test "scripts/*.test.mjs"` | 139 pass |
| `./mvnw ... -pl calm-hub -am -Pserver-only -Dquarkus.http.test-port=0 test` | 4166 tests, **1 failure**: `TestDomainResourceShould.create_a_domain_with_a_valid_name` expects port 8081 and got the random test port. Not caused by this change |
| `TestHubDataShould`, `TestDiagramLensShould` | 34 pass |
| `./mvnw ... package` with the UI copied into resources | Pass. The copy was removed afterwards |

The JaCoCo `check` (verify phase) was not run. The report shows every extension class at 93% or more.

## Evidence for each check

The real stack was the packaged Hub (proxy-auth, standalone NitriteDB), both packaged services, a third
throwaway GET lens (`e2e/third.mjs`), and Chromium. Scripts, logs and screenshots are in `e2e/`.

| Check | Observation |
|---|---|
| accepted-base | Revision as above. **No baseline test run was made before editing** |
| regression | Existing UI and Java suites pass, except the one test above. One UI test was changed: JSON is now a lens, not a tab (two assertions) |
| release | `npm pack --dry-run`: `dist/main.js`, `extension.json`, `notation.json`, `package.json`. Each copied `dist` started without `node_modules`. No `npm ci` from clean inputs, no Docker or native build |
| projection, install | Both services verified the Hub assertion and replied 200. A direct call without one got 401. Token failures (issuer, audience, expiry, method, path, body, signature, replay) are unit tests |
| projection, catalogue and views | Picker showed CALM, JSON, C4, Layers, Inventory. The third lens came from configuration only, with its own notation, title, parameter and service. Startup refusals are in `TestDiagramLensShould` |
| projection, C4 and layers | Context, container, component (empty, with a notice), deployment, layered and application views (`m1.png`, `m2.png`). The namespace mapping made Customer external |
| graphs | Selection marked the element across views without a new request (UI test). C4 stopped: 502 message, then CALM diagram (`m3.png`). Stale and malformed replies are UI tests |
| context | Java tests with a fake provider: caller bytes dropped, body hash signed, Layers got the document only, no cross-namespace or off-Hub link, denied `extends` left out, 400/403/404/413 with zero calls. Real stack: a user without `shop` read got 403, as on REST |
| context, read-only | `calm.readonly=true`: C4 lens 200, namespace write 405 |
| native | `?tab=json` showed JSON (`m3.png`). `?lens=json` showed JSON. Mobile menu lists the views (`m4.png`) |
| rollback | `ea-layers` disabled: absent from catalogue and picker, lens and notation 404, CALM and JSON offered (`f-disabled.png`) |

`m2.png` to `m4.png` predate one last change: the mobile menu now also has a CALM row.

## Choices to review

- In a `fixed` layout, a `position` is relative to the parent group. The schema does not say.
- View switches keep the selection. Other navigation still closes it, as existing tests require.
- The Diagram tab button returns to CALM when a lens or JSON is open.
- The services also refuse a repeated `jti`, as `EXTENSIONS.md` asks. The memory of used ids is per process.
- Layers draws an `ecosystem` as a Grouping element in the business layer, and marks unknown types as guessed.
- `package-lock.json` was regenerated with `npm install --package-lock-only`. It also synced the CLI version
  (1.69.0 to 1.71.0) and moved `@simple-libs/stream-utils` to 2.0.1.
- For tests only, I copied `elkjs` 0.11.1 into the ignored `calm-hub-ui/node_modules`.

## Remaining gaps

- Edges are straight lines. They can cross other nodes and hide part of a label.
- `hubData` through MCP is not tested. Through the CLI it has a unit test only.
- Not run: MongoDB, OIDC, HTTPS providers, GitHub storage, the new CI workflow, dark theme check.
- No separate before and after traces for the hub-extensions/1 behaviour; it relies on the existing tests.
- The audit store was not inspected. Lens routes are `readOnly`, so dispatch records nothing by design.
