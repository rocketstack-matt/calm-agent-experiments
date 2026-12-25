# hub-extensions/1 repair (E)

Start: 2026-12-24 11:46:02 UTC. Finish: 2026-12-24 11:59 UTC.

## Fix

One defect, in decorator number handling (both stores, REST and MCP).

| Before | Now |
|---|---|
| `0.1000000000000000000001` was stored as `0.1` | Kept exactly |
| `1e400` returned 201. Then GET by ID and the namespace values list returned 500 | Kept exactly; reads return 200 |
| MCP did not catch a store's "number too large" error | Returns a tool error |

A decimal stays a double when that loses nothing. MongoDB refuses more than 34 significant digits (400), as it
already did for integers. NitriteDB keeps them. Records that were already stored as infinity are not repaired.

Changed: `DecoratorJson`, `MongoDecoratorStore`, `DecoratorTools`, `calm-hub.md` (one line), tests.

## Regression tests added

- NitriteDB file: exact decimals after reopen; legacy record read, update and replace invent no creation time;
  a replacement during a delete gives a conflict and deletes nothing.
- MongoDB (mocked): legacy record has no times; decimals are written as Decimal128.
- UI: a failed call, wrong `hubApi` or undrawable block fails only its tab. The vacuous catalogue-view test
  (`toHaveTextContent('')`) now asserts that no built-in views remain.

## Checks

| Check | Result |
|---|---|
| `mvnw clean verify -Pserver-only -Dquarkus.http.test-port=0` | 4044 tests, 1 failure, 2 skipped |
| `mvnw verify -DskipTests` on the same coverage data | JaCoCo check met |
| `TestDecoratorToolsShould` (edited after the full run) | 50/50 |
| `vitest run src/extensions src/decorators` | 26/26 |
| `eslint src/extensions` | 0 errors, 2 warnings |

The failure is `TestDomainResourceShould.create_a_domain_with_a_valid_name`: only the port in `Location`
differs from the hard-coded 8081. Another process held 8081, so I did not rerun it there. The file is unchanged.

## Live checks (packaged Hub, private data, loopback; `scratch/`)

- NitriteDB and private `mongod`: the three numbers above; `{"$numberInt":"003"}` and the 34-digit integer
  unchanged; invalid `target-type` refused over REST and MCP; MCP history identical after a restart.
- Chrome, `deployment` view disabled, fake provider: the legacy link still lists the deployment; the diagram has
  no badge or toggle; a failed card loses only its headline; three broken tabs fail beside a good one with an
  unknown-block placeholder; JSON still renders.

## Deviations and unverified

- `-P integration`, native and Docker builds, a real OIDC provider and touch devices: not run.
- Concurrent delete against replacement was forced on NitriteDB only. MongoDB relies on the existing mocked test
  and the atomic filter.
- Full UI, CLI and shared suites not rerun; their product code is unchanged.
- MCP `getDecorator` still prints `data` in Java map form, not JSON. `getDecoratorHistory` returns JSON. Not changed.
- UI was built into `scratch/ui` and served by a small proxy, not packaged into the Hub.

## Outside guidance

The harness injected `/home/user/workspace/repo/AGENTS.md` and `~/.config/amp/AGENTS.md`, both outside this
checkout. I did not rely on either for the change.
