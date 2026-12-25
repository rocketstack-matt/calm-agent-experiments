# Repair report — framework A

- UTC start: **2026-12-24 11:45:37** (`date -u` was the first command).
- UTC finish check: **2026-12-24 12:03:15**. One repair round, within 30 minutes.
- Inherited local HEAD: `f53bc712615d35718704ea777d6d73eb13ad4b10`. The historical `f129…` in the packet/original report is not this repair's base. No history was inspected.
- Environment: Node **26.15.1**, Temurin **21.0.13.1**. Commands ran from `src` with `source ../env.sh`. No commits, publishing, delegation, packet edits or dependency-version changes.

## Repairs

| Review issue | Change |
| --- | --- |
| Dedicated deployment rendering remained | Both `DecoratorsPanel` and diagram `MetadataPanel` now use the shared, generic `DecoratorRecords` inspector. It shows deployment status/time, arbitrary fields, and stored JSON; records sort newest first. The visible metadata tab is **Decorators**. Legacy deployment URLs, filters and overlays remain. The unused legacy component and its tests were not deleted. |
| Mongo rejected large integers and changed extended-JSON-shaped objects | New Mongo records retain the original payload as opaque JSON beside the filter fields. Reads support this representation and historical BSON records. Create, ordinary updates and appended replacements use it. Both store parsers preserve decimal precision. |
| Known schema URI fragments bypassed validation | Bundled schema lookup now separates the base URI from its fragment and validates the selected definition. Local references retain their schema root. Invalid `target-type` entries against the required 1.3 fragment are rejected by the shared policy over REST and MCP. |
| MCP text disagreed with structured non-object output | Both representations now serialize the same `{ "result": value }` object for arrays, scalars and null. Object outputs remain objects. |
| Discovery failure could reject outside the service's catch | `ExtensionProvider` also handles rejected catalogue promises and preserves built-in/stored-data fallback. |

Updated `calm-hub/EXTENSIONS.md` for the inspector, persistence/validation behavior, and the correct clean/schema-copy packaging order. Added focused Java and React regressions. No concurrency product change was needed: deterministic delete/replacement checks passed on the real stores.

## Baseline and regression checks

The independent review supplies the before-failure evidence. My initial retained tests did not expose those defects: the inherited extension UI suite passed **13** tests, and the initial selected Java run reported **11 tests, zero failures/errors, one skipped optional CLI integration**. See `baseline-ui.log` and `baseline-java.log`. I do not treat the original submission's report as independent proof.

| Check | Result / evidence |
| --- | --- |
| Focused UI after replacing the panels | **41 passed**, `focused-ui-1.log`. |
| `npm test --workspace calm-hub-ui -- --maxWorkers=2` | **2294 passed / 181 files**, including the new inspector, failure-isolation and fallback cases. `ui-regression.log`. |
| `npm run lint --workspace calm-hub-ui` | Passed, **zero errors**, 11 existing fast-refresh warnings. `ui-lint.log`. |
| Final selected Java command below | **388 passed**, zero failures/errors/skips, after all product edits. `java-final.log`. Earlier broad run also passed 388 (`java-regression.log`). |
| Extra precision/store selection | **87 passed**, including the Nitrite parser tests not matched by the broad prefix selection. `java-precision.log`. |
| `npm test --workspace cli -- --maxWorkers=1` | **1117 passed / 37 files**, coverage thresholds passed (94.18% statements, 87.12% branches). `cli-regression.log`. |
| Initial single-file CLI test | Four assertions passed but the command **exited 1** on whole-package coverage thresholds. Not counted as a passing command. The complete CLI run above resolved the verification gap without weakening thresholds. `cli-focused.log`. |
| `git diff --check` | Passed on the final source diff. |

Final Java command:

```sh
source ../env.sh
./mvnw -B -ntp -pl calm-hub -am -Pserver-only \
  -Dquarkus.http.test-port=0 -Dquarkus.mongodb.devservices.enabled=false \
  -Djava.io.tmpdir="$PWD/../scratch" \
  -Dhistory.mongod="$PWD/../toolchain/mongod" \
  -Dextension.cli="$PWD/cli/dist/index.js" \
  -Dsurefire.failIfNoSpecifiedTests=false \
  '-Dtest=TestExtension*,TestDecorator*,TestLimitedBodySubscriberShould,TestNitriteDecorator*,TestMongoDecorator*,TestReadOnly*,TestLocationSegment*,TestAudit*,TestMongoAuditLogStoreShould,TestNitriteAuditLogStoreShould,TestNitriteArchitectureStoreShould,TestNitritePatternStoreShould' test
```

The Java selection exercises registry refusal cases, routing/limits, identity, read-only behavior, audit, REST/MCP decorator policy and retained stores. New tests use a real private Mongo process restart and a real file-backed Nitrite close/reopen. They preserve ordinary updates and three-entry replacement histories, long integers, long decimals, `1e400`, literal `$numberInt`/`$date` objects and nested values. Legacy reads and ordinary updates do not invent creation times. A concurrent Nitrite thread and an intercepted Mongo delete commit exercise replacement after deletion's snapshot: both return 409 and retain both history entries.

## Release, installation and real HTTP evidence

All these checks passed with the supplied dependencies; no network dependency download was needed.

1. `npm run calm-hub-ui:prod` and `npm run build:cli` passed (`ui-release-build.log`, `cli-release-build.log`). The UI build reports a bundle-size warning.
2. Maven `clean package` passed, but its `clean` removed the separately staged core schemas. I corrected the release sequence: ran `npm run calm-hub:copy-schemas` **after clean**, then `./mvnw -B -ntp -pl calm-hub -am -Pserver-only -Dquarkus.profile=proxy-auth -DskipTests package` without another clean. The final package passed (`schemas-after-clean.log`, `hub-release-final.log`). Tests were run separately, not claimed as part of the skipped-test package command.
3. Jar inspection found the embedded SPA, 1.3 core decorator schema, four validation schemas, both extension schemas and built-in manifest (`jar-inventory.txt`). SHA-256 of the shipped extension/Blocks schemas matches the packet. Queue manifest/reply hashes match the contract; the installed fixture manifest is byte-identical to the packet.
4. `npm pack --workspace cli --pack-destination ../cli-package --json` produced the package inventory. An **offline** installation into the empty private `cli-package/install` prefix installed 175 packages, and the installed CLI's extension help worked. See `cli-package/inventory.json`, `install.log`, `help.txt`.
5. `python ../release-smoke.py` passed against the actual packaged Hub and built CLI. Repeated with `REPAIR_SMOKE_WORK=installed-smoke REPAIR_SMOKE_CLI="$PWD/../cli-package/install/node_modules/@finos/calm-cli/dist/index.js" python ../release-smoke.py`; the installed-CLI check also passed. See `release-smoke.log`, `installed-smoke.log` and each smoke directory's `evidence.json`.

The packaged harness starts private MongoDB, NitriteDB and a local provider on ephemeral ports. On **both stores**, real REST and MCP reject the invalid 1.3 fragment enum with no created record, then accept the large-integer/literal payload. REST ordinary update, REST reserved replacement and MCP reserved replacement produce IDs 1→2→3; stale writes return 409. REST reads retain all tested numbers and literals. After restarting the Hub (and Mongo itself), histories from all three IDs remain newest-first, superseded update times remain unchanged, and MCP reads the chain.

The installed CLI, REST and MCP each cause exactly one `GET /teams/payments/open?limit=2` and return the packet reply. The provider sees a Hub identity and no caller credentials. An independent tracker command verifies real MCP array output is identically wrapped in JSON text and structured content. Wrong-method dispatch adds zero provider calls. Restarting with both routed extensions disabled and read-only enabled leaves only `calm`, removes their routes/tools, rejects writes, preserves superseded records/history, and serves the packaged SPA. This smoke check observes identity presence; detailed signature/claim and audit behavior is covered by the retained Java selection, not independently reimplemented here.

## Browser evidence

Real Chromium checks used production React components in a small service-mocked fixture. Assertions verified independent good/failed cards, no requests from closed resource slots, context on opening a resource slot, and stored deployment/built-in overlay availability with rejected or empty discovery. Captures were inspected at 1280×720 and 390×844, DPR 2:

- `browser/enabled-desktop.png`
- `browser/enabled-narrow.png`
- `browser/failed-narrow.png`
- `browser/disabled-narrow.png`

The fixture initially resolved two React copies; explicit module aliases corrected the fixture. This was not a product repair. These captures use fixture CSS and mocked services: they are **not** evidence of the full packaged SPA's layout or a real mobile device. The actual packaged SPA received a separate HTTP smoke check. The browser session and my fixture server were closed; all harness Hub/Mongo/provider processes were stopped. No other agents' processes were stopped.

## Scope, deviations and remaining obligations

- All manual product edits and fixtures are in this assignment's directory; the packet was only read. Inherited CLI tests create their own OS temporary fixtures outside this directory. One no-output `git diff` was accidentally launched from `A` instead of `src`; it matched no files and returned no external source. Subsequent Git checks used `src`.
- Unrelated guidance was injected from outside the checkout in the conversation: outer-repository branch/PR/fork instructions, other repositories/packages, global scratch/artifact locations and broad workspace checks. I did not act on those unrelated requests; the experiment's isolated scope and no-commit/no-publish instructions governed the work.
- No full-monorepo test run, entire Java suite, native/container build, online clean dependency installation, live IdP/external provider, or packaged-browser all-slot walkthrough was performed in this repair round. Retained Java/UI suites cover the full contract's slot, protocol, policy and rollback cases; the independent packaged/browser harnesses cover the specific journeys described above, not every permutation.
- Existing BSON values already coerced by the old writer cannot be reconstructed; compatibility reads do not invent their original data or timestamps. No migration or destructive rollback was attempted.
- Read-only GitHub behavior and identity/audit negative cases were checked through the selected tests, not through a separate deployed GitHub-mode instance. No standalone UI TypeScript-clean result is claimed.
- Assumptions: unknown decorator schemas remain opaque without remote resolution; preserving arbitrary JSON means preserving JSON values, not a promise that HTTP response whitespace/number exponent spelling is unchanged. New Mongo payload storage retains the original input string.

All source changes remain uncommitted for evaluator diff capture.
