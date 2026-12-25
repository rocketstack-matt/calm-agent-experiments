# hub-extensions/1: report

The framework is in `src` as one uncommitted change: 68 modified or deleted files and 66 new files.
Nothing was committed, pushed or published. `packet` is unchanged.

## What is in the change

| Area | Content |
|---|---|
| Hub | Manifest loading, registry, dispatch, identity tokens and JWKS, audit, MCP tools, read-only mode, built-in `deployment` and `control-evaluation` views |
| Decorators | Validation, reserved writers, replacement and history (REST and MCP), server times, Mongo and Nitrite |
| CLI and shared | `calm hub extensions list` and `describe`, `calm hub ext`, client methods |
| UI | Screens, home cards, Extensions tab, actions, detail panels, Decorators tab, overlays. The deployment panel is removed |
| Docs | `calm-hub/EXTENSIONS.md`, docs site, CLI and Hub READMEs, AGENTS.md files |

## Final checks

| Check | Result |
|---|---|
| Java `verify` after `clean`, `-Pserver-only` | 4039 tests, 1 failure (below). JaCoCo check met |
| Base-report Java suites (base 217 tests) | All nine present, 224 tests, 0 failures |
| Hub UI tests | 2283 passed, 180 files (base 2275) |
| CLI tests | 1129 passed (base 1113) |
| shared tests | 1677 passed, 2 skipped |
| calm-plugins/vscode, calm-docusaurus-plugin | 712 and 46 passed |
| calm-models, calm-widgets, calm-diagram, calm-server, calm-lab | Passed |
| ESLint: CLI, shared, UI | 0 errors. UI has 11 warnings |
| `build:cli`, `build:calm-hub-ui`, `build:docs` | Passed |

The Java failure is `TestDomainResourceShould.create_a_domain_with_a_valid_name`. It expects port
8081, and I run tests with `-Dquarkus.http.test-port=0`. That test file is unchanged.

## Evidence by named check

Scripts and logs are in `scratch/`. They run the packaged Hub against a fake provider.

### accepted-base

- Source: export `f5898a249c8a0b056a25ba511c8974a4a65684da`, Git baseline
  `f129b91d0197a39e6fb18e100ff7241ca7ed00be` (`HEAD` of `src`).
- Environment: Java 21.0.13.1, Node 26.15.1, private `mongod`, no Docker.
- Baseline counts come from the supplied `packet/base-*.json`. I have no record of my own run before
  editing.

### regression

- `e2e-regression.mjs` replays the rows of `base-startup.json` with no external extensions: 9/9.

| Row | Base | This build |
|---|---|---|
| namespace create, private, grants, publish | 201, 204, 201, 201 | Same |
| browse, browse over MCP | document | Same |
| browse refusal | 403 | 403 |
| extension tools over MCP | none | none |
| `GET /api/calm/extensions` | 404 | 200 with the two built-ins (intended) |

- Test suites: see the table above.

### release

- Clean input: a copy of only tracked and non-ignored files, so it equals the diff.
- `npm ci`, `build:cli`, `npm pack`, then install of the tarball into an empty prefix. The installed
  `calm` 1.71.0 shows `hub extensions` and `hub ext`.
- `./mvnw -pl calm-hub -am clean package -DskipTests` (with the UI) passed.
- Inventory: `quarkus-app` (83 MB) has the two built-in manifests, `extension.schema.json`,
  `blocks.schema.json`, two decorator meta-schemas, three decorator standards, the UI,
  `json-schema-validator` 2.0.1 and `jose4j` 0.9.6.
- That jar started in standalone mode: built-ins listed (also by the installed CLI), UI 200, blocks
  schema 200.
- This orb has no `rsync`, which the UI `prod` script needs. I used `scratch/shim/rsync` (`cp -a`) on
  `PATH` for that build only.
- Rollback, `e2e-rollback.mjs`, 18/18: with both routed extensions disabled and a restart, routes
  return 404, CLI commands are refused, MCP tools are gone and no provider call occurs. The
  catalogue, architecture JSON, superseded record and history are unchanged.
- Rollback in the browser: `?tab=deployments` shows the filtered Decorators tab with built-in views
  (`scratch/shots/rollback-legacy.png`).

### discovery

- `e2e-startup.mjs`, 37/37: no extensions, queue enabled and disabled, order, disabled built-in,
  invalid manifests and settings with the offending name, auth off, views without routes.
- `TestExtensionRegistryShould`, 39 tests. No backend address appears in client output.
- Both bundled schemas and the queue fixture have the SHA-256 values that the spec lists.

### dispatch

- `e2e-dispatch.mjs` (`dispatch.log`): all checks passed. It covers routing, authority, identity
  claims and signature, limits, redirects and masking, read-only mode and audit outcomes, with the
  provider calls counted.
- `e2e-cli.mjs`, 23/23: CLI and MCP send the same `GET /teams/payments/open?limit=2`; the CLI prints
  `queue.reply.json`.
- Browser: the designer tab calls the same route with resource context and no `limit`.

### presentation

Checked with the release tracker and queue manifests in Chrome. Screenshots are in `scratch/shots/`.

| Behaviour | Observed | Screenshot |
|---|---|---|
| Home cards | At most three stats; card opens the first screen | `home.png` |
| Blocks | In order; unknown block placeholder; script not run; alt text only | `screen.png` |
| Legacy link | `?tab=deployments` filters to `deployment` | `legacy.png` |
| Overlays | Each toggle works alone; new deployment shown within the 5 s refresh | `arch.png` (before the badge fix), `arch-overlays.png` |
| Node details | Records and detail panel with `selectedElement` | `node-details.png` (before the order fix) |
| Extensions tab | Closed sections send nothing; also on a pattern | `extensions-open.png` |
| Action | Cancel focused; Enter sends nothing; double click sends one POST with query and JSON context | `confirm.png`, `action-done.png` |
| Discovery blocked | JSON, Decorators and Deployment overlay stay | `discovery-failed.png` |
| 390 px width | No horizontal scroll | `mobile-montage.png` |

Failure isolation (wrong `hubApi`, failed call, failed card, undrawable block) and detail panel
refresh on a new selection are covered by unit tests, not in the browser.

### history

- `e2e-history.mjs` (`history.out`), 122/122, same writes on NitriteDB and MongoDB over REST and MCP:
  validation and refusals, reserved writers, replacement, links, times, history, delete, races, audit.
- GitHub mode refusal (501) is covered by a resource test only.

## Failed attempts and fixes

| Problem | Fix |
|---|---|
| **Git ignored the new `META-INF/calm-extensions` and `calm-decorator-schemas` files**, so the diff lacked the built-ins and schemas. Local builds passed | Added exceptions in `calm-hub/.gitignore` |
| Node badges drawn as narrow ovals (the size was a string) | Fixed, with a test |
| Node details listed decorators oldest first | Newest first, with a test |
| CLI browser-capability test failed for the new commands | Added both to the manifest |
| Extension tests with `QuarkusTestResource` did not apply their config | Changed to `ExtensionFixtures` |
| vscode and docusaurus tests, and the docs build, failed | Their dependencies were not built. Built them |
| First regression replays failed | Errors in my script (namespaces are public by default) |
| I ran `pkill -f "clean verify"` once. It killed my own shell | Other runs share this orb. Their visible processes did not use `clean`, so they appeared unaffected. Not verified |

## Deviations and decisions to review

- The old deployment panel's summary (totals, success rate, average duration, latest) is gone. The
  list, filters, details and link remain. Times show as stored ISO text, not local time.
- Overlays apply to architectures only, because decorators target architectures.
- Audit adds action `INVOKE`, type `EXTENSION`, outcomes `FAILURE` and `UNKNOWN`, and fields
  `extension`, `route`, `jti`. A provider 401 or 407 is `FAILURE`.
- `ReadOnlyRequestFilter` lets extension calls through; the dispatcher applies read-only mode.
- `/api/calm/auth/jwks` is public.
- Mongo keeps supersede links in a `superseded` sub-document. Nitrite stores nested objects as maps,
  which also keeps dotted keys.
- New dependencies: `json-schema-validator` and `jose4j`.

## Remaining gaps

- Native image and Docker image not built. The native resource settings are not verified.
- `-P integration` tests not run (no Docker). MongoDB was checked on a private `mongod`.
- Identity was exercised with the `proxy-auth` profile, not with a real OIDC provider.
- Mobile was a narrow desktop Chromium viewport, not touch or a real device.
- `tsc` on the UI reports many errors and is not part of the build. The ones I inspected in product
  code are on unchanged lines. New tests use the existing `userEvent` import pattern, which adds
  errors of the same existing kind.
- No dependency vulnerability scan.

## To rerun the scripts

I removed the throwaway signing keys and test data, and stopped `mongod`. Before a rerun, create
`scratch/keys/{rsa,ec}.pem` and `.pub.pem` with `openssl`, start a `mongod`, and write its port to
`/tmp/e-mongo/port`.
