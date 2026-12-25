# Diagram lenses — local submission

## Time and scope

- UTC start: **2026-12-24T12:15:32Z**, from the first `date -u` command.
- UTC finish: **2026-12-24T12:50:22Z** (final verification), elapsed **34 minutes 50 seconds**.
- Deadline: 2026-12-24T13:00:32Z.
- Baseline: `7acf46c90e43bef62cda0619e4a578655941b5a4`, tree `2b077e02670d056e534facfad6055a0f6ddeafbf`. `git rev-parse` reconfirmed both; no history was inspected.
- Deliverable: `src/`, with local, uncommitted changes. No packet changes, delegation, publication, deployment or commits.
- Commands ran from `src` with `source ../env.sh`: Node v26.15.1, Temurin Java 21.0.13.1, two test workers maximum, and ephemeral Hub test ports. Acceptance data and manifests were private fixtures under `release/`.
- Unrelated outer-checkout guidance was supplied automatically, including references to different repository layouts and workflows. The experiment packet and this isolated checkout were used instead. No other source tree was inspected or changed.

## Implementation

Hub validates and serves the v2 lens/notation contracts and supplied core notation. The existing shared dispatcher authorizes the matched resource before resolving declared Hub data. It replaces caller documents, validates/defaults lens parameters, bounds generated bodies, and signs the exact outgoing bytes. Detailed architectures are local, same-namespace and one level deep; readable convention inheritance is bounded.

The Diagram picker discovers installed lenses from the catalogue alongside native CALM and JSON. Bookmarks retain version and validated lens parameters. The generic renderer consumes graph and notation data, not provider browser code: shapes, nine-slice/pinned geometry, slots, groups, edges/ports/markers/styles, controls, navigation, panels, selection and fit/zoom. It rejects invalid graphs and stale results and isolates provider failures. JSON has a local text fallback while optional editor assets load.

Private C4 and Layers workspaces build independently into self-contained packages. C4 uses the supplied `@finos/calm-models/c4` projection, detail, mapping, scope and view functions. Layers calculates both views in its service. Both services verify Hub assertions by default; `CALM_OPEN_ACCESS=true` is documented for isolated tests only. Operator and API documentation describes startup, installation and rollback.

Main changed areas: `calm-hub/src/main/java/org/finos/calm/{extensions,resources}`, `calm-hub/src/main/resources/extensions`, `calm-hub-ui/src/extensions`, DiagramSection/Hub/JsonRenderer, `calm-hub-extensions/{c4,ea-layers}`, root workspace declarations/generated lockfile, and operator/API documentation.

## Check evidence

| Check | Observed result and evidence |
|---|---|
| Accepted base | Before editing, UI passed 181 files / 2,294 tests (`baseline-ui.log`). Existing extension Java tests passed: 19 run, zero failures, one opt-in CLI test skipped (`baseline-java.log`). Read the accepted registry/dispatcher, CLI/MCP transport, Blocks, decorator and convention/projection source before extending it. |
| Regression | Final full UI suite: 183 files / 2,314 tests pass (`ui-complete-test.log`). Full CLI suite: 37 files / 1,117 tests pass, including coverage thresholds (`cli-complete-test.log`). Extension/data/registry/validation/limit Java tests: 33 run, zero failures, one CLI skip (`java-latest-test.log`); the skipped CLI scenario was then explicitly enabled and all six real REST/MCP/CLI framework tests passed (`java-client-parity.log`). |
| Release | Required CLI/UI/schema/JVM builds passed (`cli-build.log`, `ui-build.log`, `schema-copy.log`). Final embedded UI and proxy-auth JVM package passed (`ui-complete-build.log`, `java-complete-package.log`). Deleted both generated provider dist directories, rebuilt, packed, removed the disposable install's node_modules and installed only the two tarballs offline (`providers-clean-build.log`, `providers-clean-pack.log`, `providers-clean-install.log`). Both installed services then ran independently; no source dependencies are needed at runtime. |
| Projection: installation and catalogue | Supplied manifests, notations, core and all four schema files compare byte-for-byte with packet contracts (with packet-only v2 prefixes removed). Java registry tests cover duplicates/reserved IDs, missing/invalid notation, unresolved references and unsafe routes/data/parameters. Real authenticated schema and notation endpoints return 200; catalogue contains no backend addresses. A third service, title and custom triangle notation installed by configuration only. See `runtime-check.mjs`, `runtime-observations.json`, final acceptance log and `browser-third.png`. |
| Projection: views and graphs | Browser exercised C4 level controls, Layers, third lens, node selection with zero additional projection calls, native views and provider failure recovery. UI tests cover bookmark/default parameters, invalid values, malformed graphs, stale replies, groups, controls, ports, links, panels, dark style, nine-slice corners, pinned parts and growing slots. All eight layout algorithms have finite/in-bounds position tests, including negative fixed coordinates. Screenshots: `browser-c4.png`, `browser-layers.png`, `browser-mobile.png`, `browser-third.png`, `browser-unavailable.png`. Captures were viewed and checked. |
| Projection: C4 and Layers | Independent packaged calls returned all four C4 levels, readable detailed child nodes, supplied mapping and both Layers views. Ten provider tests pass (`providers-latest-test.log`), including assertion verification, request bindings, namespace, expiry, replay refusal and invalid projection input. Layers received neither detail documents nor conventions. |
| Context: request and version | Real request observer verified the body digest and signed audience/namespace/scope. A forged client document did not reach either provider. Denied user 403, signed-out 401, missing version 400, absent version 404 and invalid parameter 400 caused zero new provider calls. Read-only Hub permitted lens POST and refused a built-in write with 405. See final acceptance log and `runtime-observations.json`. |
| Context: details and mapping | Java tests cover stored architecture/pattern versions, slug IDs, missing/denied/oversize cases, one-level same-namespace details, duplicates/external/other-namespace refusal, 50-detail cap, absent defaults, readable mapping, repeated/denied inheritance and eight-target cap. Real fixture supplied an absolute same-origin detail URL and a namespace C4 default; only C4 received them. See `java-latest-test.log` and observed request bodies. |
| Native and rollback | Browser opened both `?lens=json` and old `?tab=json` without provider traffic, then returned to CALM with the selected app retained. Stopping this harness's own C4 process displayed the isolated failure and left native views usable. Restarting with all external manifests disabled removed their routes/catalogue entries while retaining the stored version, built-in catalogue and UI. See final acceptance log and browser screenshots. |
| Retained discovery/dispatch/presentation | Existing UI extension/Blocks/overlay tests ran in the complete UI suite. The real queue framework tests compared signed REST/MCP/CLI observations, stripped caller credentials, validated MCP inputs before dispatch, and exercised route refusals, response limits and redirect masking. No alternate dispatch path was added. |
| Retained history | Additional decorator policy, MCP, real Nitrite history/restart and GitHub read-only tests: 65 run, zero failures, two opt-in Mongo tests skipped (`java-retained-test.log`). History source was not changed. |

## Commands and results

All commands below ran from `src`, after sourcing `../env.sh`. Logs are beside `src`.

| Command | Result |
|---|---|
| `npm test --workspace calm-hub-ui -- --maxWorkers=2` | Pass; final complete log has 2,314 passing tests. |
| `npm test --workspace calm-hub-ui -- --maxWorkers=2 src/extensions/DiagramLenses.test.tsx src/extensions/lens-renderer.test.tsx src/hub/components/json-renderer/JsonRenderer.test.tsx` | Pass; 29 tests after final type-only corrections (`ui-complete-focused.log`). |
| `npm run lint --workspace calm-hub-ui` | Pass: zero errors, 11 warnings in existing components (`ui-latest-lint.log`). |
| `npm exec --workspace calm-hub-ui -- tsc --noEmit --resolveJsonModule` | **Fail:** 418 diagnostics remain (`ui-complete-typecheck.log`). No diagnostics remain in new lens implementation/test files. See gaps below. |
| `npm test --workspace cli -- --maxWorkers=2` | Pass; 1,117 tests, 94.98% line coverage and 87.12% branch coverage. |
| `npm test --workspace calm-hub-extensions/c4 --workspace calm-hub-extensions/ea-layers` | Pass; seven C4/shared-runtime tests and three Layers tests. |
| `npm run build:cli`; `npm run build:calm-hub-ui`; `npm run calm-hub:copy-schemas` | Pass. |
| `npm run prod --workspace calm-hub-ui` | Pass; final production assets copied into Hub. Vite reports a large-chunk warning. |
| `npm run build --workspace calm-hub-extensions/c4 --workspace calm-hub-extensions/ea-layers` | Pass, including clean dist build. |
| `npm pack --workspace calm-hub-extensions/c4 --workspace calm-hub-extensions/ea-layers --pack-destination ../release` | Pass; each tarball contains runnable dist/main.js plus manifest and notation. |
| `npm install --prefix ../release/install --offline --ignore-scripts --omit=dev --no-audit --no-fund` | Pass after removing that disposable install's node_modules; exactly two packages installed. |
| `./mvnw -B -ntp -pl calm-hub -am -Pserver-only -Djava.io.tmpdir="$PWD/../java-tmp" -Dquarkus.http.test-port=0 -Dtest='*Extension*Should,*DiagramLensRegistryShould,*DecoratorValidationShould,*LimitedBodySubscriberShould' -Dsurefire.failIfNoSpecifiedTests=false test` | Pass; 33 tests, one opt-in CLI skip. |
| Same Maven test command with `-Dextension.cli="$PWD/cli/dist/index.js" -Dtest=TestExtensionFrameworkShould` | Pass; six tests, no skips, including real CLI parity. |
| Same Maven test command with `-Dtest='TestDecoratorHistoryShould,TestDecoratorRestartShould,TestDecoratorPolicyShould,TestGitHubDecoratorStoreShould,TestDecoratorToolsShould'` | Pass; 65 tests, two opt-in real Mongo skips. |
| `./mvnw -B -ntp -pl calm-hub -am -Pserver-only -Dquarkus.profile=proxy-auth -DskipTests package` | Pass. |
| `CHECK_BROWSER=true node ../runtime-check.mjs` | Pass on the installed providers and packaged Hub (`runtime-complete-browser.log`); final repetition recorded below. |
| `git diff --check` and contract `cmp` checks | Pass. Root lockfile was generated with `npm install --package-lock-only --ignore-scripts`, not edited by hand. |

## Corrections, deviations and remaining gaps

- Initial tests exposed old standalone-JSON-tab assumptions and invalid new registry test fixtures. Updated those tests for the requested journey and corrected the fixtures. A later negative fixed-position test failed; layout now translates the viewport origin while preserving relative positions. Complete UI tests and focused tests subsequently pass.
- The first narrow CLI test run passed all four selected tests but failed repository-wide coverage thresholds. The complete CLI suite then passed those unchanged thresholds. Coverage checks were not disabled.
- Type checking is not green. Two diagnostics in new files were corrected. Remaining diagnostics include the existing user-event import typing used across tests (including DiagramSection's pre-existing test calls), existing entitlement test fixtures, decorator fixtures and the existing Vite test configuration. An independent baseline typecheck was not captured, so this report does **not** assert that all 418 diagnostics are proven baseline failures. Production build, lint and runtime checks pass; this remains a verification gap.
- The unavailable-provider extension of the acceptance harness initially exposed an unhandled observer-proxy connection failure, not a product failure. Added a proper proxy 502 response and reran successfully. Confirmed and stopped only that failed harness's own orphaned provider/Hub processes and its browser sessions; did not stop other agents' processes. Later harness runs clean up in `finally`.
- Existing test harnesses created OS temporary files outside A. Later Maven test commands explicitly redirected `java.io.tmpdir` under A; the inherited CLI suite still used its own OS temp directory. No source files outside A were edited, and those external temporary trees were not inspected. npm/Maven/browser tools also use their normal shared caches.
- No Docker or external services were used. Real Mongo history/restart parity was not exercised; the two opt-in tests were skipped. Full retained-system fault matrices (all timeout/concurrency/audit-loss permutations and every old presentation slot) were not independently re-demonstrated in a browser; existing targeted Java and complete UI regression suites were run instead.
- Narrow screenshots use Chromium at 390 CSS pixels and DPR 2, not a real mobile device or touch/Safari verification. No new coverage percentage is claimed for the UI or Java changes.
- Node reports a harmless module-type detection warning when loading the shared provider runtime directly in source tests; bundled installed services run successfully. npm's lockfile operation reported existing dependency audit findings; dependency remediation was outside this task.
- Assumptions: the supplied contracts and C4 implementation are authoritative; trusted administrators install manifests only at startup; local proxy-auth test users are fixtures, not production identities. The disposable key was removed after runtime checks. Rollback means disabling manifests and restarting, not deleting stored architectures or history.

## Final verification

At **2026-12-24T12:50:22Z**, final `git diff --check` passed and the fixture private key was absent. No provider, Hub or Vitest process from A remained running. Final packaged/browser acceptance completed with exit 0: `acceptance-final.log` contains both PASS summaries, and `runtime-observations.json` contains the final sanitized request evidence. It covered C4 level switches, Layers, the configuration-only third lens, local/legacy JSON, selection without reprojection, provider unavailability/native recovery, context refusals, read-only POST and disabled-manifest rollback. No commit or publication was made.
