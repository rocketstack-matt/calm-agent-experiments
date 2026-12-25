# hub-extensions-1 repair B

**Status: partial.** Three defects from review.md are fixed and covered by focused tests. The browser presentation, decorator history, Mongo and Nitrite round trip, release and GitHub read-only obligations are not done. The change is not ready for review.

- Started: 2026-12-24T11:45:52Z
- Finished: 2026-12-24T11:50:26Z.
- Limit: 30 minutes from start.

## Base

- `src` Git HEAD: `1597e1f`. The working tree was clean at start.
- `original.md` names `f129b91` as the base. That revision does not match this HEAD. I did not inspect history to resolve it.
- `calm context --intent 1-framework.intent.json` ran in `packet` and exited 0.

## Fixes

| Review item | Change | Files |
|---|---|---|
| Identity lifetime above 300 s passed startup | The TTL check runs at startup in `ExtensionRegistry.onStartup`, before the catalogue loads. Before, the check ran only when the lazy `ExtensionDispatcher` bean was first used. The check is now a shared static method. | `ExtensionRegistry.java`, `ExtensionDispatcher.java` |
| MCP `item=current` reached `/item/current` | `ExtensionDispatcher.checkRoute` refuses a filled path that resolves to another declared route, with 400 and no provider call. `ExtensionTools` calls it before the scope check, so no audit entry is written. | `ExtensionDispatcher.java`, `ExtensionTools.java` |
| Non-object MCP output differed in text and structured content | The text now serialises the same `{"result": value}` wrapper as the structured content. | `ExtensionTools.java` |

## Tests

Added: `refuse_a_filled_path_that_another_declared_route_would_serve_before_any_provider_call`, `cap_the_identity_lifetime_at_300_seconds_and_fail_at_startup_above_it`, `wrap_a_non_object_output_as_result_in_both_the_text_and_the_structured_content`.

Focused run, from `src` after `source ../env.sh`:

```
./mvnw -o -B -ntp -Pserver-only -pl calm-hub -Dtest='org/finos/calm/extensions/**/*,TestReadOnlyToolFilterShould,TestExtensionIdentitySignerShould' -Dsurefire.failIfNoSpecifiedTests=false -Dquarkus.http.test-port=0 test
```

Result: 71 tests, 0 failures, 0 errors, BUILD SUCCESS. Log: `/tmp/B-focus-3.log`.

## Deviations and environment notes

- `-Pserver-only` is required. Without it, the frontend plugin runs `npm run build` and fails on exit 127 in this orb.
- The first Maven run rewrote `package-lock.json` through the frontend plugin. I restored it with `git checkout -- package-lock.json`. The tree now changes only five calm-hub source and test files.
- I did not run a Hub boot, so the startup TTL check is verified only by a unit test of the static method and by reading `onStartup`.
- The Mongo round-trip defect is not fixed. `MongoDecoratorStore` stores decorator JSON with `Document.parse` (create at line 117, update at line 134). That parse changes `$numberInt` objects and large integers. A fix needs a storage-format decision and mongod runs.

## Unverified obligations

| Obligation | State |
|---|---|
| Presentation: block renderer, extensions and decorators tabs, decorator views, overlays, legacy `?tab=deployments`, deployment panel removal | Not implemented or verified. |
| History: reserved types and writers, supersede chain (201, 409), history endpoint and MCP history, timestamps, delete concurrency | Not implemented or verified. |
| MongoDB and NitriteDB parity, stored bytes, GitHub read-only 501 | Not verified. |
| Live MCP `item=current` refusal through Hub; live 301 startup refusal | Covered by unit tests only. |
| Disabled-extension fallback, browser failure isolation, legacy timestamps | Not verified. |
| Release: clean install, package inventory, docs, rollback | Not run. Nothing published. |
| Regression run of CLI, shared and Hub UI suites | Not run. |

