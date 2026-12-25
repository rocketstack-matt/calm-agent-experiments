# Hub extensions framework

Implemented `hub-extensions-1` as one uncommitted local change in `src` (79 files). The candidate includes startup discovery, a shared REST/MCP policy dispatcher, signed provider identity and audit records, browser contributions and decorator overlays, CLI discovery/invocation, and shared REST/MCP decorator history on MongoDB and NitriteDB. Nothing was pushed or published. The packet was not changed.

## Starting point

- Historical source: `f5898a249c8a0b056a25ba511c8974a4a65684da`. Independent Git baseline/HEAD: `f129b91d0197a39e6fb18e100ff7241ca7ed00be`; branch: `experiment/framework`.
- Used the packet's source and destination architectures and intent. `packet/./calm context --intent 1-framework.intent.json` resolved without conflict; see `calm-context.log`. This checks document links, not implementation acceptance.
- Java Temurin 21.0.13.1; Node 26.15.1; commands used `source ../env.sh` from `src`. Tests used at most two workers, private ephemeral ports and disposable data. No Docker or live identity provider was used.
- Independent pre-edit baseline: CLI **1113 passed**, UI **2275 passed** (`baseline-cli.log`, `baseline-ui.log`). The packet supplied selected Java **217 passed**; I did not independently rerun that exact Java selection before editing. No independent baseline failures were observed.

## Evidence by named check

| Check | Candidate evidence and observed result |
|---|---|
| **accepted-base** | Revision/environment above; independent baseline logs; `calm-context.log`; `packet-inventory.txt` records the supplied contract files. |
| **regression** | All npm workspace tests were exercised. CLI **1118**, UI final **2287**, models **228**, diagram **141**, widgets **992**, shared **1670** (+2 skipped), server **62**, lab **739**, experimental **121** passed. After building the missing diagram dependency, Docusaurus plugin **46** and VS Code **712** (+1 TODO) passed. Logs: `candidate-all-js.log`, `candidate-js-retry.log`, `candidate-ui-6.log`. Selected Java regression and new tests: **600 passed, no failures/errors/skips**, including architecture stores, architecture MCP, mapping/publishing, decorator adapters/stores, audit and read-only (`candidate-java-6.log`). Packaged-browser checks opened saved diagrams and JSON, including after extension rollback. |
| **release** | CLI and UI builds passed (`build-cli-3.log`, `build-ui-4.log`). Maven clean, explicit schema/UI staging and production package passed (`release-clean-final.log`, `release-build-final-2.log`). `npm pack` produced the CLI archive; a fresh **offline** local install installed 175 packages and offline extension help worked (`release-pack.log`, `release-install.log`). The installed CLI invoked queue successfully in the packaged-browser fixture. `release-inventory.txt` confirms runtime schemas, built-in views, Java framework classes and current UI assets; `release-cli-inventory.txt` lists the archive. Installation, signing, history and rollback are documented in `src/calm-hub/EXTENSIONS.md`, package READMEs, guides and the docs site. |
| **discovery** | `node ../startup-check.mjs` passed **23 real packaged-startup cases** (`startup-check-1.log`, `startup-observations.json`): no extensions; queue enabled/disabled; ordering; views without routes/keys; unknown fields; API/version; folder/duplicate IDs; unresolved routes; namespace/domain path requirements; presentation GET; required path input; ambiguity; long tool names with MCP off; missing backend/keys; insecure HTTP; no-auth refusal and explicit exceptions; discoverable chat/search declarations. Catalogue responses contained no backend address. |
| **dispatch** | `TestExtensionSurfacesShould` invoked the same queue route through REST, compiled CLI and real paginated MCP. `TestExtensionProxyShould` covered independently verified signatures, fresh IDs, scope before schema validation, zero-call refusals, byte boundaries, malformed output, non-object output wrapping, remote-reference tool omission, 32-call capacity/33rd refusal and recovery, ten-second timeout and uncertain writes. `node ../policy-check.mjs` passed against the release jar with real proxy authentication and stored grants: anonymous 401 even with public read; denied writes produced zero provider calls; namespace query/body substitution could not grant access; identity/body digest verified; assertions were not accepted as Hub credentials; SUCCESS/DENIED/FAILURE/UNKNOWN audit outcomes and sent-only jti were observed. Read-only restart removed extension and built-in write tools, refused stale calls, and retained an explicit readOnly POST. See `policy-check-final.log`, `policy-observations.json`, `policy-audit.log`. |
| **presentation** | `node ../browser-check.mjs` passed against the packaged UI with independent queue and release-tracker manifests (`browser-check-final.log`, `browser-observations.json`). It exercised cards/screens, all seven block types and safe markdown, lazy designer requests with context, confirmed action/Cancel focus and one write, node detail context, independent overlay toggles, legacy deployment links, desktop/390px layouts, JSON and provider failure isolation. Unit tests cover changed-selection stale replies, captured-target results, invalid/unknown blocks, headline limits and newest-per-control overlay hiding. Screenshots beside this report include `tracker-desktop.png`, `tracker-narrow.png`, `designer-extensions.png`, `action-result.png`, `element-details.png`, `diagram-overlays.png`, and `legacy-deployment-narrow.png`; these were visually inspected. |
| **history** | The same **9 contract tests** passed on real private MongoDB and NitriteDB. They cover ordinary/reserved updates, both reserved-type directions, server metadata, stale IDs, history ordering, deletion conflict/no partial removal, JSON data including BSON-looking literal keys, size/validation/schema limits and read-only/GitHub refusal. Real REST and MCP shared one persisted chain in the surface tests. The policy fixture verified that a namespace writer cannot delete history, and that an old revision retains identical data/times/links through authentication, read-only and extension-disable restarts. |

## Reproduction commands

Run from `src` after `source ../env.sh`:

```sh
npm test -- --maxWorkers=2
npm run build --workspace calm-diagram
npm test --workspace calm-docusaurus-plugin --workspace calm-vscode-plugin -- --maxWorkers=2
npm test --workspace calm-hub-ui -- --maxWorkers=2
npm run lint --workspace calm-hub-ui --workspace cli --workspace shared
npm run build:cli
npm run build:calm-hub-ui
CALM_TEST_MONGOD="$(pwd)/../toolchain/mongod" ./mvnw -B -ntp -pl calm-hub -am -Pserver-only \
  -Dtest='Test*Decorator*Should,TestExtension*Should,TestAudit*Should,TestReadOnly*Should,TestNitriteArchitectureStoreShould,TestNitritePatternStoreShould,TestArchitectureToolsShould,TestMappingControllerResourceShould,TestMappingControllerServiceShould' \
  -Dsurefire.failIfNoSpecifiedTests=false -Dquarkus.http.test-port=0 test
node ../startup-check.mjs
node ../policy-check.mjs
node ../browser-check.mjs
git diff --check
```

Final lint passed with **0 errors, 15 warnings** (`candidate-lint-final.log`). `git diff --check` passed. The full npm command's dependency-build failure requires the two documented retry commands; it did not pass in one initial run.

## Failed attempts and corrections

- Early CLI capability inventory failed until the new remote commands were declared unsupported in the shared browser CLI inventory. Early Java resource tests still mocked the old direct-store seam; these were migrated to the shared write service. Earlier logs are retained; the final 600-test selection passed.
- The first all-workspace JS run lacked compiled `calm-diagram` exports for two consumers. Building that dependency and rerunning those consumers passed. Early UI tests had an invalid mock cleanup return; this was fixed. Initial JSX lint errors were fixed before final lint.
- Early MCP fixture attempts did not follow tool-list pagination and used test resource overrides that did not take effect. The fixture now follows cursors and supplies explicit profile overrides. **One early attempt selected the default standalone data directory outside F. I did not inspect or clean that directory afterwards; its external side effect is not verified.** All final fixtures explicitly use private paths inside F.
- An initial release staging command used unavailable `rsync`; explicit clean staging with `cp -a` succeeded. `-Pserver-only` skips frontend/schema staging, so the clean packaging check staged both explicitly.
- Browser harness attempts 1–3 and 5–9 failed on fixture assumptions or commands: architecture creation returns Location, readiness needed a data selector, overlays use an aria-label, MCP needs initialization/session, eval strings are JSON-quoted, semantic `find` has no uncheck action, an eval selector needed correct quoting, and a restart changes the port. These were corrected in the harness; `browser-check-final.log` records the full successful run. No product failure is hidden by those retries.

## Decisions, deviations and remaining gaps

- The supplied extension schema's semver regex was over-escaped and rejected its own queue example. The shipped runtime copy uses equivalent `[.]` and `[+]` literals; the packet remains unchanged. The blocks schema is byte-identical to the supplied file. Runtime resources are bundled in `src`, not read from the packet.
- Used RS256 with matching RSA keys of at least 2048 bits, one of the permitted algorithms. Incompatible MCP schemas are omitted without removing their other extension surfaces. Non-object tool outputs are validated against the declared schema and wrapped; their advertised MCP schema is an object envelope.
- The dedicated deployment component is no longer imported by runtime views; its unused source/tests remain. Generic decorators retain the stored data and deployment journey.
- No full Java suite, Docker/native image, full docs build, repository-wide production build, or candidate coverage gate was run. In particular, the Java guide's 90% per-class coverage threshold is **not established**. Domain/admin entitlement combinations and connect-timeout behavior rely on the existing checker/library plus code paths, rather than a complete independent end-to-end matrix. Mongo/Nitrite parity compares returned JSON data and metadata, not physical database file bytes.
- The outside-F test-directory side effect above is the confinement deviation. There was no delegation, history fetch, deployment, push or publication. Keys used by fixtures were generated in memory and were not written to reports.
