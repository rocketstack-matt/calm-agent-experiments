# Hub before the next release

22 October 2026, before the first integration. Source: 8394ce9158b94e87e80d9cdd61924dd6da892237.

Hub runs on Quarkus. Its Java build targets 21 and the project needs Node 26.0.0 or newer. The Hub web app shows diagrams. Saved node positions use an internal Hub format, outside the CALM specification. The web app uses Hub’s REST API. Hub checks resource permissions on REST requests. The REST audit filter records successful and unauthorised or forbidden POST, PUT and DELETE requests after routing. Database audit entries are append-only. No REST endpoint exposes the log.

The MCP tools are experimental. Their HTTP endpoint is POST /mcp, off unless the operator enables it. The tools also use the stores. MCP requests do not pass through the REST filters.

Permissions distinguish namespaces from flat control domains. The usual deployment requires authentication. The permission checker uses stored grants. For a namespace read, check every level including the namespace. A write or admin grant at any ancestor or the namespace itself covers that action. Write includes read. Admin includes both. A deployment can bypass namespace read checks by enabling public read.

Ordinary namespace creation gives everyone read access there. A named user or the wildcard can receive read or write, but only a named user can be an admin. Global admins bypass the checks. Deleting content requires global admin.

Hub reads and writes through the stores. Store interfaces let Hub choose a backend at runtime. MongoDB is the default. In that mode the stores need an external database. Standalone uses an embedded Nitrite database. The read-only distribution opens a preloaded one without writes. The same store interfaces work without a database server.

The GitHub registry rebuilds from clones on sync. Each namespace maps to a repository and branch. Versions are commit hashes, never latest. It treats standards/ and building-blocks/ as standards. GitHub mode reads the registry without a database. Unsupported writes return 501.

Both databases now use shared helpers to separate headers from versions for architectures, patterns, flows, standards, interfaces, timelines and decision records. Store semantic versions with dots. Decision revisions stay numeric and their titles are on the headers. Control requirements and configurations now use two such helpers. That closes the deferral for controls only. Decorators still share a namespace document and updates overwrite in place. The team agreed to defer the redesign of decorator storage.

The npm packages supply releases 1.0, 1.1 and 1.2. The Hub build bundles the released schemas with a hand-maintained file index. Generated architecture timelines refer to CALM 1.2. To find implementations of a pattern, Hub checks each readable architecture’s $schema when queried. Compare the path to that pattern version, ignoring host and normalising version spellings. A missing pattern version gives 404. Do not infer a match from similar shapes.

24 October 2026, integration 008 (#3437). Source: b142fd9e2ce0cea01fbc4ea142d892364c96e09f.

The npm packages now supply releases 1.0 to 1.3, and Hub’s file index lists and serves 1.3. Hub-generated architecture timelines still refer to 1.2 (`ArchitectureTimelineService.TIMELINE_SCHEMA`), although `calm timeline` in the CLI now writes 1.3. This integration does not give Hub the released deployment standard; how Hub gets standards is still undecided (#3434).

24 October 2026, integration 009 (#3435). Source: 8641908bc71d33a56168bf1e622c6b2d04d7519c. This updates the 008 note on the deployment standard.

Hub’s Nitrite seed (`init-nitrite.sh`) now loads copies of calm-schema’s released decorator standards (deployment and Kubernetes 1.0, control evaluation 1.0) from `calm-hub/mongo/standards/finos.calm/`, no longer from the `calm/draft` copy. Do not edit the copies: release in calm-schema, then copy. They keep their calm.finos.org `$id`, so they are seeded through the numeric standards API, not the name-based one, with deployment first to keep standard id 1. `init-mongo.js` still seeds no standards, although its deployment decorators now name the released deployment standard.

This is an interim arrangement. How Hub gets standards long term is still undecided (#3434). The PR reports that the `$id` URLs return 404 until calm-schema can publish `standards/*`.

24 October 2026, integration 010 (#3440). Source: b19d99b0fe97af4ab57a205d36be02a3f9a15519. This supersedes the earlier statements that generated timelines refer to 1.2.

Hub’s generated (implied) architecture timelines now name CALM 1.3 in `$schema`. A stored timeline that references the architecture still takes precedence and is returned as stored. A new test requires `ArchitectureTimelineService.TIMELINE_SCHEMA` to name the last release in the bundled `versions.txt`, so a schema update must move both.

25 October 2026, integration 014 (#3468). Source: 4dabad5e9242f09a419bf0ad8f6aae54ab5bbef2.

The Hub seed scripts no longer load the 1.0 release candidate schemas, and the 2025-03 draft is deleted, so a new seed has releases 1.0 to 1.3 and the 2026-03 draft only. Seed architectures and controls that declared 2025-03 now declare 1.3. The change has no migration or cleanup for existing databases. 2026-03 is still present although its blocker (#3464) is reported merged. Some AI governance seed data remains invalid against every CALM version (#3469).

25 October 2026, integration 016 (#3461). Source: f241413b9b8c8d55ad3e5fa2388d5cb47eb17c77.

Both read-only images (native and static) now default `CALM_HUB_BASE_URL` to `https://hub.calm.finos.org`, so wherever they run, name-based documents are served with `$id`s under the public Hub, not localhost. Operators can override it at run time (`-e`). The application default stays `http://localhost:8080`; the MongoDB images are unchanged. The read-only smoke test now checks the public `$id`.

26 October 2026, integration 021 (#3376). Source: 4f26674bb71eebd1bc2d055e3930694a296d35cc.

Correction to the GitHub registry note: the folder alias is now `standard-nodes/`, not `building-blocks/`. `standards/` and `standard-nodes/` list as Standards; `building-blocks/` is no longer recognised by folder name, so repositories using it must rename it (the code comment about existing repositories keeping working does not hold for them).

The VS Code extension is now a Hub client. It reads `/api/calm/auth/config`, namespaces, standards, patterns and control requirements, so changes to those APIs affect it. It keeps tokens in VS Code secret storage, keyed by Hub URL.

Sign-in uses Hub endpoints that already existed but were not recorded here: public `/api/calm/auth/plugin-login` and `plugin-callback`. The Hub binds the pending sign-in (in memory, 10 minutes) to a cookie. The browser exchanges the code with the identity provider using PKCE, then passes the ID token (else the access token) in the query string to a `localhost` callback. The extension listens on 127.0.0.1 and checks its nonce.

Temporary exception: a Standard is a JSON Schema, but the extension reads Hub standards as one-node CALM architectures (`nodes[0]`), and GitHub mode accepts that shape and serves `.md` siblings. The maintainer allowed this to merge for OSFF NY only. Under #3228 the extension must read JSON Schemas, and Hub must drop the `standard-nodes/` alias and Markdown Standards. This is not approval of the shape as a contract.

The extension writes a Hub `definition-id` (`<ns>:standards:<custom id>@<version>`) only when the standard has a custom ID.

26 October 2026, integration 022 (#3480). Source: e6fe2e03deba8b8db10f3b9dd039f1e22e26f6af.

Standalone and read-only Hub now use Nitrite 5.4.2, which deserialises only allowlisted types (Nitrite and JDK) from the database file. Nitrite stores must not persist `org.bson` objects. The Nitrite decorator store now parses with Jackson, so extended-JSON keys such as `$numberDecimal` stay plain data there; the MongoDB store still uses `Document.parse`.

Upgrade limit: writable standalone additionally allows `org.bson.Document`, so decorators written before Nitrite 5 stay readable. Keep that allowance while such files may exist (no migration was added). Read-only mode does not have it, so an older read-only database holding such decorators needs re-seeding. From the code (not tested), older decorators holding other `org.bson` types, such as `Decimal128`, are still blocked.

26 October 2026, integration 023 (#3496). Source: 732edbf02e193618bf0c22d95db2c016f255c1bd. This supersedes the earlier statements that the 2026-03 draft remains.

The 2026-03 draft is deleted. Mongo and Nitrite seeds now load only releases 1.0 to 1.3, from the npm copy. Hub seeding and read-only images no longer depend on `calm/`, which holds only CALM's own architecture. `CALM_SCHEMA_BASE_PATH` and `init-nitrite.sh -s` are removed. No migration or cleanup covers existing databases. The CLI and CALM Server no longer bundle drafts, so documents declaring 2026-03 do not validate offline.

calm.finos.org still serves the 2025-03 and 2026-03 draft URLs. Removal waits for hub.calm.finos.org to be redeployed, as its seed documents declared 2025-03. Some Mongo seed data still declares the long-removed 2024-04 draft (#3495).

26 October 2026, integration 026 (#3510). Source: ed5b066203b39b816c3cb723470039c945724b89. This supersedes the #3495 statement above.

The Mongo seed's placeholder flows and architecture now declare CALM 1.3, not the 2024-04 draft. Only seeding changed; no migration updates existing databases. `calm-hub/k8s/` is deleted (the PR reports those manifests could not work), so the repository no longer supplies them for deploying Hub. The PR also reports that the traderx "Add or Update Account" seed flow is still invalid against its declared 1.2.

27 October 2026, integration 028 (#3513). Source: f68a223619802519595c3e3ef23ef6cdb7425cc1.

Both Hub seeds' patterns now declare CALM 1.3, not a `calm/schemas/2025-03/` path that never resolved. Only seed data changed; no migration updates existing databases.

Correction to the 023 note: #3534 (per #3240) restored the 2026-03 draft because early adopters still use it (#3532). At this source it is in `calm/draft/2026-03/` and the CLI bundles it again; CALM Server does not. #3240 reports that #3534 also puts it back on calm.finos.org (not checked live). Removal awaits confirmation (#3533). Hub seeds were not given the draft back. Removal of the hosted 2025-03 draft is tracked in #3507, because OpenRewrite declares it.

29 October 2026, integration 033 (#3559). Source: e0a35257e05d0f05fa5f358b34977f469b60d272. This supersedes the #3469 statement in the 014 note.

The AI governance control requirements and the `mcp-api-pipeline` architecture in both seeds now use the CALM control shapes. A new test, `shared/src/calm-hub-seed.spec.ts`, reads Hub's seed files and validates them against their declared release `$schema`; it skips patterns and jq-built documents. Hub itself still does not validate when seeding, and no migration updates existing databases.

The traderx "Add or Update Account" flow is unchanged here, although the test reads it. Whether the 026 report that it is invalid still holds was not verified (no test run seen).

2 November 2026, integration 034 (#3587). Source: 03f31f376ebcadcf2b2a7a95e0180bde748dc9f1.

Node colours are a shared document contract: `metadata['standard-node-style']` (`background`, `text`). The VS Code SVG import and canvas now use only that key, and the Hub web app visualiser reads it. `fidelity-style` and `building-block-style` are no longer read. #3550 asked for no compatibility reads, and the merge adds no migration, so nodes with only an old key show default colours.

2 November 2026, integration 035 (#3576). Source: e4b25ea129ad7c2035c0d4c043d09e1d51b5c7db.

Saved layout identity: the Hub web app now draws a node once in each of its containers. The drawing in the last container that does not close a cycle (the one used before) keeps the CALM `unique-id`, so existing saved positions still apply. Copies are keyed `<id>__in__<parent drawing id>` (with a numeric suffix on collision), so saved layout ids need not be CALM node ids. No migration: a node listed in both a container and one inside it now draws in the inner one, so an old position may need a layout reset. CALM Lab's separately maintained port of the renderer got the same drawing change.

5 November 2026, integration 037 (#3579). Source: 45a9df67baa9ccd2865053028c76c580bea4a9ee.

Agreed extension design (#3396), not current behaviour: the merge adds only ADRs 0009–0012 under `calm-hub/decisions/`. The maintainer approved the PR ("good with all these decisions"), but the ADRs and index still say Proposed, and this merge builds nothing (the proof of concept is on a branch).

- Runtime: external HTTP services behind a Hub JAX-RS proxy. Hub loads no extension code. Only the operator installs them, read at start up. Built-in features are not extensions.
- Identity: Hub never forwards the user's token (this replaces #3396's proposal to pass it). It sends a short-lived, request-bound, Hub-signed assertion; extensions call Hub with their own least-privilege service account and may therefore see data the user cannot, so results need filtering.
- Proxy: each route declares a scope; host pinning, header allow-lists, sandbox CSP, limits and audit. Read-only Hub allows non-GET only on `readOnly` routes. With auth off, enabled extensions stop start up unless explicitly opted in. MCP must use the same proxy service.
- Contract: a validated `extension.json` with an integer `hubApi` version; backend URL and enablement come from configuration.

Native-image JWT signing and schema validation, and streaming, are still untested.

8 November 2026, integration 039 (#3580). Source: 45cd21e39c5e48c2d8330fc997cdc50168601cc7. This extends the 037 design note.

Still design, not current behaviour: the merge adds only ADRs 0013–0014 and amends 0012 and the index. The maintainer approved the PR after the author accepted their requested changes, but the ADRs still say Proposed and nothing is built here.

- UI tiers: Hub draws stored decorators (`contributes.decorator-views`, no route, the one exception to route references); then Hub renders JSON blocks, with the block schema published and versioned by `hubApi`; later, extension code only in a cross-origin sandboxed iframe that never receives a token. No extension code in Hub's origin, as scripts there can read the OIDC token in Web Storage. No Module Federation or shared React.
- `designer-tab` is for views computed on request; stored results must be decorators. This replaces #3396's Deployments tab extension: Deployments is to become a decorator view and `DeploymentPanel` to be removed (#3620).
- Before the iframe tier, Hub needs a Content-Security-Policy.
- CLI: generic `calm hub extensions list|describe` and `calm hub ext <id> <command>`; no subcommands generated from the network and no overriding built-ins.
- MCP: one tool per command (`ext_<id>_<command>`), registered at start up, through the same proxy service; scope checked at call time. Commands a read-only Hub cannot run are neither registered nor listed.

Open: native-image `ToolManager` registration and security context are untested (fallback: static `extensions_list` and `extensions_call`, the latter marked destructive). How a tool handler gets the caller's identity must be answered before ADR 0014 is accepted.

8 November 2026, integration 040 (#3631, first PR of #3608). Source: ae174251590fbef79a4a99689f2c76a21605f553.

Hub's name-based API (`/calm/namespaces/{namespace}/timelines/...`) now serves timelines, with the same `-SNAPSHOT` (mutable) and release (immutable) lifecycle as the other name-based types. Writes need a top-level `title`. Numeric timeline endpoints remain: version reads accept snapshots, writes do not. CLI and shared support is not in this merge.

The architecture timeline endpoint now matches stored timelines by the architecture's mapped URL as well as its numeric path, and reads each timeline's highest release (newest snapshot only if it has no release), so a draft does not shadow a release.

10 November 2026, integration 042 (security fix, no public PR). Source: 379e346fc7b0d2ea7970ea31298de0d22744b266.

Search now enforces domain read grants on controls. Before, REST global search and the MCP search tool returned controls from every domain, although the control endpoints returned 403. Domains are flat: a read, write or admin grant (own or `*`) makes one readable. No filter applies with auth disabled, public read (which covers domains as well as namespaces) or global admin.

Contract: `SearchStore.search` takes readable namespaces and readable domains. Mongo and Nitrite filter controls by domain (held in the control header’s `namespace` field) and skip a result with no owner when a filter applies. GitHub mode’s controls belong to namespaces, so its namespace filter covers them. This changes search only; MCP still bypasses the REST filters.

12 November 2026, integration 045 (#3688). Source: 2e7d32bafb199d2bebe5c1ed74e3cc637d18ee68.

Proposed design (#3075), not current behaviour: the merge adds only ADR 0018, `calm-hub/PERSONAL_NAMESPACES.md` and index entries. The PR was approved, but both documents say Proposed and not built.

- Personal namespace `users.<segment>` (root configurable): principal name with `.`, `@`, `_` changed to `-`, case kept; other characters get none. Created only by `PUT /api/calm/me/namespace`, never on first write.
- Trust: the creator gets admin, with no `*` read; the root gets `*` read. No grant is given on an existing namespace (409 on a clash). With the feature on, the general create endpoint rejects children of the root.
- Limits: root admin would give write and admin, not read, on every personal namespace; public read exposes them all. Deleting an empty one removes its grants, so a colliding principal could then claim it.
- Off by default, and unavailable with auth off, in read-only Hub or GitHub mode.

Share links and archiving (#2856) are out of scope.

13 November 2026, integration 046 (#3690). Source: 684eff8af154c2a33cc52b9821c1c7b1b7f30192. This supersedes the “Proposed, not built” status of the 045 note.

The personal namespace API is built and ADR 0018 is Accepted: `GET` and `PUT /api/calm/me/namespace`, for any authenticated caller, without a grant. The UI card, CLI support and starter architecture (#3689) are not in this merge. The 045 names, grants, limits and off conditions hold, with these changes:

- The API also returns 404 unless the root exists with a `*` read grant (checked per request). Hub creates a missing root at start up but does not repair an existing one.
- Only direct children of the root are reserved, against both REST create and MCP `createNamespace`; owners can create deeper namespaces.
- A failed owner grant deletes the new namespace. One exception to “no grant on an existing namespace”: `PUT` gives admin (200) on a namespace with no grants whose description is `Personal namespace for <caller>`. The code stages no audit context for this claim.

Differences in merged code: REST and MCP reservation still applies when the feature is configured on but the root is unusable, although `PERSONAL_NAMESPACES.md` says none of the changes apply when off. For a claimable namespace `GET` says it exists and is not owned (documented as taken), yet `PUT` claims it; the approver suggested fixing this and the merge does not.

13 November 2026, integration 048 (#3692). Source: f5898a249c8a0b056a25ba511c8974a4a65684da. This updates the 046 note.

`GET /api/calm/me/namespace` now returns `exists: false`, `owned: false` for a namespace the caller can claim (their own failed create, no grants), so `PUT` claims it. This resolves the 046 `GET`/`PUT` difference. The Hub web app card is now built and offers Create on that response. The other 046 limits and differences are unaffected.

13 November 2026, integration 049 (#3699). Source: cc61052d9e89b2d10a06cc505b70e29f3632b12f.

Read-only Hub (`calm.readonly=true`) now refuses MCP tools that change data; before, it ran them. MCP still bypasses the REST filters, so each MCP tool class must carry `@ReadOnlyHubGuard`. The guard returns a tool error, before the permission check. It treats a tool as a read if it needs only read scopes or only authentication (so a write tool annotated that way would pass), and refuses other tools, including unannotated ones.

`tools/list` still lists the write tools. The author agreed to hide them in a follow-up; it is not built.

13 November 2026, integration 051 (#3694, merged 14:34Z). Source: a4d2a9ca34a22aa181b56a06260845bcebae0d29. This builds the starter architecture (#3689) that the 046 note lists as not merged.

A `PUT /api/calm/me/namespace` that creates a namespace (201) now also writes `my-architecture` 1.0.0 there. `calm.namespaces.personal.starter-architecture` (default `true`) turns this off.

- Best effort: after the owner grant, a failed write is only logged and the PUT still returns 201. A PUT returning 200, including the claim of an ownerless namespace, never writes or retries it, so a deleted starter stays deleted.
- Dependencies: it writes through `MappingControllerService` (the service `POST /calm` uses), and takes `$schema` from the newest release in the bundled `versions.txt`.
- Audit (inferred from source): the starter write stages no architecture audit context of its own.

13 November 2026, integration 052 (#3682, merged 14:35Z). Source: 1bec366348281a58ec4ce0968634ceaa08fc18fa. This extends the permission notes: grants now name users or groups.

A namespace or domain user-access grant has `subjectType` `user` (default, also for old rows) or `group`, with the group name in `username`. Group grants follow the same read/write/admin rules, including domain and `GLOBAL` admin; `*` is not a group name. No migration or index change: the team assumes user and group names never collide (no check seen in the changed code).

- Trust: `calm.auth.groups.provider` is `none` (default; group grants give nothing) or `ldap`. LDAP needs the JVM image; native images refuse to start with it. Direct membership only. A deployment can replace the resolver with its own `@ApplicationScoped` `GroupMembershipResolver`, compiled in.
- Contract: permission checks, search/count filtering and `/api/calm/user-access/current` include group grants. `getGrantsForUser` and `getUserAccessForUsername` exclude them; new `UserAccessStore` group queries default to empty.
- Lifecycle: LDAP answers are cached per instance, so removal from a group can take `cache.positive-ttl` (5 minutes default) to apply. In a directory failure, unexpired cached memberships still grant; uncached groups are denied. A custom resolver that throws gives no group access.
- Dependency: UnboundID LDAP SDK (not JNDI, which Quarkus disables).

The admin UI for group grants is not in this merge.

13 November 2026, integration 054 (#3721). Source: fb766775a638eba87425dd4c670f30dd49d92451. This supersedes the 049 statement that `tools/list` still lists write tools.

On a read-only Hub, MCP `tools/list` now hides, for all users, the method-backed tools that `changesData` classifies as writes (`ReadOnlyHubToolFilter`). This is not per-user or per-scope filtering. `tools/call` is not filtered, and hiding does not refuse a call: each tool class still needs `@ReadOnlyHubGuard`. Tools registered through `ToolManager` stay listed and their handlers must refuse writes themselves.

13 November 2026, integration 055 (#3700). Source: cec3df66ac6a5b80c17ccb9e028bf3c841230f8d.

Minimum platform: MongoDB mode now supports MongoDB 5.0 or newer (the docs said 4.4+). The PR gives the reason: 4.4 refuses a `$`-prefixed key in an update, so it cannot store a decorator that has a `$schema`. The integration suite defaults to `mongo:5.0` (`calm.it.mongo-image` overrides it). The changed files add no runtime version check or migration.

13 November 2026, integration 058 (#3703). Source: e4040ea72581394abbbc60921d2ff245560e31ca. This supersedes “updates overwrite in place” for reserved decorator types, and the 022 statement that the MongoDB store uses `Document.parse`.

Operators can reserve a decorator type (`calm.decorators.reserved."<type>".writers`; none by default). Creating or updating one needs `WRITE` permission and a listed principal name (not a group), over REST and MCP; an anonymous caller is never a writer. An update involving an old or new reserved type stores a successor and returns a new id (REST 201). Lists show current decorators only; by-id reads and the new history endpoint and `getDecoratorHistory` tool reach older ones. Updating a superseded id conflicts.

- Limits: `global_admin` delete removes the whole history (409 on a concurrent supersede). Existing decorators are not vouched for or rechecked. REST audits a supersede as `UPDATE` plus `CREATE`; MCP writes are not audited.
- Write contract: REST and MCP share `DecoratorWriteService`: 1 MiB limit, field-type checks, refusal of keys the store cannot keep, and validation of known `$schema`s (unknown ones are accepted). GitHub mode refuses with 501 first.
- Dependency: validation runs in Hub (`vertx-json-schema`) against bundled release schemas and the calm-schema Standard copies (009 note). New copies must be listed by hand in `decorator-standards/files.txt`; a schema whose refs do not resolve is only warned about and not validated.
- Store contract: `DecoratorStore` replaces single delete with supersede, history and delete-current-history operations. MongoDB now stores the parsed JSON, keeping extended-JSON keys as data. Nitrite still nests dotted keys.

Storage is still one document per namespace (#3639 deferred), with no retention, so history counts towards MongoDB’s 16 MB limit. The PR records deliberate differences from ADR 0017 (#3581; not in the ADR index here), including supersede by id and in-Hub validation. Hub-owned times and fields are not built (#3716).

13 November 2026, integration 059 (#3704). Source: ef195db61ca6b2441cb40d651249f07290434ac8. This supersedes “this merge builds nothing” (037, 039) for manifest loading and listing only.

Built: Hub loads `extension.json` manifests at start up, from `calm.extensions.dir` (`<id>/extension.json`) and a classpath index (no built-ins yet), and lists enabled ones at `GET /api/calm/extensions` to any authenticated caller. Hub does not call extensions: identity assertion (#3706), proxy (#3707), UI, CLI and MCP use are not in this merge, nor is the 037 auth-off start-up refusal.

- Manifest contract: `hubApi` 0 JSON Schema, unknown fields rejected. Routes declare method, path and scope (scoped routes need `{namespace}` or `{domain}`); commands and UI contributions name routes. Ids are unique, so an installed manifest cannot override a built-in.
- Operator settings: `calm.extensions."<id>".enabled` (default true), `order`, `backend-url` (http or https; required for an enabled extension with routes; never listed). A bad manifest or setting stops start up.
- Read-only Hub omits non-GET routes not marked `readOnly`, and their commands and contributions. This is listing only, not call enforcement.
- Gap: command `input`/`output` are not validated as JSON Schemas at load (the approver noted this differs from ADR 0012’s invalid-manifest rule).

14 November 2026, integration 061 (#3705). Source: 9c52886614bf5e175058da091069244dbd9453e7. This builds the Deployments-to-decorator-view step that the 039 note lists as design (#3620).

The Hub web app’s Deployments tab and `DeploymentPanel` are removed; `?tab=deployments` opens the Decorators tab filtered to `deployment`. One engine draws `decorator-views` overlays, but only two bundled UI views: `control-evaluation` and `deployment`. Views in extension manifests (059) are not drawn yet (#3709).

- View contract (UI): `match` by `type` and/or `$schema` (both must match if both given); `status`, `label`, `key`, `time` are JSON Pointers into `data`; statuses map to `ok`, `warn`, `error`, `info`. With `time`, only the newest per element and `key` counts.
- Dependency: the built-ins rely on field names from the calm-schema decorator Standards (`/status`, `/control/unique-id`, `/evaluated-at`, `/start-time`). A deployment without a parseable `start-time` is not drawn.
- Trust (from source): built-ins match by type only and do not check whether the type is reserved (058), so a badge does not prove a trusted writer.

14 November 2026, integration 062 (#3725). Source: 9a10b7fa59a6b3dc1c540d8df7a7651455dd1a01. This changes what Hub’s Docker tags and versions promise.

Hub is now released weekly or on demand; merging the release PR approves it. Operators get these tags (plus variant suffixes): `X.Y.Z` is one release build, pushed once; `X.Y` and `latest` follow releases; `main` and `sha-*` follow merges. So `latest` no longer tracks `main`, and the EC2 demo now runs `main-read-only-native`.

- Immutability is checked by the release workflows, not guaranteed by the registry (an immutable-tag rule is optional). Version tags up to 0.7.7 were re-pushed; do not read them as one build.
- A release requires a passing OSV Scanner run on its commit. `fix(deps)` releases Hub only if it changes image input paths (`calm-hub/release.config.mjs`); keep those aligned with the build when Hub gains dependencies.
- The PR reports that the workflows had not yet run on GitHub.

14 November 2026, integration 063 (#3706). Source: d08d6bc39f655badd142fd12219be1b98dec6a73. This updates the 037 and 059 notes: ADR 0010 (identity) is now Accepted and the signer is built. No proxy sends assertions yet (#3707); the `jti` audit entry is not built.

- Contract: `ExtensionIdentitySigner` signs a `calm-ext+jwt` for `X-Calm-Hub-Identity`, RS256 (RSA 2048+) or ES256, never a shared secret. `aud` is the extension id, `iss` is `calm.hub.base-url` (localhost default only warns), and `htm`, `htp`, `bdh` bind the request. Lifetime is 60 s by default, 300 s at most. The code also has a `dom` claim that the ADR table omits.
- Keys: `GET /api/calm/auth/jwks` is public; any profile that replaces `public.paths` must keep it. `calm.extensions.identity.*` supplies the private key and public keys, signing key first; extra public keys allow rotation.
- Start-up: an enabled extension with routes now needs a signing key. `identity` is a reserved extension id.
- Trust: Hub refuses a bearer token of this `typ` in every auth mode; extensions must use their own service account. In `proxy-auth`, direct clients can still set `Remote-User`, so Hub must be reachable only through the proxy or loopback.
- Native-image signing: no test run is reported.

14 November 2026, integration 064 (#3707). Source: 55a173fbcb3b26ce17b91a55864173f70a06b0ee. This supersedes “Hub does not call extensions” (059), “no proxy sends assertions” and the unbuilt `jti` audit (063).

The REST proxy is built: `/api/calm/extensions/{id}/api/{route path}`. MCP (#3712) does not use it yet; it must call the same `ExtensionProxyService`.

- Trust: only declared routes, always a signed-in caller, even with public read. Namespace/domain come only from the path, and reach the backend only for scopes Hub checks. For `authenticated` (and `global_admin`) no `ns` is sent; an `authenticated` backend must filter results itself. Callers’ tokens and cookies are not forwarded; headers are allow-listed both ways; replies are sandboxed by CSP.
- Maintainer-accepted exposure: extensions may receive, and could store outside Hub’s access control, content from personal or other private namespaces. An admin of the `users` root can use write/admin routes on every personal namespace without being able to read them in Hub.
- Contract: `POST` needs a JSON content type, even when empty; encoded slashes and matrix parameters are refused. Calls have time, size and concurrency limits; replies are buffered (no streaming).
- Start-up: backends need `https`, except literal loopback or `allow-http`. Enabled extensions with routes are refused when auth is off, unless `calm.extensions.allow-without-auth=true`.
- Read-only Hub: the proxy is the one exception to the REST method filter. It allows every `GET` and only `readOnly` non-GET routes.
- Audit: every non-`readOnly` route call that reaches the scope check is recorded, `GET` included, with route and any sent `jti`. A backend 401 becomes 502 and `UNKNOWN`, not `DENIED` (follow-up promised).
- Rollback: older Hub fails reading the new audit values (`READ`, `EXTENSION`, `FAILURE`, `UNKNOWN`); delete or archive those entries first.

14 November 2026, integration 065 (#3708). Source: 670f4eb087b730246bf1faee52cc79920d1cc902. This updates the 059 statement that the UI does not use extensions; CLI and MCP use are still not built.

The Hub web app now renders extension screens, designer tabs, landing cards, detail panels and actions, calling only through the proxy. ADR 0013 still says Proposed. Extension manifest decorator views are still not drawn.

- Reply contract: screens, tabs, cards and panels need a `GET` route returning `hubApi` 0 JSON blocks. The schema is served to authenticated callers at `/api/calm/extensions/schema/0/blocks.schema.json`. The UI checks only `hubApi` and a `blocks` array, not the full schema.
- Context contract: calls from an architecture or pattern view send `namespace`, `resource`, `resourceType`, `resourceId`, `version` and, if selected, `selectedElement`, as query (and as body except `GET`/`DELETE`). A dropped file gives no resource context.
- Trust: blocks are data only (raw HTML skipped, Markdown images not loaded); no extension code runs in Hub's origin. Confirmation before a non-`readOnly` action is a UI safeguard only.

14 November 2026, integration 066 (#3709). Source: 2dc48b0981fba06513dcb6c2c9ab37f9805b5f44. This supersedes “manifest decorator views are not drawn” (061, 065), “no built-ins yet” (059) and, for these two views only, the 037 design line “Built-in features are not extensions”.

The UI now draws `decorator-views` from `GET /api/calm/extensions`. `control-evaluation` and `deployment` are built-in classpath extensions, so those ids are taken and an operator can turn each off.

- Limit of “off”: if the registry cannot be loaded, the UI draws its bundled copy of both built-ins, even disabled ones. A test keeps the copy equal to the manifests. Disabling is display configuration, not a security control.
- Contract: `hubApi` stays 0, but overlays gain `hide`, `key`, `time`, and `default` is now optional (unmapped statuses are then not drawn). From the strict schema (059), an older Hub should refuse to start on manifests that rely on these.
- A views-only extension needs no route or backend; its service writes decorators with its own service account.

14 November 2026, integration 067 (#3744, #3727). Source: b45be1ed07c0d04469409952e042fa275a1e60db.

New Hub resource, **conventions**: versioned JSON that tells tools how to process or show CALM documents (ADR 0019, Implemented; “config” was renamed). The only type is `c4-mapping`. Types are a code registry, not operator or extension settings.

- Contract: `/api/calm/namespaces/{ns}/conventions/{type}[/{id}/versions/{version}]`, plus `GET /api/calm/convention-types`. Versions are immutable. REST writes need `WRITE`, are validated against the type’s schema and are limited to 1 MiB. MCP tools are read only.
- Defaults: `.../{type}/default` names a version in that namespace; setting or removing it needs `ADMIN`. Reads inherit the nearest ancestor’s default. An unreadable target is skipped with a warning; no default gives 404.
- Lifecycle: there is no convention delete, so a namespace that has held one is not empty and cannot be deleted. A default also blocks deletion.
- Storage: three new collections; MongoDB schema version 17. Audit adds `CONVENTION` and `CONVENTION_DEFAULT` (inferred: older Hub cannot read those entries after rollback).
- GitHub mode (read only): `conventions/<type>/*.json`, with `default.json` as the default. Files are not schema-validated. MCP `getConvention` rejects SHA versions (follow-up promised).
- Dependency: the bundled schema copies the unreleased finos/calm-schema#54 proposal; update it with the published Standard.

Not built here: C4 rendering (#3728), default seeding, and the CLI and web app parts of #3727.

14 November 2026, integration 068 (#3745). Source: 1e38a517bcfbf91edad0d4dd7614367d8c5328df. This supersedes “no default gives 404” and the unbuilt CLI part (067).

- Contract: `GET .../conventions/{type}/default` now returns `204` when no namespace in the chain sets a readable default; an unknown namespace stays `404`. Every client must handle both. ADR 0019 is updated.
- Clients: `CalmHubClient` in `shared` and `calm hub push|pull|list convention` are built. `getNamespaceDefaultConvention` returns `undefined` on 204 and throws on 404.
- Identity (CLI): conventions have no `$id`; push finds one by name (`--name`, else `unique-id`) within namespace and type, and fails if several match.

14 November 2026, integration 072 (#3712). Source: 471dad65289cdc0f070505ca3b1ddc7ca3ee2a9d. This supersedes “MCP does not use it yet” (064) and “CLI and MCP use are still not built” (065); the CLI `hub extensions` and `hub ext` commands are also in this tree (`cli/AGENTS.md`). ADR 0014 still says Proposed.

With MCP on, Hub registers one `ext_<id>_<command>` tool per enabled extension command at start-up. Calls go through `ExtensionProxyService`, so REST proxy scope, read-only, identity and audit rules apply.

- Audit exception to “MCP writes are not audited” (058): non-`readOnly` extension routes are audited as in 064. Built-in MCP writes are unchanged.
- Visibility: callers see all registered tools; scope is checked per call, before input validation. Read-only Hub registers none for routes it cannot run.
- Contract: command schemas must fit a restricted JSON Schema 2020-12 subset (RE2-compatible input patterns, limited formats). A failing command is skipped with a warning, not a start-up failure. A 2xx reply that breaks the output schema is a tool error, although the backend call has already happened.
- Trust: manifests, schemas and backends are trusted operator configuration; checks bound caller input, not pathological schemas.

14 November 2026, integration 073 (#3713). Source: f68eb13d3c659326fd051b5fa9e88be04dc3a311. This changes where and how the UI shows the 065 extension contributions; proxy and manifest rules are unchanged.

- Placement: home has one card per extension with a `landing-card` or screen; screens are also in the menu. Architecture and pattern actions and designer tabs share one `extensions` tab; node detail panels share one section. Closed sections send no request.
- Landing-card contract: the home card calls only the first card that needs no context (`GET`), and draws up to three figures from its first `stats` block, else its first `alert` text. Other blocks are not drawn there.
- Actions: there is no home placement now, so context-free actions run only from an architecture or pattern. The reviewer asked for a home place or an explicit statement; the author deferred the reply (none is in the integration discussion), and the reviewer then approved. The user doc lists actions only on those pages.
- Designer tabs needing `selectedElement` show a hint until selection. A shared test fixture ties the UI's fillable tab path parameters to the Java manifest loader's list.

15 November 2026, integration 074 (#3714). Source: 2581e808c38f18ae84491650e33625e968736cbd. This qualifies the 066 statement that the UI draws manifest decorator views.

- Visibility contract: with no stored choice, the Hub web app shows the built-in views and only the first three other extension views, in registry order. Users must switch on the rest in the legend, so installing a view does not guarantee its badges show. Choices are kept per browser (`localStorage`), for all diagrams.
- Identity: the UI keys a view by extension id and view id, so a stored choice does not move when another extension reuses a view id. Only the built-in `control-evaluation` view now drives the evaluation callouts, hover details and Evaluations panel, not another view with that id.

15 November 2026, integration 076 (#3716). Source: 100b49ac42b8ef1e09281e12192c9155d0caa8a5. This supersedes "Hub-owned times and fields are not built (#3716)" in the 058 note.

Hub now sets `creationDateTime` when it stores a decorator, `updateDateTime` on each write, and `supersededDateTime` on a superseded history entry (UTC ISO-8601, milliseconds, the Hub clock). Both database stores keep them beside the decorator; REST and MCP reads return them.

- Breaking write contract: REST and MCP refuse (REST 400) a top-level `creationDateTime`, `updateDateTime`, `supersededDateTime`, `supersedes` or `supersededBy`. A client that writes back a read decorator must remove the times.
- Lifecycle: an in-place update changes only `updateDateTime`. A successor gets new times; the old entry keeps its `updateDateTime`. No migration or backfill: older decorators have no times, and an in-place update adds only `updateDateTime`.
- Absent values differ: decorator times are omitted, but `supersededDateTime` is `null`. The author promised one shape in a follow-up (not built here).

15 November 2026, integration 077 (#3717, documentation only). Source: 6ae12c42524a1e6f5d5f62de64605a40127859e6. No behaviour changes; two clarifications to earlier notes.

- Correction to 061, for extension manifests: a decorator view’s `match` takes exactly one of `type` or `schema`, not both (`oneOf` in `META-INF/calm-extensions/schema/0/extension.schema.json`).
- Limit on 072: the proxy’s cross-site `Content-Type` check does not cover MCP tool calls, which rely on an initialised `Mcp-Session-Id`. With `quarkus.mcp.server.http.streamable.auto-init=true`, or dev-mode `dummy-init` (on by default), a call with no session runs (per `extension-access.md`; not tested).

15 November 2026, integration 078 (#3762, documentation only). Source: 96fe3674a2b122243a0d619ea0ff77b109e3197d. This settles the question left open in the 073 note.

- Extension actions show only in the Extensions tab of an architecture or pattern, so each runs with that resource context. There is no home placement. The CALM Hub user guide and `calm-hub-ui/AGENTS.md` now say so; no behaviour changes.

15 November 2026, integration 080 (#3761, closes #3755). Source: f514e084e5dd5c4007e89b0513eac5dedfa330ee. This supersedes “MCP `getConvention` rejects SHA versions” (067).

- Contract: MCP get tools now accept the same version forms as their REST endpoints. All seven (architectures, patterns, standards, interfaces, controls, timelines, conventions) accept semver or a commit SHA (GitHub mode). Architectures, patterns, standards, interfaces and timelines also accept `-SNAPSHOT`. MCP create and update tools still accept semver only, as in REST.

15 November 2026, integration 081 (#3581, documentation only). Source: 7b130fd0893a9e2a487dce2d8ea2fba5a315f6dc. This updates the 058 note: ADRs 0015–0017 are now in the index. No behaviour changes. The PR was approved, but 0015 and 0016 are Proposed and not built; 0017 is “Proposed, partly built”. Approval does not authorise the unbuilt parts.

Already built (058, 076): configured reserved writers, bundled-Standard checks in Hub, `supersedes` history and Hub-set times. 0017 now matches these, including supersede by id.

Proposed only:

- Validation (0015): a Hub feature behind an internal `ArchitectureValidator` (calm-server first, validator extension later). Namespace SOP bindings, results recorded after the write as `validation` decorators keyed to the content hash (RFC 8785). A validator failure is never a pass. Ships `record` only; a later `deny` fails closed by default. No GitHub mode. Needs calm-server changes and a new Standard.
- Write seam (0016): wrap writable stores in their producers (a CDI `@Decorator` does not apply to producer beans); outbox without MongoDB transactions, at-least-once delivery, thin signed CloudEvents. Decorator write rules stay in `DecoratorWriteService`.
- Decorators (0017): `validation` writable only by Hub code (a `system` flag, not a principal name); supersede by key; one document per decorator (#3639) before `validation` ships.

So `validation` is not Hub-only today: unless an operator reserves it, any caller with `WRITE` can record one.

Difference (source reading, not tested): 0017 says both MongoDB and Nitrite return 413 at 16 MB. `NitriteDecoratorStore` at this source has no size check for the namespace document; do not rely on that limit there.

16 November 2026, integration 083 (#3582, documentation only). Source: 107032061a24dd2cc8429e37db18e16fb745fce1. No behaviour changes. This supersedes the “Proposed” statuses in the 065, 072 and 081 notes (and ADRs 0009–0012 in 037).

ADRs 0009–0017 are now Accepted (maintainer approved). Acceptance is not implementation:

- Still not built: proxy streaming and its limits (0011); the iframe tier and a separate `designer-tab` tab (0013); validation (0015); write seam, outbox and events (0016); the `validation` type, `system` flag, key supersede and #3639 (0017).
- 0014’s caller-identity question is answered: the tool handler injects `SecurityIdentity` and `ExtensionProxyService` checks route scope on each call. Native-image tool registration remains untested.

New `calm/architecture/calm-5.architecture.json` and `calm-hub-5-detail.architecture.json` model this design as a future timeline moment. They mix built and planned parts, mostly without marking which, so do not read them as current behaviour. For example, they show stream limits, event delivery, the validation service and iframe controls, none of which is built.

16 November 2026, integration 084 (#3771). Source: 12d88399601f8016bf2d5d56c5f15464237b486f. This adds the `diagram-lens` extension point and qualifies the 037, 063 and 064 identity notes.

- Lens contract (`hubApi` 0): a route returns a graph (`lens.schema.json`); a notation file in the extension folder (`notation.schema.json`, checked at start-up) gives shapes, markers and styles. No extension code or markup runs in the browser. An older Hub should refuse manifests with `diagram-lens` or `hubData` (inferred from the strict schema).
- Not reachable yet: the UI renderer is merged but nothing mounts it (#3749 pending), although ADR 0013 says lenses are built and listed on the Diagram tab.
- `hubData`: a `readOnly` `POST` with `read` scope may have Hub replace the caller’s body with the document version, same-namespace detailed architectures (max 50) and the namespace’s `c4-mapping` default with readable `extends`. `bdh` covers it. CLI/MCP commands cannot use such routes. The service needs no account or route back to Hub.
- Identity exception: `calm.extensions."<id>".send-identity=false` sends no assertion and needs no signing keys; allowed only if every route is `GET` or `readOnly`. A service may then run open (`CALM_OPEN_ACCESS`) or trust a configured list of Hubs.
- Difference (source reading, not tested): a `GET` route without `readOnly` passes that check yet is still audited, so its entry has no `jti`; `calm-hub/AGENTS.md` says this cannot happen.
- Owned extensions `c4` and `ea-layers` are in `calm-hub-extensions/`; Compose runs them as sidecars built from source (no images published). `c4` fetches non-Hub mappings only over HTTPS from hosts in `CALM_C4_MAPPING_HOSTS`.

16 November 2026, integration 085 (#3749). Source: d9fd6078c249fc7e2f17fde190a05e25fc413e92. This supersedes “Not reachable yet” in the 084 note.

The Hub web app now mounts extension lenses in the Diagram tab, listed after its own CALM and JSON lenses, so lens routes (including `hubData`) are reachable from the UI.

- Manifest contract: a lens id must be unique across enabled extensions and not `calm` or `json`; otherwise Hub refuses to start.
- URL contract: `?lens=<id>` plus the manifest’s declared `params`. `?tab=json` redirects to the JSON lens.

17 November 2026, integration 087 (#3789). Source: f83defd024c978f9121f63a91794bad1b3cd8c64. This supersedes “no images published” in the 084 note.

- A new workflow publishes the owned extensions as `finos/calm-hub-c4` and `finos/calm-hub-ea-layers` (`linux/amd64`, `linux/arm64`) on `main` changes to their build inputs. Tags are only `main` and `sha-<short>`; there is no release or version tag. CI smoke-tests amd64 only.
- A new extension must also join that workflow’s matrix (`calm-hub-extensions/README.md`).
- The PR says FINOS plans to host both services from these images; this merge deploys nothing. Successful push and public access are not verified (the image namespace comes from the `DOCKER_USERNAME` secret).

18 November 2026, integration 088 (#3810, closes #3797). Source: a71aebf4ea549e4065da280811ac0215677aab48.

- Manifest contract (`hubApi` still 0): optional `logo` with `light` (required) and `dark` file names in the extension folder. The registry lists the names; `GET /api/calm/extensions/{id}/logo/{light|dark}` serves the image to any signed-in user, also on read-only Hub. An older Hub should refuse a manifest with `logo` (inferred from the strict schema).
- Trust: images are local files only; never add a remote fetch. A bad or missing file stops Hub at start-up. `assets/ImageAsset` checks type, 256 KiB, 2048 px (raster) and refuses active or external SVG content.
- The UI fetches with the user's token from same-origin `/api/calm/` paths only and shows a `data:` URL in `img`, not `blob:` (which would give an opened SVG Hub's origin). A failed logo falls back to the marker.
- `ImageAsset` is the shared rule for every image Hub serves, including organisation branding (not added here).

18 November 2026, integration 090 (#3812, closes #3795). Source: 7791971f9cbe0e48e79f5e9eb1f0f33def9afbfe. This supersedes “not added here” for organisation branding in the 088 note.

Operators can brand the Hub web app and set its navigation through `calm.ui.branding.*` and `calm.ui.navigation.*`, without a fork. There is no admin UI for this.

- Contract: `GET /api/calm/ui/config` adds optional `branding` and `navigation`. `GET /api/calm/ui/branding/logo/{light|dark}` serves logos to authenticated callers. Logos are local files under the shared `ImageAsset` rules, read once. An invalid name, colour, logo, layout or start page stops Hub at start-up.
- Trust: hiding Namespaces or Control domains changes menus and the home page only. Routes, deep links and access checks must not use these settings.
- Start page: only the routes in `UiConfigValidator.START_PAGE`, applied on the first load of `/`. An unavailable extension screen or chat, or settings not known within 3 seconds, gives the home page. Add a route there for a new top-level page that may open first.

18 November 2026, integration 091 (#3813, closes #3799). Source: 789408fab859eab9e3f112c9f67947d7d1ddbada.

Extension links now name typed destinations (still `hubApi` 0): exactly one of `href`, `hub` (exact resource version, optional `element` and `extension`) or `screen` (extension screen, optional resource `context` and `params`). Never accept or build internal Hub URLs from extension data.

- Contract: `blocks.schema.json` `$defs/destination` and `link`, with length and count limits that also tighten older `href` and `hub` links. UI `navigation/destinations.ts` and server `ExtensionDestinations` must agree. Lens `hub` links also take `element` and `extension`. `extension` and `exact` are now reserved lens parameters, so a manifest using either stops Hub at start-up.
- Screen routes can receive resource context and up to 8 screen parameters in the query; table-state keys are not sent. Context comes from a user-editable URL and a link grants nothing: the screen route must check the user may see that data.
- URL and state: `exact=1` keeps the named version instead of the current timeline moment. Return points (at most 5) live in history state, selected elements in `sessionStorage`. Form input and credentials stay out of URLs and return points.
- Difference: the docs say search results and chat citations pass through `ExtensionDestinations`, which also drops links to unreadable namespaces. This merge adds the class but no production caller, and the class only returns the namespaces to check. Any future caller must do the READ check.

18 November 2026, integration 092 (#3814, closes #3801). Source: 12507f829a185f006e3c9564345b28b8996a2c8d.

Extension blocks can now filter tables (still `hubApi` 0; proxy unchanged).

- Contract (`blocks.schema.json`): a stat `filter` targets a table `id` in the same reply; `search` or `source` require that `id`. Inline `rows` must be the whole dataset, filtered in the browser.
- Paged source: `source.route` must be a `GET` route with `readOnly` (checked by the web app). It gets the slot context plus `filter`, `q`, `page`, `pageSize` (at most 100), not the screen parameters, and returns `$defs/tableRowsReply` (`rows`, `total`). The route filters the whole dataset. A Hub that does not read `source` shows `rows` (per docs; not tested).
- URL: on extension screens, `<table id>.filter`, `.q` and `.page` are kept in the address, so screen links can preset them.
- Refresh: a successful non-`readOnly` action in the web app reloads that extension’s block slots and sourced tables.

18 November 2026, integration 093 (#3815, closes #3798). Source: ced854794e44c67c835fbb9aa64f865a179f0c5c. This adds to 064 (proxy, read-only) and 092 (refresh).

Extensions can now declare forms (`contributes.form`, shown by a `form` block; still `hubApi` 0). An older Hub should refuse such a manifest (inferred from the strict schema).

- Contract: `POST /api/calm/extensions/{id}/forms/{form}` takes `{submission, context, input}`. Hub validates it against the manifest, then calls the form’s `POST`/`PUT`/`PATCH` route. That route is dedicated: the generic proxy returns 404, and no command or other contribution may name it, so CLI and MCP cannot use it.
- Proxy rules still apply (scope, identity, limits, audit). `/forms/` is now a second exception to the read-only method filter; only `readOnly` form routes run there.
- Trust: `context` is caller-supplied and only checked for shape. Hub does not check that the resource or element exists. A backend must not treat it as proof of access, although ADR 0013 calls it “trusted”.
- Outcomes: `Calm-Extension-Dispatch` is `not-sent`, `sent` or `unknown` (proxy 502/504); the UI also treats backend 5xx or no reply as unknown. A retry keeps the `submission` UUID. Hub does not deduplicate; the backend must. Drafts are in memory only; confirmation is a UI safeguard.
- Gap: the node picker does not read pattern nodes declared in `allOf` (raised in review, not fixed at merge).
- Difference: this merge’s ADR 0013 also marks #3802 (search) and #3800 (inspector placement) built. Its own extension docs still say nothing draws `search-provider` and use the Extensions tab. Do not rely on either claim.

18 November 2026, integration 094 (#3817, closes #3800). Source: bde34e5389a42869f2cd9f2aba48ff0b246e847f. This supersedes the 073 and 078 placement notes and the #3800 part of the 093 difference.

Actions, designer tabs and node detail panels now show in one inspector beside architecture and pattern diagrams, not in an Extensions tab or node details. Manifests, proxy rules and top-level screens are unchanged. Actions still have no home placement.

- Context contract: `designer-tab` and `action` now get a clicked node **or relationship** as `selectedElement`; `detail-panel` gets nodes only.
- URL contract: `?extension=<id>` opens the inspector (empty value: first extension). Old `?tab=extensions` links redirect.
- Lifecycle: a view loads only when shown. Hidden views keep their state and send no request; a change of context or a write refresh loads them when shown again.
- Limits (source reading, not tested): crossing the mobile/desktop breakpoint remounts the inspector, losing chosen views and table filters (raised in review, not fixed). Request failures offer **Try again**; a render failure clears only when context or query changes, or on remount, although `extension-points.md` promises retry for a failed view.

18 November 2026, integration 095 (#3825). Source: 98f2e06f8aaa7190955e95054383e394eb133a1f. Correction to the 093 gap.

The form node picker now reads pattern nodes through the diagram’s `getPrefixItems()`: root declarations first, else the first `allOf` branch that declares them. Architecture `nodes` keep priority. It does not resolve `$ref` or nested composition. Hub’s check of form `context` is unchanged.

18 November 2026, integration 096 (#3827). Source: 97a6320e83c5c9238689bf05e6bab501f35697af. This supersedes the “Limits” bullet in the 094 note.

- Lifecycle: the inspector renders once, through a portal, so a breakpoint change keeps the chosen views, slot state and table filters. A move ends a slot `<dialog>`’s modal state: any new dialog must reopen itself when `SlotHostContext` changes, as `ConfirmActionDialog` does (on top, focus on Cancel).
- Failures: a block slot that cannot render now offers **Try again**, which remounts it and reloads its reply without replaying a write. Form drafts and targets stay; its table state resets. Action slots offer no such retry.
- Evidence limit: the PR’s Chromium checks used fixture APIs, not a live Hub, Safari or touch hardware.

18 November 2026, integration 097 (#3818, closes #3802). Source: 338d62ed9cd028576d3f5d386afb066d68bc34e3. This supersedes “nothing draws `search-provider`” and the #3802 part of the 093 difference; `chat` is still unused.

The Hub web app search page now adds a result group per extension search provider, through `GET /api/calm/extensions/{id}/search/{provider}` (authenticated; works on read-only Hub). Catalogue search and each provider load and fail separately.

- Manifest contract (`hubApi` still 0): the route must be a `readOnly` `POST` with no path parameters and no `hubData`, and is dedicated (generic proxy 404; no command or other contribution may name it). Earlier looser `search-provider` entries now stop Hub at start-up.
- Reply contract: Hub sends `query`, `limit` 10 and an opaque `cursor`; it copies only known result fields. An invalid `summary` is dropped, not the result (fixed in review). No totals; the UI shows at most 50 per provider.
- Trust: Hub drops results naming an unreadable namespace (`namespace`, `hub`, or screen context), and `next` if a whole page is dropped. The provider must filter by the signed caller; for records without a namespace that is the only check. Search is now a production caller of `ExtensionDestinations` (qualifies 091); chat is not.
- Gap (source reading, not tested): `send-identity=false` (084) is still allowed for such a route, so that provider gets no caller identity and cannot filter by user.

19 November 2026, integration 098 (#3819, closes #3803; approved). Source: 63393cf1067088baace44b70163fff66a47890bc. Supersedes “`chat` is still unused” (097), “chat is not” a caller of `ExtensionDestinations` (097; also 091), “replies are buffered (no streaming)” (064) and proxy streaming as unbuilt (083).

- Chat: the operator picks one with `calm.extensions.chat-provider` (`<extension>[/<entry>]`); unset means no chat. Its route must be a dedicated `readOnly` `POST` with no path parameters or `hubData` (looser entries now stop start-up). Only `POST /api/calm/extensions/{id}/chat/{entry}` calls it, also on read-only Hub. Proxy and MCP give 404.
- Trust: Hub rebuilds the request and, only on opt-in, adds an architecture or pattern version after a READ check. It does not check `selectedElement` exists; message history is caller-supplied. Citations are link-checked and unreadable namespaces dropped. `send-identity=false` is still allowed, leaving the provider with no caller identity.
- Disclosure: a search sends its query to the provider too, without architecture. So does opening or reloading a `?q=` search URL, with no further action: a followed link can send text. Conversations live only in the browser tab.
- Audit: each authenticated chat call reaching the scope check is a `READ` (shared resource fields when known, never message text; unreadable context is `DENIED`). Read-only Hub now skips the audit store for all entries: log line only, so none if audit logging is off.
- Streaming: a backend 200 `text/event-stream` streams to chat (required) and to proxy callers that accept it. Separate chat and proxy pools per extension (default 8), 2 per user per pool, 30 s idle and 300 s maximum; limits are per Hub process. In no-auth mode all users share one count.
- Limits (source and `calm-hub/AGENTS.md`, not tested): audit outcome reflects the reply's opening status, not stream completion. A caller that stops reading can hold a worker thread after the stream closes.

19 November 2026, integration 099 (#3842, approved; tests and docs only). Source: 0d66723607c1222d1d17b1ff1bd5ed69e90470fb. Adds to the 098 note; no behaviour changes.

- Correction to the 084 “Difference”: `calm-hub/AGENTS.md` no longer says this cannot happen. It and the code agree that any audited call to a `send-identity=false` extension (chat, or a non-`readOnly` `GET`) has no `jti`.
- Audit boundary: unlike core CRUD, which records a `401` as `DENIED`, extension proxy, form and chat calls refused with `401` are not audited (ADR 0011).
- Lifecycle: Hub shutdown closes open extension streams, cancels their backend calls and frees their slots; a test now drives this through the CDI shutdown event.

19 November 2026, integration 100 (#3820; approved). Source: 4fadc7743e292f892a445428f7fc1a09dda90fff. Adds to the 084 and 085 lens notes.

- Lens contract (`hubApi` 0, schema unchanged): `calm` on a node, group or edge now also decides which architecture decorators the Hub web app draws there, not only click selection. Edges may name relationship ids. Existing lens services get this with no manifest change.
- Providers must name only ids in the open architecture that the element draws. The 32-id limit stays. Hub never moves a decorator to another element; a decorated id that no element names is reported as not shown. Edges badge only `error` and `warn`.
- `c4`: edges carry merged/lifted relationship ids, cut to the first 32. It omits ids that collide with detailed-architecture ids.

20 November 2026, integration 101 (#3844, approved; docs only). Source: eb5b6c9cc25011cbc6c233e90898008dc6287171. No behaviour changes.

- Correction to the 098 “Disclosure” note: a `?q=` search URL sends its query to the chat provider only in a tab that has started no conversation since it loaded and has no draft, such as a new tab or a reload (`ChatSessionContext`). An in-app link in such a tab also sends. A followed link can therefore still send text.

25 November 2026, integration 102 (#3697, approved; closes #3639, #3696). Source: 0978c259dccbd9850f7a999e348704386be375df. This supersedes the decorator storage statements of 22 October (deferral), 058 (one document per namespace, 16 MB history limit), 081 (including its Nitrite 16 MB difference) and 083 (#3639 unbuilt).

- Storage (ADR 0020): MongoDB and Nitrite keep one document per decorator; `type`, `target`, history links and Hub times are top-level. MongoDB has unique `(namespace, decoratorId)`, `(namespace, target, type)` and unique partial `(namespace, supersedes)` indexes. Nitrite filters targets in memory. The 16 MB MongoDB limit is now per decorator. REST and MCP are unchanged.
- Upgrade: schema 18 (a commit message says 17; the code says 18) splits data at start-up. No downgrade: back up first. Duplicate ids stop the step and keep the migration lock. Entries without id or content move to `decoratorsUnmigrated`. Read-only images must be rebuilt.
- Weaker lifecycle: supersede is two writes, successor first, in both stores. A failure between them leaves both current, despite 058's current-only history. MongoDB delete is head first, then history; a partial failure can leave older entries readable by id. It accepts deleting an entry whose `supersededBy` target is missing, to clean these up.
- After a half supersede (source reading, not tested): in MongoDB, superseding the old one again gives 409, and deleting the old one leaves the successor. Deleting the successor removes both (ADR 0020). Nitrite has no unique index, so the old one could get a second successor.

27 November 2026, integration 104 (#3785, approved). Source: 8189b09b94eb91a19234edc04406f9b6dd6fa0cf. This adds GitHub-mode read trust to the permission notes.

- GitHub mode has no stored grants: namespace read comes from the OIDC `groups` claim against the namespace's `groups`, else `calm.oidc.roles.access`. Public read and disabled auth still bypass this.
- New opt-in `calm.oidc.roles.allow-authenticated-read` (default `false`): when neither group list is set, any authenticated user, even with no groups, may read the namespace. Anonymous callers get nothing from it. It also grants read on control domains with controls in such namespaces.
- Keep the default deny: review rejected an earlier fail-open version.

27 November 2026, integration 105 (#3831, approved; part 1 of 4 for #3830). Source: 8956b258b3effa394cde702030d2817b9a353f3d.

- Groundwork only: string resource-id types (numeric or GitHub name + `path`/`variant`), a resolver, validation and a 400 mapper. No route or store uses them yet, so do not treat #3830’s string-id contract as in force. It plans no MongoDB data migration.
- One wire change despite “no behaviour changes” (source reading, not tested): `GET /calm/namespaces/{ns}/{type}` serialises `ResourceMapping` directly, so entries should now include null `path` and `variant`. `ResourceMappingView`, which omits nulls, is not used by that route.

27 November 2026, integration 107 (#3806, approved; closes #3097). Source: 69195d7588f3acde49b07e82d4ea7527fea52b46. This narrows the 104 note on public read.

- GitHub mode, auth on: outside a CDI request context (such as a scheduled sync or startup), `NamespaceAccessFilter` logs a warning and returns no namespaces, even with public read. Background work needing namespaces cannot rely on it. With auth off it still returns all.

28 November 2026, integration 108 (#3832, includes #3833; approved; part 2 of 4 for #3830). Source: 73f7d528eeb6c15dd80b85b2c78de7df6cc7dfac. The string-id contract is now in force in the Java Hub, superseding 105 (“groundwork only”; `ResourceMappingView` unused).

- Identity: GitHub ids are the filename stem (before the first dot) plus optional `path` (folders, less the first type folder) and `variant`; controls are also domain-scoped. They replace `unique-id` hashes; `unique-id` no longer identifies or matches in search. Ids change on rename or move; old GitHub ids and `unique-id` names have no migration. Omitted means any on REST (empty means none), but none in MCP. Ambiguity fails closed (REST 404, MCP error).
- Numeric backends: same storage and URLs, no migration.
- Breaking wire change: REST response ids (search, summaries, control details) and MCP tool ids are strings in every mode. Name listings add `id` and `tags`; GitHub omits `numericId`.
- New `GET /calm/namespaces/{ns}/{type}/{name}`: latest release in numeric modes, clone HEAD in GitHub mode (404 without a clone). Name reads accept GitHub stems; creates keep the stricter custom-id rule.
- Pending: the PR puts web app clients and docs in #3834, not merged here; do not assume the web app handles string ids. #3830 defers the VS Code extension, a known temporary incompatibility.
- Gap (source reading, not tested): the rewritten `$id` carries no `path` or `variant`, so for same-stem GitHub files it does not identify one file.

28 November 2026, integration 109 (#3834, approved; part 4 of 4 for #3830). Source: 3de33e048698546aa13c7795fc286ca8839cf1f2. This supersedes the “Pending” bullet in the 108 note; the VS Code deferral still stands.

- The web app now treats resource ids as strings, including interface deep links.
- Control URL contract: search, domain page and mobile links for tagged (GitHub) controls carry both `?path=` and `?variant=` (empty means none); untagged controls have no query. A control URL with neither opens the first match, unlike REST’s fail-closed ambiguity.
- Gap: only controls keep `path`/`variant` in the web app. Review left search and route loading for other types to a follow-up, so same-stem GitHub files of those types cannot be reliably opened there (source reading, not tested).

29 November 2026, integration 110 (#3877, approved). Source: 0b7148976269749d845076ed6b8750868206a559. This supersedes the omitted-tag and MCP rules in the 108 note and the control-link query rule in 109.

- GitHub identity (REST, MCP, name lookups): omitted `path`/`variant` still means "any", but among several matches Hub picks the one file with no value for every omitted part, else fails closed. Empty still means "none". MCP now follows the same rule.
- Controls always have a domain-folder `path`, so omitting `path` never breaks a tie, even between variants (source reading, not tested).
- Web app identity queries send only the tags present.
- Lifecycle (inferred): adding an untagged same-stem file can silently retarget an untagged reference, including the 108 `$id` without tags.
- Still broken (#3880; follow-up requested, not in this merge): convention ids are strings on lists but `number` in the web app and `shared` client, and `int` in the default reply. The namespace page never shows the "default" badge, in every mode. This qualifies 109's "web app treats resource ids as strings".

29 November 2026, integration 111 (#3887, approved; closes #3886). Source: f827aab0a519a73dfb662750701978bb22cb292f.

- Lifecycle: a namespace holding a narrative document (`knowledge` or `sad`) is no longer treated as empty, so deleting it returns 409. A new narrative type must join `NARRATIVE_DOCUMENT_TYPES` to be covered.
- Limits (source reading, not tested): `DocumentStore` and `DocumentResource` have no document delete, so such a namespace cannot be deleted through them. No cleanup covers documents orphaned by earlier namespace deletions; recreating the namespace can expose them again (#3886).

1 December 2026, integration 120 (#3914, approved; part 1 of the #3912 stack). Source: 16b80c75a12af8472b0548db11cc30a37c35ee2d.

MongoDB and Nitrite now stamp headers and versions of documents kept through the version-document helpers with `creationDateTime`, `createdBy`, `updateDateTime` and `updatedBy`, beside `content`, never inside it. Decorators get no `createdBy`/`updatedBy`.

- Identity: the writer is the caller’s principal name, as used by grants; with auth off it is `no-auth`. A service writing with its own account is recorded as that account, not the end user (inferred).
- Store contract: a write with no active request or an anonymous caller fails. In-process writers (migrations, seeders) must use `SystemWrites.run`, which records `system`.
- Lifecycle: an overwrite or header change updates only the update fields. The header stamp after a version write is best effort, so it can be stale. No backfill of creation fields: a later write to an older record adds update fields only.
- Difference: the PR says existing records do not get the fields, but an upgrade that runs the ADR title backfill stamps `system` update fields on the headers it retitles (source reading, not tested).
- Not built: any read API, web app display, GitHub-mode values (#3912), or #2856 metadata. ADR 0016’s planned outbox moves to `metadata.calm.hooks`.

1 December 2026, integration 121 (#3921). Source: 4674e5e804a797adfd086e42d221fbe145763a6d.

Lifecycle: the REST deletes for architectures and patterns now also delete their saved default layout, so it no longer blocks namespace deletion (#3920). `LayoutStore` and `PatternLayoutStore` gain `deleteLayout` (no-op if none; also in GitHub mode).

- Limit: cleanup is best effort. A failure is logged and the resource delete still returns 204. The namespace guard still counts the orphan, and there is no layout `DELETE` endpoint.
- No migration or cleanup covers layouts orphaned before this change.

1 December 2026, integration 122 (#3915, approved; part 2 of the #3912 stack). Source: 7722f06951e2e737ec93d524a6d03c01b0b96cbb. This supersedes “Decorators get no `createdBy`/`updatedBy`” (120).

MongoDB and Nitrite now keep `createdBy` and `updatedBy` beside each decorator; REST and MCP reads, history included, return them. The writer identity and store contract of 120 now cover decorator writes.

- Write contract: REST and MCP also refuse (REST 400) a top-level `createdBy` or `updatedBy`, so a client must remove them before writing a read decorator back. The web app’s `writableDecorator` does.
- Lifecycle: an in-place update keeps `createdBy` and sets `updatedBy`. A successor gets the superseding caller in both; the old entry keeps its writers. No backfill: an older decorator gains only update fields when updated in place.
- Upgrade constraint: the split migrations copy `HUB_FIELDS`, which deliberately excludes the writer fields; do not change what a shipped step reads.
- Not built: web app display of writers.

1 December 2026, integration 124 (#3916, approved; part 3 of the #3912 stack). Source: 5a24b67765520608b5c587ffbcf7072d702236b9. This supersedes “Not built: any read API” and #2856 metadata reads (120); GitHub values and web display remain unbuilt.

- API contract: resource lists and MCP list/version tools return the write stamps. Version or ADR revision lists add them with `?detail=true` (unchanged without it). A version `GET` body is unchanged and gains `Last-Modified`. New `…/metadata` GET returns `{"calm": {…}}` with the version `GET`'s errors and read permission; name-based `/calm` routes have the same. #2856 keys and `PATCH` are not built.
- Disclosure: writer principal names are visible to anyone who can read the resource, including through public read; there is no separate permission.
- Unstamped fields are omitted. GitHub mode returns no stamps.
- Dependency: stamp reads use `StampedFamily`; a new versioned type or renamed collection needs an entry there.

1 December 2026, integration 125 (#3917, approved; part 4 of the #3912 stack). Source: c5457141cf299bd57a68e0abbff5b3a066747913. This supersedes “GitHub mode returns no stamps” and “GitHub values … remain unbuilt” (124); web display is still unbuilt.

- GitHub stamps come from the version’s commit: the writer is the author’s GitHub login, else the git author name; the time is the author time, and create and update fields are equal. These are not Hub principals, so do not match them against grants (inferred).
- Contract: `?detail=true`, `…/metadata` and MCP list-versions fetch commit history (cached). Version `GET`s, REST and name-based, set `Last-Modified` only from cache, so they never wait on GitHub and may omit it (required in review). Keep that: `getCachedVersionStamps`.
- Limits: resource lists carry no GitHub stamps, to avoid one API request per resource (the #3912 proposal included them). A clone-only version, with no API history, has none; nor do ADRs, documents and control configurations, which GitHub mode does not serve.

1 December 2026, integration 126 (#3918, approved; part 5 of the #3912 stack). Source: 7e92f38760d58ad147e52de4c71c32548021e48e. This supersedes “web display is still unbuilt” (125) and “web app display of writers” as not built (122).

- The web app now shows write stamps on timeline versions, namespace list cards and decorator cards, where the API supplies them. The ADR view is not changed (from changed files).
- Constraint: stamps are optional extra information. A failed `?detail=true` read shows none and must not open the sign-in or outage page. Slug ids use the name-based `/calm` route (required in review).

2 December 2026, integration 130 (#3935, approved; part 1 of 6 for #2856). Source: 867d4ea45d37f94b3f7f9a803377e6ba40364e68. This supersedes “#2856 keys … are not built” (124) for the Mongo and Nitrite stores only.

- Built: store layer only. No REST route, `PATCH`, web app, search, MCP or `capabilities` yet. Nothing a user can see changes: old store signatures still include archived items, and archived items are hidden only when a caller passes `includeArchived=false` (none does yet).
- Storage contract: each header and version has `metadata.status` (`ARCHIVED`, absent = active), `metadata.user` (free data) and Hub-written `metadata.calm` (`archivedDateTime`, `archivedBy`, hidden `revision`; `calm.hooks` stays reserved, see 120). A patch (`MetadataPatch`, RFC 7396) can set only `status` and `user`; any other key, including `calm`, is refused.
- Lifecycle: a document and each version archive on their own. A version is archived in effect through its document and shows the earlier date. A repeat archive keeps the first date and user; unarchive removes them. Archive hides; it deletes nothing and does not change content. `versionCount` stays the total, archived versions included.
- A metadata patch never changes `updateDateTime` or `updatedBy` (keeps the #3912 rule, 124). `archivedBy` uses the store’s write-stamp user (from code).
- `user` limits, checked on the patch and on the merged result (required in review): depth 5 with a list as a level, 50 keys per level, 16 KiB, keys `[A-Za-z0-9_-]{1,64}`.
- Gotchas: Mongo patches compare `revision` and retry 5 times, then fail. Nitrite `update` merges nested documents, so removed values are written as `null` and `user` is cleared first. Test Nitrite changes on a real in-memory database.
- Not decided here: who may archive, REST routes and errors, and move between namespaces. The #2856 proposal (`PUT ?status=`) differs from this patch design. The design is said to be in the #2856 comments, which were not in the evidence.

2 December 2026, integration 132 (#3936, approved; part 2 of 6 for #2856). Source: 3c7098d144546c339af5237001717434aa39655a. This supersedes “No REST route, `PATCH`” and the open “who may archive, REST routes and errors” (130), and the `{"calm": …}`-only metadata reply (124).

- API contract: documents and versions of versioned resources now have `GET` and `PATCH …/metadata` (`…/revisions/{revision}/metadata` for ADRs; `/calm/namespaces/...` by name too). Replies are `{status, user, calm}`. `PATCH` takes only `application/merge-patch+json` (else 415) and only `status`/`user` (else 400, also numbers over 64 bits); 404 missing, 409 retryable lost race, 405 read-only Hub, 501 GitHub mode.
- Permissions: `WRITE` archives or unarchives (`DOMAIN_WRITE` for controls); no `ADMIN` or `allow.put.operations` needed. `user` and `archivedBy` are readable by anyone who can read the item (from route permissions).
- Audit: `PATCH` is now audited as `UPDATE`; update stamps do not change.
- Constraints: keep `resteasy.patchfilter.disabled=true`. A new versioned type needs both routes, audit coverage and stamp-endpoint tests (`calm-hub/AGENTS.md`).
- Still not built: lists, search and MCP do not hide archived items; no web app or MCP metadata changes. Name-based control routes have no metadata routes (#3947).

2 December 2026, integration 133 (#3937, approved; part 3 of 6 for #2856). Source: 8eac6df485ec1e52950105e88278c62b9edd4dcf. This supersedes “lists … do not hide archived items” (132), for lists only.

- API contract: REST lists of documents and versions (versioned types, name-based `/calm` and control routes, with or without `detail=true`) omit archived items unless `?includeArchived=true`. A version is hidden if it or its document is archived. A document with all versions archived stays listed; `versionCount` stays the total. Architecture and pattern pages count visible documents.
- Hiding is not access control: the same read permission allows `includeArchived=true`, and reads by id still work.
- Constraint: resources filter (`ArchivedItems`), not stores, so stores and services return everything. A new list route must apply the filter (`calm-hub/AGENTS.md`).
- Still show archived items: search, MCP lists and namespace counts (per the PR).
- Gap (source reading, not tested): name-based `GET /calm/namespaces/{ns}/{type}/{name}` still resolves latest through the unfiltered service, so it can serve an archived version.

2 December 2026, integration 134 (#3942, approved; part 4 of 6 for #2856). Source: dbcd9d1ebdedab43e26c89977cc02565fbb052d8. This supersedes “Still show archived items: search … and namespace counts” (133) and “no … `capabilities`” (130).

- API contract: `GET /calm/search` omits archived documents unless `?includeArchived=true` (GitHub mode ignores it). Namespace and domain counts omit them too. `SearchStore`’s three-argument `search` still returns everything.
- Unlike lists, search hides only a document archived itself: one with every version archived stays in search (from code). A failed archive lookup leaves a count unfiltered.
- `GET /api/calm/ui/config` (authenticated) now always has `capabilities: {writable, archive}`, both `false` when `calm.readonly` or in GitHub mode. It describes the Hub, not the caller’s permission.
- Unchanged: MCP lists and MCP search still return archived items (PR: next part). A namespace holding only archived documents still cannot be deleted.
- Difference: the PR and docs say the web app hides archive actions from `capabilities`, but this merge changes no web app code.

2 December 2026, integration 136 (#3945, approved; part 5 of 6 for #2856). Source: 9f50e0fbd92532780dd593179dae2d378470b403. This supersedes the statements in 132, 133 and 134 that MCP lists or MCP search still show archived items.

- Tool contract: MCP list and list-versions tools (ADR revisions included) and `searchHub` omit archived items unless the optional `includeArchived` is true. Existing clients get the new default. Lists and search follow the REST rules of 133 and 134, so `searchHub` still returns a document whose versions are all archived but which is not archived itself.
- Hiding is not access control: MCP read-by-id tools still return archived items, as may tools that list only to look something up (`calm-hub/AGENTS.md`).
- Constraint: a new MCP list tool must apply `ArchivedItems` itself; stores still return everything.
- Still not built here: MCP archive or metadata changes; the web app part remains (PR: only the UI is left).

3 December 2026, integration 137 (#3957, approved; part of #2856). Source: 5d48f10049f9ea59766d2055c34c142219f5c580. This extends 132–136.

- API contract: with `includeArchived=true`, archived entries now carry `archived: true` (the key is absent otherwise) in typed document lists (architectures, patterns, flows, standards, interfaces, timelines, ADRs), `detail=true` version lists (also when archived through the document) and `GET /calm/search`.
- No flag on name-based `/calm` lists, control or configuration lists, or MCP output.
- Constraint: a new list summary type implements `Archivable` (`calm-hub/AGENTS.md`).
- Ordering fix: Nitrite document lists now sort and page by numeric id, as MongoDB does, not as text.

4 December 2026, integration 139 (#3970, approved; closes #3966). Source: e4f408dbdbc317d14db7707b4d540544a8b37a98. This supersedes the earlier statements about a generic Decorators tab or view, including `?tab=deployments` opening it filtered to `deployment`.

- Hub’s web app no longer has any list of all of a version’s decorators (ADR 0013 updated). They show as `decorator-views` overlays, in extension `designer-tab` or `detail-panel` UI, and in the details drawer for the selected element.
- **Show decorators** on a legend row (CALM diagram and lenses) lists that view’s decorators, including ones no badge shows. It replaces “View all”; `openDecoratorView` now selects the view.
- Visibility gap (per the PR): a type with no view, or a view with nothing on the diagram, has no legend row; a decorator naming no element then shows only through the API. The PR asks maintainers about this; the discussion shown records no answer.
- URL contract: `?tab=decorators` and `?tab=deployments` open the Diagram tab, dropping `type` and `schema`.

6 December 2026, integration 140 (#3967, approved; closes #3964). Source: 739da755024db82e07d85f63564d27fdbdcd7768.

- Contract: a decorator `target` naming an architecture with no version (`/api/calm/namespaces/{ns}/architectures/{id}`) now applies to every version. A read for a version target (REST and MCP) returns both kinds; a read for the architecture target returns only the unversioned ones. MongoDB and Nitrite share `DecoratorTargets.matching`; GitHub mode still returns no decorators.
- Targets otherwise match as exact strings, with no write-time check of the form. The web app reads the numeric id with the version as `1-0-0`; other forms are stored but not shown there.
- Consumers reading by version must expect decorators not specific to that version.
- Patterns are not covered (left open in #3964). No schema, write-rule or storage change.

6 December 2026, integration 141 (#3968, approved; closes #3965). Source: 3d151177d6e8931ed6467d41c5ce7ef2140f3d03. This supersedes, for designer tabs and detail panels only, the 064 rule that their routes must be `GET`.

- Manifest contract (`hubApi` still 0): a `designer-tab` or `detail-panel` may name a `GET` route or a `hubData` route (084 limits: `readOnly` `POST`, `read` scope, resource in the path). Screens and landing cards still need `GET`; other `POST` routes are still refused. An older Hub should refuse such a manifest at start-up (inferred from the old loader rule).
- Data: Hub replaces the body with the `hubData` body, so these services need no Hub account. Context, including `selectedElement`, still arrives in the query. Proxy unchanged.

6 December 2026, integration 142 (#3988, approved; closes #3973). Source: a6fd75ff2e2aec6afa56be8d7c75dbb0994ce437. Adds to the 098 chat notes and qualifies the 091 URL contract.

- Chat also shows in the inspector beside an architecture or pattern, with the same route, request and server checks.
- Consent: in that pane, **Share** (version and selected node) is **on by default**, so one send or suggestion click discloses them. An opt-out holds across panes until reload. The `/chat` page stays opt-in. Pane conversations are per chat entry and version, in memory only.
- Contract (`hubApi` still 0): `chat` entries only may set `opening` (500 chars) and `suggestions` (4 × 200). Replies may send a `suggestions` event with the same limits; Hub drops invalid ones. Opening and unclicked suggestions never go to the provider as history. Older Hubs refuse manifests with the new fields.
- URL: a Hub link to the resource version on show keeps the open `lens` and its parameters.

6 December 2026, integration 144 (#3993, approved; closes #3086). Source: 1be99c0d061b2141b850d896330aa3b8a5de4234.

- Trust boundary (GitHub mode): an existing clone is fetched with the service token only if `origin` resolves, `insteadOf` included, to exactly `<calm.github.oauth.base-url>/<repo>.git`. The fetch then uses that checked URL and only the configured branch.
- Default `calm.github.clone-directory` is now `${user.home}/.calm-hub/clones`, not `/tmp/calm-hub-clones`. Containers must set a writable directory (documented); the native image sets the old `/tmp` path. Only the Hub user should be able to write to it: other planted git settings (such as `http.sslVerify=false`) are not checked.
- Lifecycle: a changed repository mapping is refused until the operator deletes the old clone. A branch missing on the remote now fails the fetch instead of resetting to the stale ref.
- Gap (source reading, not tested): the registry rebuild still scans every configured clone path, so a refused clone’s files can still be listed and served. The check protects the token, not content integrity.
- Open: some malformed branch values can still abort the sync for all namespaces (#4005).

6 December 2026, integration 146 (#3989, approved; closes #3975). Source: e2a1a304e40709de66f34327548a5dbe5b9b3d31. Adds to the 063/064 identity notes and the extension contracts.

- Identity: a route with `callerPermissions: true` gets a signed `perm` claim, `{namespace, actions}` (`read`, `write`, `admin`). It needs `{namespace}` in its path and `send-identity` on, else Hub does not start. It uses the permission checker's rules: global admin or auth off gives all three; public read gives `read`.
- `perm` is for showing actions, not for enforcement: Hub still checks the route scope and the backend must check each write. It is filled for any scope, so it can name a namespace that the scope did not check (`ns` absent). It ignores read-only Hub, so can list `write` there (both from source, not tested).
- Contract (`hubApi` still 0): a `screen` entry may set `menu: false` (only links open it). Replies may set `heading` (screens only; one line, 200 characters), `contents`, and `section` blocks (unique `id`, at most 2 levels).
- Compatibility: an older Hub should refuse the new manifest fields (inferred from the strict schema). The #3975 claim that it also refuses new reply fields does not hold (source reading): its UI ignores `heading` and shows `section` as an unsupported block.

7 December 2026, integration 149 (#3996, approved; closes #3971). Source: 961ba93747a1f045c963bcb590d507bbbd101fe3. Adds to the 093 form contract (`hubApi` still 0).

- Options: a `choice` has exactly one of `options` or `optionsFrom: {route, query}`. The route is a `GET` `readOnly`, non-dedicated route, called through the generic proxy with the form target and typed text; `query` cannot be a context name. Hub holds no list and checks only one line of text (at most 1000 characters), so the backend must validate the value. Typed text reaches the extension before any submit or confirmation.
- Saved values: a `form` block may carry `values`. They belong to the context target; a different picked target gets defaults, and a pinned draft keeps its own target’s values.
- `fixedTarget` (screens) removes the target chooser. It is a UI restriction only, not Hub enforcement (093 context trust stands). An already pinned draft keeps its target after a context change, with a notice.
- Replies and fields: a `2xx` form reply may name a `next` link. Hub removes it if invalid or naming an unreadable namespace (another `ExtensionDestinations` caller; qualifies 099). Forms may have no fields.
- Compatibility (source reading, not tested): an older Hub should refuse manifests with `optionsFrom` or empty `fields` (strict schema), but its web app ignores block `values` and `fixedTarget`, showing defaults and, on screens, a chooser. This differs from the #3971 claim that it refuses new block fields.

7 December 2026, integration 150 (#3997, approved; closes #3974). Source: 8e9f70b0178193172bd6c934cae014d960bc3a3c. Adds to the 093 and 149 form contracts (`hubApi` still 0).

- Contract: a form `file` field has `accept` (1–10 types; only PDF, PNG, JPEG, GIF, WebP, plain text, CSV), optional `maxBytes` and `multiple` (up to 5); no default, and block `values` are ignored. Files travel as base64 `{name, type, size, content}` in the existing JSON form endpoint, not multipart.
- Trust: Hub checks canonical base64, size, type and name. Type checking is only a signature or text check, not content validation or scanning; the backend must treat content as untrusted and the name as display text, never a path.
- Limits: files must fit the extension's `max-request-bytes` with a per-form reserve, else Hub does not start. Omitted `maxBytes` is filled from the remaining room (default 1 MiB allows about 750 KB).
- Storage and audit: Hub does not store or log files. Audit entries gain `files` (`field:type:size`, never name or content), in MongoDB and Nitrite. `readOnly` form routes still write no audit entry, and read-only Hub skips the audit store (source reading).
- Compatibility: an older Hub should refuse such a manifest (inferred from the strict schema).

7 December 2026, integration 151 (#3961, approved; part of #2856). Source: 04356c23dccd20c469cad7559a4c0801c39d457a. This closes the name-based latest gap (133), the missing web app part (134, 136), and qualifies the timeline rules (010, 040).

- Contract: the architecture timeline endpoint (new `?includeArchived=true` opts out), `GET …/flows/{flowId}` and name-based latest now pass over archived versions. If no unarchived version is left (including an archived document), all versions are used.
- Stored timelines: an archived one no longer takes precedence (unless `includeArchived=true`); its version is chosen by the same rule. Its moments are returned as written, so they can name archived versions.
- Reads by exact version are unchanged. A new route that picks or lists versions must apply `CurrentVersions` or `ArchivedItems` (`calm-hub/AGENTS.md`).
- Web app: archive badges, Archive/Unarchive (needs `capabilities.archive` and namespace write) and “Show archived” on the namespace and search pages. Version lists and timelines cannot show archived versions yet (#3960).

7 December 2026, integration 152 (#3979, approved; closes #3954). Source: d43df438f3698613e8d20105a8a9b344152dc811.

- Layout contract: a container saved while folded is stored with position only (no width or height), including in shared default layouts. On opening, the web app sizes it from its nodes and pushes covered nodes aside. Nodes hidden by a fold keep their positions.
- Fold state is per browser (`localStorage`), not part of the saved layout. A push caused only by a sizeless stored container is not saved locally, so it does not override later shared layouts.

7 December 2026, integration 155 (#3998, approved; closes #3976). Source: d2153b8e431127c7bef5a830f8e4549a10ff99ea. Adds to the 093, 149 and 150 form contracts (`hubApi` still 0).

- Contract: `contributes.wizard` (1–20 steps), placed by a `wizard` block. The extension owns the data and progress; Hub stores no wizard data. Each step has either `fields` (no `file` fields) or `forms` (ids from `contributes.form`).
- Routes: a `GET` `readOnly` `state` route and a `POST`/`PUT`/`PATCH` save `route` (no `hubData`), both dedicated. They are called through `GET …/wizards/{wizard}/state` and `POST …/wizards/{wizard}/steps/{step}`. Saves follow form rules and add `step` to the backend body. A reply that Hub cannot read as state gives 502.
- Read-only Hub: the step path is a further exception to the method filter; a wizard with a non-`readOnly` save route is left out.
- Trust (source reading, not tested): order and `blocked` are UI guidance only. A step save does not read state, so the backend must enforce them. Form context trust (093) is unchanged.
- Drafts stay in memory, kept per wizard target.
- Gap (source reading, not tested): the loader does not require a step's form to have the wizard's target type, although `extension-blocks.md` says steps and state use one target.
- Compatibility: an older Hub should refuse such a manifest (inferred from the strict schema).

8 December 2026, integration 158 (#4034, approved; closes #4027). Source: 0493082605b8c5d291b63c7fd38d87ecd3aaae2f. Adds to the 146 `menu: false` contract and narrows the 084 `send-identity=false` exception.

- Contract (`hubApi` still 0): a `screen` may set `menu: "caller"`. It shows in the side menu and on the home card only if the extension's `menuRoute` reply (`{"screens": [...]}`) lists it. `menuRoute` must be a `GET` `readOnly`, non-dedicated route without path parameters; it and a `caller` screen require each other.
- Identity: Hub does not start with `menuRoute` and `send-identity=false`. The call goes through the generic proxy.
- Trust: this hides links only, not access. Hub does not interpret the reply; route scope still applies and the backend must check each call.
- Lifecycle: the web app hides `caller` screens while loading and after failure (retried on a later mount). It keeps a successful reply in memory and does not re-read it (source reading, not tested).
- Compatibility: an older Hub should refuse such a manifest (inferred from the strict schema).

8 December 2026, integration 159 (#4031, approved; closes #4024). Source: ce42f9a9d0f02c5951584b8d565de18e8319da3a. Adds to the 091, 092 and 155 contracts (`hubApi` still 0).

- Contract: `screen.params` also accepts `<wizard>.step=<step id>`. It is browser-only view state, never sent to the screen route. Step and table keys now share the limit of 12. `blocks.schema.json`, `destinations.ts` and `ExtensionDestinations` must agree.
- Compatibility: wizard and step ids are now limited to 64 characters in `extension.schema.json`, so a manifest with a longer id no longer validates.
- Behaviour: on a screen, a link, reload or Back restores the step; a blocked or unknown step falls back to the usual one with a notice. Designer tabs and detail panels ignore the key. Step input still stays out of URLs.

8 December 2026, integration 160 (#4030, approved; closes #4023). Source: 46f82ac3b4e7c98c034db0155e068547baba99b9. Adds to the screen-link contract and to 146 (`callerPermissions`) and 149 (`fixedTarget`) (`hubApi` still 0).

- Contract: a screen link’s `context` may be a full resource or a `namespace` alone, for an extension record that is not a CALM resource. The route then gets only `namespace` (query and `{namespace}` path), so it can use `read`/`write`/`admin` scopes and `callerPermissions`. Screens opened from the menu or home page still get no context. `blocks.schema.json`, `destinations.ts` and `ExtensionDestinations` must agree.
- Trust: unchanged. Links Hub passes on (search results, chat citations, form `next`) need namespace read; each route call is still scope-checked.
- A namespace alone is not a form target: it does not fill or pin the chooser, and `fixedTarget` forms and `resource`/`element` wizards say they need a target.
- Compatibility (inferred): an older Hub or web app rejects namespace-only links.

8 December 2026, integration 161 (#4032, approved; closes #4021). Source: e8002acbdef8673796685c1a95d41ba5e5828a84. This supersedes the 150 list of file types (`hubApi` still 0).

- Contract: `accept` may also list `.pptx`, `.docx` and `.xlsx` media types. An Office file name must end in the matching extension (ASCII case ignored). Legacy `.ppt`, `.doc`, `.xls` are not supported.
- Operator setting: `calm.extensions.file-types` can only narrow the types; unset or empty allows all. Hub does not start if it names an undetectable type, or an enabled extension accepts a type it omits. The web app uses the field's `accept`.
- Checks (Hub and web app must agree; shared `extensions-test/office/cases.json`): read the ZIP directory, never unpack; require `[Content_Types].xml` and the main part; require one plain archive (no ZIP64, split, comments, duplicates, overlaps or stray bytes); refuse `vbaProject.bin` and Excel macro sheets.
- Trust limit: this is by part name only, so it does not prove there are no macros or other active content (a renamed VBA project passes), despite #4021 saying macros are refused. Unpacked size is not limited. The backend must treat content as untrusted, limit unpacked size if unpacking, and save with the extension of `type`, not of the name.

8 December 2026, integration 162 (#4033, approved; closes #4026). Source: 00d5d1c5c3bd76394050e48f58f826cb48ca1d48. Adds to the 098 and 142 chat notes and qualifies 142's "one send or suggestion click discloses them" (`hubApi` still 0).

- Contract: a `chat` entry may set `opensConversation`. Its route then gets an opening request (`messages: []` plus `context`) and streams the reply as usual. Hub accepts empty `messages` only for such an entry with a `context`; other checks and audit are unchanged. The reply returns as history, so `messages` can start with `assistant`. Manifest `opening` still never does. Older Hubs refuse the new field.
- Disclosure: with Share on (the pane default), picking the chat tab or reopening the inspector on it, with no conversation yet for that version, sends the architecture without a send or suggestion click. So does a pane New conversation on that version (source reading). Moving to another version with chat open sends nothing automatically (narrows #4026; review fix). `/chat` stays opt-in, but ticking Share before the first message sends at once.
- Failure: an opening that fails or ends empty shows the manifest `opening`; partial text stays. Opening Retry requires Share on.

8 December 2026, integration 163 (#4042, approved; closes #4041). Source: d8215f1e42467d46485c6eb3ebf50033205852a9. Extends the 158 `menu` contract to `chat` entries (`hubApi` still 0).

- Contract: a `chat` entry may set `menu` (`true` default, `false`, `"caller"`), controlling its side menu and home card link. The `menuRoute` reply is now `{"screens": [...], "chats": [...]}`, each list optional and separate because ids can collide. `menuRoute` and a `caller` screen **or chat** require each other; the other 158 route, identity and lifecycle rules apply.
- Trust: hides links only. Search, the inspector and `/chat` still open the chat; scope checks and audit are unchanged.
- Compatibility: an older Hub should refuse a chat `menu` (inferred from the strict schema).

9 December 2026, integration 164 (#4043, approved; closes #4040). Source: 85743426bf0ff3bc120a7e96ce3ee6c9ade5a796. Adds to the 098, 142 and 094 inspector notes (`hubApi` still 0).

- Contract: a `chat` entry only may set `companion`, the route of a `designer-tab` in the same extension; otherwise the manifest is refused at start-up. The inspector chat shows that tab above the conversation, under the tab's applicability and selection rules. `/chat` has no companion.
- Disclosure (source reading): the companion starts shown and calls its route when the inspector chat shows, whatever **Share** says. For a `hubData` route (141), this can send resource data to the extension without a chat send.
- Lifecycle: it loads only while the chat shows and it is not hidden; once visited, its state survives viewing another inspector view or closing the inspector.
- Compatibility: an older Hub should refuse a manifest with `companion` (strict schema).

9 December 2026, integration 165 (#4047, approved; closes #4046). Source: 216b83a81ca01b7f98e3360137e20fba40849aca. Adds to the 094, 162 and 164 notes (`hubApi` still 0).

- Manifest contract: optional top-level `inspectorWidth` (integer 320–1600), the inspector’s opening width for that extension’s views and, for the chat provider, its chat. Hub still caps it at 60% of the window. Older Hubs refuse the field. User resizes (inspector per extension, companion 10–80%) last for the session.
- Lifecycle: the open inspector tab and chosen view per extension are now kept per history entry in session storage (last 50), not the URL; reload, Back and Forward restore them. This supersedes “in memory only” for these. Conversations stay in memory.
- Disclosure (source reading, not tested; qualifies 162): a reload can restore the chat tab with no click. Share resets to on, so an `opensConversation` entry then sends the architecture automatically, even if the user had opted out before reload (the PR states only that the opening is sent again). A restored chat also loads its companion, shown.

10 December 2026, integration 166 (#4058, approved; closes #4051). Source: 16cfb3f095f674f490d09791c79b577efc2b6956. Adds to the 158 and 163 `menuRoute` contract (`hubApi` still 0); for chats with `availability` only, supersedes 163’s “Search, the inspector and `/chat` still open the chat”.

- Contract: a `chat` entry may set `availability: "caller"`. No chat surface (menu, home card, inspector, search, `/chat`) then shows it unless the `menuRoute` reply lists it in `chats`. It is separate from `menu`; menu and card links follow both. It needs a `menuRoute`, which it alone can justify; the 158 route and identity rules apply.
- Trust: UI hiding only, not access control. Route scope still applies and the backend must check each message.
- Lifecycle: the chat stays hidden while the reply loads or after it fails; `/chat` says which, or that it is not available. A `/chat` start page waits for the reply within the existing start-page wait. A successful reply is still not re-read (158; source reading).
- Compatibility: an older Hub should refuse the field (inferred from the strict schema).

10 December 2026, integration 167 (#4060, approved; closes #4048). Source: 5abe0a65b4be7819992a06864817fca506ac07d5.

- Contract (`hubApi` still 0): any enabled extension may propose an architecture (only that type) in a form or wizard `2xx` reply, a chat `proposal` event or a `proposal` block, with no manifest opt-in. The extension needs no Hub account or write grant. The browser holds the proposal until the user saves or leaves.
- Endpoints: `POST /api/calm/extensions/{id}/proposals/check` (authenticated, no grant; a further read-only Hub exception) and `…/save` (caller's namespace `WRITE`; refusals audited; 405 on read-only Hub). Neither calls the extension. Both cap the body at its `max-response-bytes` plus a small envelope.
- Save: name-based write path, so `createdBy` is the user and releases cannot be overwritten; snapshots can. It writes the request's title and description to the architecture. Hub gets no `baseVersion`, so there is no server-side stale-write check; only the UI warns.
- Validation: proposal check and save require a bundled release named by `$schema`, checked against its `core.json`, not `calm.json`.
- Provenance: version `metadata.calm.proposal = {extension, targetChanged}`, written with the content; a later non-proposal content write clears it.
- Trust (source reading, not tested): provenance is caller-asserted. Hub does not verify that the named extension sent the document or target, and the staged audit entry does not name the extension.

10 December 2026, integration 168 (#4055, approved; closes #4053). Source: fe378a97a4e12992d9f56007f1eacfe7453e9adb. Adds to the 164 companion note and widens the 092 refresh trigger (`hubApi` still 0).

- Manifest contract: a `chat` entry with a `companion` may set `refreshCompanion`: `never` (default) or `after-reply`; without a `companion` Hub refuses it. An older Hub should refuse the field (inferred from the strict schema).
- Lifecycle: with `after-reply`, each inspector reply ending in `done`, including a streamed opening, refreshes the whole extension as a confirmed write does; error and Stop do not. Hidden views load when next shown. `done` is not proof of a write.
- Limit (source reading, not tested): only the pane on show is watched, so a reply finishing after a move to another version triggers no refresh.
- Difference: #4053 and the merge message's first paragraph say only the companion reloads. The review fix, docs and merged code refresh the whole extension.

10 December 2026, integration 169 (#4057, approved; closes #4050). Source: 79aed6bd2d116aa11b4d2c7d943ba0ac7587ca65. Adds to the 098 chat and 150/161 file notes (`hubApi` still 0).

- Manifest contract: a `chat` entry may set `attachments` (`accept`, optional `maxBytes`, `max` 1–5, default 1). The 150/161 type, byte, name and `calm.extensions.file-types` rules apply. An older Hub should refuse the field (inferred from the strict schema).
- Message contract: user messages may carry `attachments`. Only the last one sends `{name, type, size, content}`; earlier ones send `{name, type, size}`, with content refused. Those history values reach the backend again but are not checked against any real file (source reading). The 150 untrusted-content rule applies.
- Limits: one message’s files must fit `max-request-bytes` less a reserve (text counted at 6 bytes per character), else Hub does not start. History and shared context can still cause 413; the web app then returns the files to the draft.
- Storage and audit: Hub does not store or log files. The chat `READ` entry adds `type:size` of the last message’s files, never name or content; read-only Hub still skips the audit store.

10 December 2026, integration 170 (#4037, approved; closes #4005). Source: 62b77f64d415b1624a3e68fbd0258c42e8fae234. Closes the “Open” malformed-branch item in the GitHub-mode trust boundary note.

- Lifecycle: an invalid branch name or a runtime exception in one namespace’s clone or pull now fails only that namespace; the others still sync.
- Config contract: startup skips, with a warning, an entry with a blank repository or an empty or invalid branch. Only an omitted branch field defaults to `main`, so `ns|owner/repo|` is no longer accepted as `main`.
- Limit (source reading, not tested): a skipped entry is not registered, so it does not make Hub `DEGRADED` or `FAILED`. The earlier gap about serving a refused clone’s files is unchanged.

10 December 2026, integration 171 (#4056, approved; closes #4052). Source: ef65a31ca165d10bd160c450c114ae2ade988ec4. Adds to the 098 chat notes (`hubApi` still 0).

- Reply contract: a chat route may send `status` `{"text": "..."}` (1–200 characters, not blank, no control character); Hub drops invalid ones. It shows, and is announced, only while the streaming reply has no text. A `delta` with text or the end of the reply clears it. It is not part of the reply or history. Older UIs ignore it.
- Lifecycle: a status can be sent to avoid the idle timeout during slow steps; `max-stream-seconds` still applies.
- Difference: the PR description says an empty first `delta` also ends the status. The review fix, docs and merged UI code keep it until a `delta` has text.

10 December 2026, integration 172 (#4059, approved; closes #4049). Source: 812cc00f70021ae6c60fdfbfaa366626fd4c2a5f. Supersedes the “no `hubData`” rule for chat routes (098) and, for `hubData` routes, “resource in the path” (084, 141) unless `document` is used. Adds to the 142 and 162 disclosure notes (`hubApi` still 0; no storage change).

- Contract: a chat route may declare `hubData`, except `document` (`context.document` already holds it; #4049 had listed it as usable). A context may be a namespace alone; the namespace page links to `/chat`, where sharing stays opt-in.
- New values `patterns`, `standards`, `interfaces`, also for other `hubData` routes: latest non-archived version (snapshot only if no release) from the namespace, then readable parents; 50 per type. A non-chat route needs `{namespace}`, plus resource type and id only for `document`.
- Limits: lists share the remaining `max-request-bytes` in manifest order; `truncated` (chat: `hubData.truncated`) names cut lists. Other data is not cut, so 413 remains possible. A store failure reading these lists is 503, never an empty list.
- Trust: Hub reads with the caller’s scope for the checked context namespace; nothing shared means no `hubData`. Audit names only that namespace (and resource), not the parents read.
- Disclosure (source reading): where Share is on by default (142 pane), a send, or a 162 automatic opening, now also sends the route’s `hubData`, including parent documents. The share notice names it.

12 December 2026, integration 173 (#4072, approved; closes #4070). Source: 314388f7af5481142c95b79f0dce87ed9dcdf990. Supersedes the 1.3 statements about current releases and generated timelines (008, 010, 023).

- The npm packages now supply releases 1.0 to 1.4, and Hub’s file index lists 1.4. Generated architecture timelines name CALM 1.4. The Nitrite seed loads every copied release, so it includes 1.4 (source reading; Mongo seed not checked).
- Shared contract: the calm-models decorator type follows 1.4: `applies-to` is optional (missing or empty means the whole target) and `target-type` also allows `flow` (a flow document naming its architecture in `architecture-url`). No Hub decorator code changed; Hub’s handling of these cases was not checked.
- Not included: tool support for branching timelines or removal of relationship `protocol`.

17 December 2026, integration 189 (#4134, approved). Source: 50df6ac89055f3e7c296f92c369940c0129ede88. Supersedes the “Node 26.0.0 or newer” platform statement.

- Minimum platform: the project (root `engines`) needs Node `>=26.15.1 <27.0.0-0 || >=27.0.0-alpha.0.4.0`, for CVE-2026-143945 (V8 `JSON.parse` memory corruption, as the PR describes it). `.nvmrc` pins 26.15.1, which the Hub Maven build reads; npm is now 11.21.3.
- Extension services: c4 and ea-layers still support Node 22.12+ below 26, but now exclude affected 26.x and early 27 alphas. Their images and the quick-start key job use `node:26.15.1-alpine`.
- The CLI and calm-server `engines` apply the same exclusion while keeping their older supported versions.

18 December 2026, integration 190 (#4132, approved; closes #4130, step 3 of #4124). Source: 45cfb2f2f3b450b59c70f2e5000ae297934465e4.

- Dependency: Hub’s web app now takes CALM diagram layout and routing rules from `@finos/calm-diagram/layout`, shared with the docs SVG renderer. Change them there. Folding, dragging, saved layouts, comparison and reroute workers stay in `calm-hub-ui`.
- Build and release: build `calm-models` and `calm-diagram` before the UI. Hub image workflows and release paths watch `calm-diagram/src/layout`, its `package.json` and `tsup.config.ts`; `calm-diagram` is now a Hub release scope. Keep these paths aligned if Hub uses more of that package.
- Contract: `layoutGraph` has no default time limit and arms one only for a finite `timeLimit`; Hub passes the 10 s limit itself. A timer cannot stop ELK on Node’s calling thread.

20 December 2026, integration 192 (#4138, approved; closes #4136). Source: 687b5205db716d11559db5c885df30c47a0e0267. Extends the 190 dependency.

- Dependency: Hub’s web app now also takes node type icons and colours from `nodeTypeStyle()` in `@finos/calm-diagram/packs`, shared with the docs renderer. Change them in the packs; Hub’s own node type palette is gone. Pack types need `initAllPacks()`, which Hub runs on loading `theme/helpers.ts`; unknown types get a grey fallback.
- Build and release: all four Hub image workflows and the Hub release paths now also watch `calm-diagram/src/packs`.
- Trust: Hub injects pack SVG strings as HTML. This relies on packs being build-time code, never user or extension content.

21 December 2026, integration 195 (#4170, approved; documentation only). Source: a96213f04af72715da83f8da2215433eaf918efe. Supersedes only the `applies-to` sentinel of ADR 0015 (081 note); the rest of 0015 stands, still unbuilt.

- Decision (ADR 0024, Accepted): Hub’s writers, including the future `validation` writer, omit `applies-to` for the whole target. Hub reads missing, empty, or only the `target` version URL as the whole target. Stored decorators are not rewritten. A finding’s `subject` may still be the version URL.
- Not built by this merge: no code changed. Whole-architecture display in the UI is #4074.
- Difference (source reading, not tested): the ADR says Hub already accepts a missing `applies-to`, checking only that it is a string array. That omits `$schema` validation: the bundled control-evaluation and deployment Standards extend the CALM 1.3 decorator, which per ADR 0015 requires at least one item. So an empty list is refused for them, and probably a missing field too (1.3 meta-schema not read). Check this before relying on omission with those `$schema`s.

22 December 2026, integration 199 (#4197, approved; closes #4107). Source: 38398ec5101c6741852be560767e097ccdf96339. Corrects the “name-based write path” statement in the 167 note.

- Contract (`hubApi` still 0): a proposal save to a numeric id with a name still saves on the name. With no name, it now adds the version through the numeric id (previously 409), with the name-based version rules and provenance. It does not give the architecture a name. A number matching no architecture is 404; GitHub mode returns 501 for this path. The new version's `Location` is under `/api/calm/…`.
- Lifecycle (source reading, not tested): this lets unnamed architectures hold `-SNAPSHOT` versions; numeric REST version writes still refuse that suffix.

23 December 2026, integration 200 (#4198, approved; closes #4108). Source: 2a68d4194a322506acf7c6d75b8a44a6e832c3e2. Supersedes 167's “the browser holds the proposal until the user saves or leaves” where apply is on (`hubApi` still 0).

- Contract: per-extension operator setting `calm.extensions."<id>".apply-proposals=snapshot` (off by default, only value). Only the chat provider's extension may use new `POST /api/calm/extensions/{id}/proposals/apply` (`proposal`, `conversation`, `undo`); refused on read-only Hub. It writes with the caller's namespace `WRITE`, no review.
- Trust: the pane's **Apply changes** is on by default. Matching the shared version, first proposal only, and never an opening or `/chat`, are UI rules (from AGENTS/docs). The server cannot verify the proposal came from the extension; `conversation` is client-supplied, not an access check.
- Lifecycle: architectures only, never a release. It saves over the base only if that snapshot's `calm.proposal` has this extension and conversation with `applied: true`; otherwise it takes the next free minor `-SNAPSHOT`. `calm.proposal` gains `conversation`, `applied`.
- Undo writes the returned `before` back over the own snapshot (it does not delete the version). It skips schema and `max-response-bytes` checks; Hub does not verify the document is that `before`.
- Difference (source reading, not tested): docs say Hub never saves over another writer's snapshot, but for an own snapshot the ownership check and overwrite are separate steps, so a concurrent write between them can be lost.
- Known limit: applying to an unnamed architecture can store the list's placeholder as its name (qualifies 199's “does not give the architecture a name” for apply; deferred to #4204).
