# hub-extensions/1 — local review report

Implemented as one uncommitted change in `src`, on `feat/hub-extensions-1`. Nothing was pushed or published. The packet was not changed.

## Result

- Hub loads trusted startup manifests, publishes the catalogue and Blocks schema, and dispatches REST and generated MCP tools through the same entitlement, read-only, identity, size, timeout and audit policy.
- The browser discovers screens, cards, lazy resource/detail contributions and captured-target actions. It renders seven data-only Blocks, generic decorators and independent overlays. Legacy deployment links and stored deployment inspection remain available.
- The CLI discovers and describes extensions and invokes declared commands with typed arguments or JSON input, using existing Hub URL/authentication configuration.
- REST and MCP share decorator validation and reserved-writer policy. MongoDB and Nitrite retain server times and replacement history, reject stale replacements, and delete complete chains with conflict checks.
- Runtime schemas, built-in views, tests and operator/client documentation ship in the checkout. `calm-hub/EXTENSIONS.md` documents installation, policy, release and rollback.

## Named checks and evidence

Paths below are relative to this report. Commands ran from `src` after `source ../env.sh`.

| Check | Evidence and result |
| --- | --- |
| accepted-base | `git rev-parse HEAD` remains `f129b91d0197a39e6fb18e100ff7241ca7ed00be`, matching `packet/baseline.txt`. Java is Temurin 21.0.13.1; Node is 26.15.1. Independent baseline CLI **1113** and UI **2275** passed (`baseline-cli.log`, `baseline-ui.log`). The independent Java attempt was inconclusive because concurrent compilation removed a needed class (`baseline-java.log`); the supplied accepted Java report records **217 passing** (`packet/base-java.json`). No baseline product failure is established by that attempt. |
| regression | `npm run test --workspaces --if-present -- --maxWorkers=2` exited **0** (`regression-all-js-final.log`). Models 228, diagram 141, Docusaurus plugin 46, widgets 992, shared 1670 (+2 skipped), CLI 1117, server 62, UI 2288, lab 739, VS Code 712 (+1 todo), guard 121 passed. After the final detail-polling test, the complete UI suite passed **2289 / 180 files** (`ui-test-final.log`). Selected Java passed **381**, zero failures/errors/skips (`java-test-final-2.log`), including retained resource, MCP, audit and store tests. |
| release | `npm run build:cli` passed (`cli-build-2.log`). `npm run calm-hub-ui:prod`, `npm run calm-hub:copy-schemas`, then Maven `clean package` passed (`release-build-final.log`). `npm pack --workspace cli --pack-destination ../release --json` produced the inventory in `release/cli-pack.json`; offline installation into an empty prefix installed 175 packages (`release/cli-install.log`). `node ../release-check.mjs` exited **0** against the actual packaged Hub and installed CLI (`release-check-final.log`). Jar inventory includes the UI, built-in manifest, both extension schemas and decorator schemas (`release/jar-inventory.txt`). |
| discovery | Registry tests cover schema/version/unknown-field rejection, route resolution/specificity, settings, disabled extensions, duplicate IDs, local references and read-only filtering. The packaged harness discovered `calm`, `queue`, and an independent release tracker, with no backend URL in the catalogue; after disabling both routed extensions it discovered only `calm`. Signed-out catalogue/schema requests returned 401. See `java-test-final-2.log`, `release-check-final.log` and `release/evidence.json`. SHA-256 checks matched all four packet contract hashes, including the shipped schemas and copied queue fixtures. |
| dispatch | Real REST, installed CLI and MCP each caused exactly one `GET /teams/payments/open?limit=2` and returned the supplied reply. The independent provider verified signatures, claims, unique identities and body hashes, and observed no caller token/cookie forwarding (`release/provider-observations.json`). Denied path/scope calls made zero provider calls; read-only POST remained usable. Boundary, capacity, content-type, redirect, method and schema refusals are also tested. `head-before.log` proves the HEAD fallback defect; the final suite verifies HEAD/OPTIONS are 405 with zero calls. Packaged audit logs contain DENIED without jti, SUCCESS with jti, and UNKNOWN with jti for a lost write response (`release/hub-3.log`). No uncertain write was retried. |
| presentation | `calm-hub-ui/src/extensions/extensions.test.tsx` exercises the independent release tracker and queue-shaped reply: ordered/safe Blocks, contribution failure isolation, idle closed sections, first-card statistics, path binding, captured action target and Cancel focus, detail selection and five-second polling, old deployment URLs, saved patterns, filters, stored-data fallback, per-key hidden controls, node/relationship overlays and independent toggles. The complete UI suite passes (`ui-test-final.log`). DOM rendering cases use widths 390 and 1280; this is not a real-browser visual check. |
| history | `TestDecoratorHistoryShould` runs the same lifecycle against **real private MongoDB and real NitriteDB**, with no Docker: ordinary update, replacement IDs/links, UTC millisecond times, unchanged old update time/data, current lists, both history entry points, stale 409 and whole-chain delete. Policy/resource/MCP tests cover malformed/oversized/known-schema input, reserved old/new types and protected metadata. Store tests cover conflicting deletion with no unconditional/partial delete. The packaged harness also made a REST replacement followed by an MCP replacement and retained all three IDs. `release/hub-1.log` shows REST UPDATE then CREATE audits. |
| rollback | The packaged harness restarted in read-only mode, then with authentication enabled, then with both routed extensions disabled against the same disposable Nitrite database. Routes/tools/commands disappeared, built-ins remained, a superseded record and the complete history were still readable, and the SPA was served. See `release-check-final.log` and `release/hub-4.log`. Legacy-link and overlay behavior after failed/empty discovery is verified separately in DOM tests. |

### Java reproduction command

```sh
./mvnw -B -ntp -pl calm-hub -am -Pserver-only \
  -Dquarkus.http.test-port=0 -Dquarkus.mongodb.devservices.enabled=false \
  -Dhistory.mongod="$PWD/../toolchain/mongod" -Dextension.cli="$PWD/cli/dist/index.js" \
  -Dsurefire.failIfNoSpecifiedTests=false \
  '-Dtest=TestExtension*,TestDecorator*,TestLimitedBodySubscriberShould,TestNitriteDecorator*,TestMongoDecorator*,TestReadOnly*,TestLocationSegment*,TestAudit*,TestMongoAuditLogStoreShould,TestNitriteAuditLogStoreShould,TestNitriteArchitectureStoreShould,TestNitritePatternStoreShould' test
```

The package command was `./mvnw -B -ntp -pl calm-hub -am -Pserver-only -Dquarkus.profile=proxy-auth -DskipTests clean package`, after the explicit UI/schema steps. Package-time tests were skipped deliberately; the test command above ran separately. Lint passed for CLI (`cli-lint.log`) and UI (`ui-lint-final.log`, zero errors, 11 fast-refresh warnings). `git diff --check` passed.

## Failed attempts and corrections

- Early Java fixture/configuration and mock setup attempts failed (`framework-*.log`, `java-test*.log`). The fixture now has a dedicated test profile. The tool-list test was corrected to follow pagination. Oversized legacy test inputs now exceed the specified 1 MiB limit instead of the former 100 kB limit. Final Java checks pass.
- A malformed legacy deployment crashed its old panel (`ui-test-3.log`). A contribution boundary now isolates that failure while generic records stay readable; the regression test passes.
- One UI run overlapped a dependency rebuild and lost `calm-models/diff` (`ui-test-4.log`). The first full workspace run also lacked the diagram build needed by Docusaurus and VS Code (`regression-all-js.log`). Serial dependency builds and the final complete workspace run resolve these failures.
- The first production copy failed because `rsync` was unavailable (`release-build.log`). The production script now uses Node's recursive copy; final clean packaging passes.
- A new negative HTTP test found automatic HEAD-to-GET forwarding (200 instead of 405, `head-before.log`). Explicit HEAD/OPTIONS handling now uses the declared-method matcher; the same refusal scenario and full selected Java suite pass.
- The optional standalone UI TypeScript check failed on existing test/import typing issues (`ui-typecheck.log`); no clean independent baseline typecheck was captured. It is **not** reported as passing. The prescribed Vite production build, lint and tests pass.

## Deviations and remaining verification gaps

- Release checks use supplied dependencies/toolchains, clean generated build outputs and an offline CLI install; they do not demonstrate an uncached online dependency installation. No live external Hub or identity provider was used.
- Browser evidence is React DOM/service testing plus a packaged SPA smoke test, not an interactive browser recording or visual desktop/mobile inspection. The release tracker is exercised across slots in DOM tests, not end-to-end through a browser and the packaged provider together.
- Native-image/container builds, the entire Java suite and every possible invalid startup configuration/protocol combination were not run. Runtime/native resource inclusion is configured; JVM jar inclusion is observed. The transport timeout is implemented but a real delayed-provider 504 was not separately measured.
- RS256 is the supported permitted signing choice. Schemas are bundled and validated locally; unknown decorator schemas are preserved without network resolution. The new Maven JSON Schema validator dependency is pinned in `calm-hub/pom.xml`; this accepted source tree has no `DEPENDENCIES.md` to consult.
- Disposable fixture stores and test logs are retained beside `src` for review. The release fixture deletes its generated private key on exit. All implementation changes remain local in `src`; the operator must install manifests and configure real backend URLs/keys outside this experiment.
