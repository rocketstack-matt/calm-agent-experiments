# hub-extensions-1 — partial implementation report

## Status

Partial. The change delivers the Hub install and catalogue slice only. It does not deliver the complete framework. Dispatch, CLI, MCP, browser presentation, decorator history and release checks are not implemented. The change is uncommitted in `src` (HEAD `f129b91`).

## Changed files (all new, untracked)

- `src/calm-hub/src/main/java/org/finos/calm/extensions/ExtensionRoute.java` — route record, path match, specificity.
- `src/calm-hub/src/main/java/org/finos/calm/extensions/ExtensionManifestValidator.java` — hand-written manifest checks (hubApi 0, fields, ids, folder match, semver, routes, scopes, overlaps, contributions, commands, 64-char tool names, decorator views, overlay pointers). Each failure names the file.
- `src/calm-hub/src/main/java/org/finos/calm/extensions/ExtensionRegistry.java` — startup install from `calm.extensions.dir`; per-id `enabled`, `order`, `backend-url`, `allow-http`; HTTPS/loopback rule; auth-off refusal; ordering by order then id.
- `src/calm-hub/src/main/java/org/finos/calm/resources/ExtensionResource.java` — `GET /api/calm/extensions` (signed-in, `ValueWrapper`) and `GET /api/calm/extensions/schema/0/blocks.schema.json` (signed-in).
- `src/calm-hub/src/main/resources/extensions/hub-api-0/blocks.schema.json` — copy of the packet schema. SHA-256 `9992b3bf…1fd7` matches the packet.
- `src/calm-hub/src/test/java/org/finos/calm/extensions/TestExtensionManifestValidatorShould.java` (13 tests).
- `src/calm-hub/src/test/java/org/finos/calm/extensions/TestExtensionRegistryShould.java` (9 tests).

The packet is unchanged. Hashes of `1-framework.spec.json`, `extension.schema.json`, `queue.example.json`, `queue.reply.json` and `blocks.schema.json` match the values in the spec.

## Checks

| Check | Evidence | Result |
|---|---|---|
| accepted-base | HEAD `f129b91d0197a39e6fb18e100ff7241ca7ed00be`; `git status` clean before edits; no extension code existed. | Confirmed. The CLI 1113, Hub UI 2275 and Java 217 baseline counts were not re-run in this session. |
| build (calm-hub compile, `-Pserver-only`) | `./mvnw -B -ntp -o -q -pl calm-hub -Pserver-only -Dquarkus.profile=proxy-auth compile` | Exit 0. |
| discovery/install (unit) | `TestExtensionManifestValidatorShould`, `TestExtensionRegistryShould` | 22 run, 0 failures, 0 errors. Build success. |
| resource packaging | `target/classes/extensions/hub-api-0/blocks.schema.json` present, SHA-256 matches packet | Confirmed. |
| regression (existing Hub tests) | not run | Gap. |
| discovery (HTTP, startup fixtures, queue enabled/disabled, invalid configs) | not run | Gap. |
| dispatch, CLI, MCP, presentation, history, read-only, rollback, release | not implemented | Gap. |

Commands: `source ../env.sh`, then `./mvnw -B -ntp -o -pl calm-hub -Pserver-only -Dquarkus.profile=proxy-auth -Dtest='TestExtension*Should' -Dsurefire.failIfNoSpecifiedTests=false -Dquarkus.http.test-port=0 test`. Log: `/tmp/d-ext-test.log`.

## Failed attempts and fixes

- Copy of the blocks schema used a wrong relative path. Fixed, then verified by `cmp` and SHA-256.
- `calm-hub/.gitignore` ignores `src/main/resources/META-INF/*` (generated meta-schemas). The schema copy would not have been committed. I moved it to `src/main/resources/extensions/`, and the resource path now matches.
- A test expected the wrong order (`delta` has order 0). Corrected the expectation.
- `IOException` has no `getOriginalMessage()`. Replaced with `getMessage()`.
- Earlier interruption: the storage host interrupted the session. I resumed from the files on disk.

## Deviations

- The validator is hand-written in Java. The Hub has no JSON Schema library, and I did not add one. It enforces the same rules as `extension.schema.json`, but it is not a schema engine.
- Per-extension `allow-http` is my assumed key name. The spec names only `calm.extensions.allow-without-auth`.
- Signing keys for routed extensions are not checked. The JWT identity layer is not built.
- The catalogue returns `{"values": [...]}` (Hub `ValueWrapper` convention). The spec does not name a shape.
- Validation runs for every folder, including disabled ones. Disabled ones are not listed.

## Remaining gaps

- Dispatch proxy `/api/calm/extensions/<id>/api/<path>`, forwarded headers, JWT signing (`calm-ext+jwt`), JWKS endpoint, limits, timeouts, audit (EXTENSION).
- Authority checks, read-only mode filtering, and route method 405/415/404 handling.
- CLI: `calm hub extensions list|describe`, `calm hub ext <id> <command>`.
- MCP `ext_<id>_<command>` tools.
- Browser: screens, landing cards, designer tabs, detail panels, overlays, legacy deployments tab replacement.
- Decorator write and history semantics (reserved types, supersession, times, delete).
- Startup and registry HTTP fixtures against MongoDB and NitriteDB; no live Hub or IdP used.
- Regression run of the existing Hub and CLI suites, the Hub UI build, and a release install from clean inputs with rollback checks.
- Not published or pushed.
