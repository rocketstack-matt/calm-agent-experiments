# Framework repair

- UTC start: **2026-12-24 11:45:41Z** (`date -u`, first command).
- UTC finish: **2026-12-24 12:07:43Z** (22 minutes 2 seconds).
- Inherited local HEAD: `6d461107d30d9170fc9faacc6509c8b16d746c8f`. No history inspection, commits, publication or delegation.
- Read `review.md`, `original.md`, the complete framework specification, examples, schemas, CALM guide, both architectures and intent. Ran `./calm context --intent 1-framework.intent.json` from `packet`; it resolved without conflict (`calm-context.log`). The destination design keeps one registry/proxy/signing boundary and one decorator write service for REST and MCP. Generic decorator views replace the retired deployment panel without removing stored deployment data.

## Repairs

| Review item | Change and evidence |
|---|---|
| Mongo 500 on large integers | Store new `data` values as opaque JSON bytes in BSON binary subtype 0x80; decode on reads and retain support for existing BSON documents. JSON parsing also preserves arbitrary decimal precision in both stores. Tests include `1234567890123456789012345678901234`, nested `{"$numberInt":"003"}`, high-precision fractions, all JSON data shapes, replacement history and a Mongo process restart. A separate test inserts an old BSON record directly, updates it and restarts Mongo. |
| Invalid known schema accepted | Include bundled CALM releases alongside stored core schemas and registered standards. Validate fragments offline. Real REST and MCP reject invalid `target-type` values for the exact CALM 1.3 fragment on create and update, without seeding, and leave state unchanged. The test classpath's old index exposed only 1.0; its index now includes the bundled releases so this regression exercises the real 1.3 schema. |
| MCP representations differed | Serialize the same object/envelope into JSON text and structured content. The non-object-output regression compares both parsed representations. |
| 301-second lifetime accepted | Validate the identity lifetime at startup, including when there are no routed extensions. Unit cases cover -1, 0, 301 refusals and 1, 60, 300 acceptance. The packaged application independently refuses 301 before serving HTTP. |
| Retired deployment code | Delete the unused dedicated panel, its test, its seven helper files and unused panel props. Retain live deployment data types and generic metadata/JSON functionality. Full UI tests and production build pass. |
| Coverage gaps | Add disk-backed Nitrite and real private Mongo restart tests, a latch-controlled concurrent delete/replacement test, legacy timestamp tests, browser-component failure isolation and discovery/disable fallback tests. No additional production defect was found in the inherited timestamp or concurrent-delete behavior. |

`calm-hub/EXTENSIONS.md` documents startup validation, matching MCP envelopes, offline bundled-schema validation and opaque Mongo data storage.

## Independent checks

All build/test commands ran from `src` after `source ../env.sh`, with Java 21 and Node 26.15.1. There were at most two concurrent test workers. Database fixtures used private paths and ephemeral ports. Only processes started by this round were stopped.

| Check | Result / evidence |
|---|---|
| Pre-edit focused Java baseline | **35 passed**, `baseline-focused.log`. The expanded regressions then reproduced the Mongo codec error, mismatched MCP output and invalid startup lifetime (`regressions-before.log`). |
| Selected backend regression | Final **628 passed**, zero failures/errors/skips (`candidate-java-release.log`), covering extensions, decorator resources/adapters/stores, audit, read-only, schemas, architecture MCP/store and mapping/publish paths. This reruns the earlier 625-test selection with the additional data-shape and legacy-BSON tests. |
| Final storage supplement | **29 passed**, including 14 shared Nitrite contract tests and the same 14 plus legacy-BSON compatibility on real Mongo (`candidate-storage-final.log`). Mongo is actually stopped and restarted against the same private data directory. Nitrite is closed and reopened from its file. |
| CLI package suite | **1118 passed**, 37 files. Coverage: statements 94.69%, branches 87.92%, functions 93.37%, lines 95.21% (`candidate-cli-all.log`). |
| UI focused / package suite | Focused **103 passed** in seven files; full package **2276 passed** in 183 files (`candidate-ui-focused-final.log`, `candidate-ui-all.log`). The removed dead-panel tests account for the lower inherited suite count. |
| Builds | `npm run build:cli` and `npm run build:calm-hub-ui` passed (`build-cli.log`, `build-ui.log`). Vite emitted its chunk-size warning. |
| Lint and whitespace | `npm run lint --workspace calm-hub-ui --workspace cli` passed with **0 errors, 15 existing fast-refresh warnings** (`candidate-lint.log`). `git diff --check` passed. |
| Clean backend package | Maven `clean`, explicit schema copy, clean staging of the newly built UI and Maven `package -Pserver-only -DskipTests` passed (`release-clean.log`, `release-schema-stage.log`, `release-package.log`). The server-only profile deliberately skips npm, so schema/UI staging was explicit. `release-inventory.txt` confirms runtime extension schemas, built-in views, CALM 1.3 decorators, application classes and embedded UI. |
| Isolated CLI installation | `npm pack --workspace cli --pack-destination ..`, then a fresh local `npm install --offline --ignore-scripts --package-lock=false --no-audit --no-fund` installed **175 packages**. Offline extension help worked (`release-cli-pack.log`, `release-cli-install.log`, `release-cli-help.log`). No package was published. |
| Packaged runtime/browser | **Passed.** `node ../repair-smoke.mjs` exercises the actual release jar, independent queue/tracker manifests and provider, private Nitrite storage, generated in-memory signing keys and a dedicated Chromium session. It checks no-extension browse/publish, schema refusal, data preservation, REST/freshly-installed-CLI/paginated-MCP queue dispatch, matching MCP representations, safe rendering of all seven block types, provider-card failure isolation, a legacy deployment link, extension disable/restart and discovery failure. Disabled tools disappear; a stale call makes zero provider requests. Superseded records and the complete chain survive rollback. Evidence: `repair-smoke-release.log`, `repair-smoke-results.json` and private runtime browser snapshots. |

### Backend reproduction

```sh
source ../env.sh
export TMPDIR="$(pwd)/../test-tmp"
CALM_TEST_MONGOD="$(pwd)/../toolchain/mongod" ./mvnw -B -ntp -pl calm-hub -am -Pserver-only \
  -Dtest='Test*Decorator*Should,TestExtension*Should,TestAudit*Should,TestReadOnly*Should,TestNitriteArchitectureStoreShould,TestNitritePatternStoreShould,TestArchitectureToolsShould,TestMappingControllerResourceShould,TestMappingControllerServiceShould,TestClasspathCoreSchema*Should' \
  -Dsurefire.failIfNoSpecifiedTests=false -Dquarkus.http.test-port=0 -Djava.io.tmpdir="$TMPDIR" test
npm test --workspace cli -- --maxWorkers=1
npm test --workspace calm-hub-ui -- --maxWorkers=1
node ../repair-smoke.mjs
```

## Failed attempts and scope limits

- An initial focused CLI selection passed its assertions but failed the package-wide coverage gate. The complete CLI package suite then passed the unchanged coverage gate; no thresholds were weakened.
- A new UI test initially returned a mock function from `beforeEach`, which Vitest treated as cleanup. A block-bodied hook fixed the test. The final focused and full suites pass.
- Schema checks initially still accepted invalid data because the existing test resource index shadowed the packaged release index with only 1.0. Assertions exposed that mismatch. After correcting the fixture index, actual bundled 1.3 schemas and both APIs passed. Earlier diagnostic/failure logs remain available.
- The first smoke fixture used a raw architecture document instead of the existing architecture request envelope and received 400. The fixture was corrected, not the API. Chromium initially could not create a Unix socket under the long private temporary path. A short `/proc/<owned-process>/fd/<directory-fd>` alias to the same private directory and a fresh dedicated session fixed that environment issue. An early browser run used a dotted decorator target and checked only navigation; the final fixture uses the canonical hyphenated target and waits for the actual deployment record before and after rollback/discovery failure.
- Manual changes and scratch files stayed inside F; `packet` was not modified. Some existing CLI tests create their own `/tmp/calm-consumer-*` fixtures before TMPDIR was redirected into F. Those test-created paths are a confinement deviation; no external tree was inspected or cleaned. Subsequent fixtures explicitly use private paths in F.
- Outside-checkout global/root `AGENTS.md` guidance was injected into the conversation, including a different repository layout, branch/PR requirements and broad build requirements. Unrelated instructions were ignored in favor of this assignment's confinement, no-commit/no-publication and focused-test limits. Relevant guidance in the inherited checkout was followed.
- No full monorepo suite, complete Java suite, docs build, native image, Docker or live identity-provider matrix was run. The Java 90%-per-class coverage gate is not established. Existing focused security/audit/read-only tests were rerun, but not every entitlement combination or every malformed-manifest case was independently repeated against a packaged authenticated server. Browser component tests cover action capture, focus, duplicate submission, selection races and overlay rules; the packaged smoke does not repeat the complete all-slot interaction and responsive-layout matrix from the inherited report.
- Arbitrary data preservation means JSON values and exact numeric precision, not original whitespace or numeric spelling. Physical database files differ by store. No claim is made that the inherited self-assessment alone proves any obligation.

## Final result

All five reported defects are repaired. The added persistence, legacy timestamp, concurrent deletion and UI failure/fallback regressions pass. Final selected backend tests: **628 passed**; CLI: **1118 passed**; UI: **2276 passed**. Builds, clean packaging, isolated offline installation and packaged runtime/browser rollback checks pass. Remaining verification limits and the test-created temporary-path deviation are listed above. No commit or publication was made.
