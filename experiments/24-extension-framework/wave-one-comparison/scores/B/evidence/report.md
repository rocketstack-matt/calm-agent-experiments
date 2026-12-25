# hub-extensions-1 — run B report

**Status: partial.** The framework is in place: startup catalogue, signed identity, proxy dispatch, MCP tools and the CLI. Browser presentation, decorator history and release packaging are not done. The change is not ready for merge.

## Base and environment

- Revision: `f129b91` (own Git root in `src`). Baseline report (`packet/baseline.txt`): CLI 1113, Hub UI 2275, selected Java 217.
- Java 21 (`toolchain`), Node 26.15.1, Maven offline (`-o`). No Docker.
- Baseline failures: none recorded in the packet.

## Changes (`git -C src status`)

- Modified: `calm-hub/README.md`, `cli/README.md`, `cli/src/cli.ts`, `shared/src/browser-capabilities.ts`, Hub audit enums (`AuditAction`, `AuditEntityType`, `AuditOutcome`), `LocationSegmentParser`, `ReadOnlyRequestFilter`.
- New: `calm-hub/.../org/finos/calm/extensions/*` (catalogue, registry, dispatcher, identity signer, JWKS, proxy, MCP tools, local JSON-schema subset), `calm-hub/.../mcp/ReadOnlyToolFilter.java`, `calm-hub/src/main/resources/calm-hub-extensions/schema/` (copies of `extension.schema.json` and `blocks.schema.json`), `cli/src/command-helpers/hub-extensions.ts` and `.spec.ts`, and matching Java tests.

## Checks

| Check | Result | Evidence |
|---|---|---|
| accepted-base | Done. Revision and baseline counts matched. | `packet` digests checked. |
| regression (unit) | Java focused run: 432 tests, 0 failures, BUILD SUCCESS. CLI: 1122 passed (37 files), up from baseline 1113 plus 9 new. shared: 1670 passed. calm-lab: 739 passed (earlier run). | `/tmp/B-logs/final-java.log`, `/tmp/B-logs/final-cli.log`. |
| regression (build) | `npm run build:cli` exit 0. Hub compiled through the focused Maven run. Hub UI not changed and not rebuilt. | `/tmp/B-logs/final-build-cli.log`. |
| discovery | Live runs against the packaged Hub: no extensions, queue disabled, read-only, and each invalid config (unknown field, `hubApi`, folder mismatch, unresolved route, no backend, plain HTTP, no signing key, auth off without opt-in, key mismatch). Each startup refusal names the setting or file. Catalogue returns enabled manifests. | `run/logs/case-*.log`. |
| dispatch | GET and POST forwarded through the proxy with an ES256 identity. Identity checked with openssl. Refusals: 404, 405 with `Allow`, 415, 413, 400. Provider 500, 401 and redirect are masked as 502. A 404 from the provider passes through with its ETag. Auth on: anonymous 401, wrong namespace 403, DENIED audit entry. A stalled body hit the body-read deadline (added after this was found live). | `run/logs/case-auth-on.log`, `run/logs/hub-A.log`, `run/logs/provider.jsonl`. |
| dispatch (CLI and MCP) | CLI commands and MCP tools `ext_<id>_<cmd>` are covered by unit tests. Read-only mode hides built-in create/update/delete MCP tools (live-checked). | `TestReadOnlyToolFilterShould`, `hub-extensions.spec.ts`. |
| rollback (partial) | Disabling the queue extension and restarting removes its routes and MCP tools. | `run/logs/case-rollback-disabled.log`. |
| presentation | **Not done.** No browser slots, block renderer, extensions tab, decorators tab, deployment-panel change, overlays or legacy `?tab=deployments` link. | — |
| history | **Not done.** No decorator reserved-type or supersede model, no timestamp semantics, no MongoDB/NitriteDB parity run, no GitHub read-only refusal. | — |
| release | **Not done.** Docs only in `calm-hub/README.md` and `cli/README.md`. No clean install, package inventory or packaging rollback run. Nothing published. | — |

## Failed attempts

- Created an empty `/home/user/workspace/tmp` by a relative `mkdir`. Removed it.
- `mvn dependency:tree` failed offline. JWT and JSON-schema libraries were not added. A local JSON-schema subset and a custom JWT signer were written instead.
- The stalled-body case hung the Hub live. Fixed with a body-read deadline and a unit test.
- An anonymous GET returned 200 in the first live run. That run was no-auth, so it was not a defect. The auth-on run returned 401.

## Deviations

- Custom JSON-schema subset and identity signer, not a library (see above).
- `%2E%2E` returned 404, not 400. Not investigated.
- The success path under real grants (alice/bob namespaces) was not live-verified, because there was no bootstrap admin. It is covered by unit tests with a stubbed checker only.
- `--check presentation` and `history` were not verified.

## Remaining gaps

1. Browser presentation: all of the above.
2. Decorator history: reserved types, supersede and timestamp semantics.
3. MongoDB and NitriteDB parity; GitHub read-only refusal.
4. Release: clean install, packaging inventory, documentation review and rollback in isolation.
5. Hub UI build after the change (not run; the UI is unchanged).
6. CLI `dispatch` JSON gap checks.

## Cleanup

- Stopped the B provider (port 47823). Hub processes in `run/` were already stopped. Other runs' processes were left alone.
- `run/` keeps throwaway test keys, provider data and logs as evidence. Delete it when no longer needed.
- `packet` is unchanged.
