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

## Correction, 24 October 2026

Source: b142fd9e2ce0cea01fbc4ea142d892364c96e09f (PR #3437, approved by markscott-ms). The npm packages now supply releases 1.0, 1.1, 1.2 and 1.3. The Hub build bundles 1.3 as well, through `versions.txt` and `1.3/files.txt`, and Hub serves the 1.3 schema. The statement above about releases 1.0 to 1.2 applies only before this change. The other constraints above are unchanged.

## Team note, 24 October 2026

Source: 8641908bc71d33a56168bf1e622c6b2d04d7519c (PR #3435, approved by markscott-ms, part of step 5 of #3240).

- CALM Hub seeds the released decorator standards in `finos.calm`: `deployment/` (deployment and Kubernetes, tag `standard-deployment-v1.0`) and `control-evaluation/` (tag `standard-control-evaluation-v1.0`). The files are byte-identical to their tags. This supersedes the seed that read `calm/draft/2026-03`.
- `create_standards` seeds each subdirectory through the numeric API. `deployment/` is first, so the deployment standard keeps id 1. The name-based seed does not read subdirectories.
- Seed decorators name the released standards. `finos-pattern-1-deployment` is removed. The observability decorator has no `$schema`.
- The standard `$id` URLs return 404 until calm-schema publishes `standards/*`. The calm-schema credentials cannot write there (P1).
- The copies in `mongo/standards/` are a temporary manual exception. How CALM Hub gets standards later is open in #3434. That proposal has no approval, so it does not authorise a change.
- Read-only images copy all of `mongo/standards/`.

## Correction, 24 October 2026 (timelines)

Source: b19d99b0fe97af4ab57a205d36be02a3f9a15519 (PR #3440, approved by markscott-ms). Generated architecture timelines refer to CALM 1.3. The statement above that they refer to CALM 1.2 applies only before this change. A Hub test requires `TIMELINE_SCHEMA` to name the last release in `versions.txt`. In the Hub UI, a decorator's `schema` is optional. The other constraints above are unchanged.

## Team note, 25 October 2026

Source: 4dabad5e9242f09a419bf0ad8f6aae54ab5bbef2 (PR #3468, approved by markscott-ms, partial step 6 of #3240).

- Hub no longer seeds or serves the release candidates `1.0-rc1` and `1.0-rc2`, or the draft `2025-03`. `/calm/schemas` lists releases 1.0 to 1.3 and draft `2026-03`. A document that declares a removed schema does not resolve in Hub.
- Step 6 is partial. Draft `2026-03` stays until #3464 merges. calm.finos.org still serves the removed schemas until a later step.
- The other constraints above are unchanged.

## Team note, 25 October 2026 (served `$id`)

Source: f241413b9b8c8d55ad3e5fa2388d5cb47eb17c77 (PR #3461, approved by markscott-ms, fixes #3445).

- The read-only images set `CALM_HUB_BASE_URL=https://hub.calm.finos.org`. They serve the `$id` of each name-based document under that base. An operator can set another base with `-e CALM_HUB_BASE_URL=<url>` when they run the image.
- Other images keep the default `http://localhost:8080`. The EC2 compose file sets the same base, but it takes effect only when someone runs `docker compose up -d` on the host. The image setting is the control.
- The other constraints above are unchanged.

## Correction, 26 October 2026

Source: 4f26674bb71eebd1bc2d055e3930694a296d35cc (merge of PR #3376, reviewed by markscott-ms and rocketstack-matt).

- GitHub mode treats `standard-nodes/`, not `building-blocks/`, as Standards. Files in `building-blocks/` are no longer read as Standards. The statement above that GitHub mode treats `standards/` and `building-blocks/` as Standards applies only before this change.
- GitHub mode still serves `.md` files as Standards. Removing that and the `standard-nodes/` alias is open in #3228. That proposal is not approved as a decision here, so the alias and the `.md` Standards stay until a later change.
- The other constraints above are unchanged.

## Team note, 26 October 2026

Source: 732edbf02e193618bf0c22d95db2c016f255c1bd (PR #3496, approved by markscott-ms, step 6 of #3240).

- Hub no longer loads or serves draft `2026-03`. `/calm/schemas` lists releases 1.0 to 1.3 only. A document that declares a removed schema does not resolve in Hub. This supersedes the 25 October note that listed draft `2026-03`.
- The Mongo and Nitrite seeds and the read-only image builds no longer read `calm/`. `CALM_SCHEMA_BASE_PATH` is removed. The released schemas come only from `target/calm-schemas/release`.
- `init-nitrite.sh` no longer accepts `-s, --schema-path`. A caller that passes it gets "Unknown option".
- The standard `$id` URLs are live. calm-schema published `standards/*` on 26 October 2026 (status of #3240). The 24 October note that they return 404 is out of date.
- Known gap, not changed here: #3495 is open. Some seed documents and one Cypress fixture still name the removed 2024-04 and 2024-10 drafts, so they do not validate.
- The other constraints above are unchanged.

## Correction, 26 October 2026 (seed drafts)

Source: ed5b066203b39b816c3cb723470039c945724b89 (merge of PR #3510, approved by markscott-ms, closes #3495).

- The known gap above is closed for the files in #3495. `init-mongo.js` and the Cypress fixture `update-account-flow.json` no longer name the 2024-04 or 2024-10 drafts. The placeholder flows and architecture declare CALM 1.3.
- The traderx seed flow "Add or Update Account" still declares 1.2 with control keys that 1.2 does not accept. This merge does not change it (see #3469).
- `calm-hub/k8s/` is removed. Nothing in the repository refers to it. A replacement ConfigMap must come from the current `init-mongo.js` and mount the released schemas, because the script reads them from files.
- The other constraints above are unchanged.

## Team note, 9 November 2026

Source: ae174251590fbef79a4a99689f2c76a21605f553 (merge of PR #3631, approved by markscott-ms, PR 1 of #3608).

- `timelines` is a namespace resource type on the name-based API, `/calm/namespaces/{namespace}/timelines/{name}/versions/{version}`. A timeline needs a top-level `title`. The numeric-ID timeline endpoints still work.
- The name-based API accepts `-SNAPSHOT` timeline versions. Numeric-ID writes still refuse them, and numeric-ID reads accept them.
- Publishing a timeline release deletes its matching snapshot.
- Deleting a numeric-ID timeline also deletes its name mapping.
- Architecture timeline lookup matches a stored timeline that references the architecture by numeric or mapped URL. It reads each timeline's latest release, so a snapshot does not hide a release. It reads a snapshot only when no release exists.
- Timeline writes are unsupported in GitHub mode.
- The other constraints above are unchanged.

## Team note, 13 November 2026

Source: 684eff8af154c2a33cc52b9821c1c7b1b7f30192 (merge of PR #3690, approved by rocketstack-matt, part of #3075. It makes ADR 0018 Accepted.)

- Personal namespaces are off by default (`calm.namespaces.personal.enabled`). `PUT /api/calm/me/namespace` creates `users.<segment>`, with `.`, `@` and `_` changed to `-`.
- The feature is off when auth is off, when Hub is read-only, in GitHub mode, or when the root `users` is missing or has no `*` read grant. Hub checks this on each request.
- The owner has an `admin` grant on the namespace itself. ADMIN on the root and GLOBAL_ADMIN do not count. Personal namespaces get no `*` read grant. This is an exception to ordinary namespace creation.
- Direct children of the root are reserved. `POST /api/calm/namespaces` and the MCP `createNamespace` tool reject them, for global admins too. An owner can create deeper namespaces.
- Creation makes two store calls and is not atomic. If the owner grant fails, Hub deletes the new namespace. A namespace with no grants can be claimed only by the principal named in its description.
- Deleting an empty personal namespace removes its grants, so another principal with the same segment can then create it.
- `calm.auth.allow-public-read=true` makes personal namespaces readable by all users. This is the existing public-read bypass.
- Difference, not resolved: a suggestion in a review approved by rocketstack-matt, to report a claimable namespace as not created, is not in the merged code. `GET` still returns `exists: true, owned: false` for it. No decision is recorded.
- Difference, not resolved: the PR says a `PUT` that creates nothing stages no audit entry. The 24 October note says the REST audit filter records successful PUT requests.
- Not decided or not built: the Hub UI card, the CLI, share links, and the starter architecture (#3689, a proposal without approval).

## Correction, 13 November 2026 (claimable personal namespace)

Source: f5898a249c8a0b056a25ba511c8974a4a65684da (merge of PR #3692, approved by rocketstack-matt, first parent 0dd8d9c6f6edc3ad31f44baa4b6f8c83a9be9901).

- `GET /api/calm/me/namespace` now returns `exists: false`, `owned: false` for a namespace that has no grants and that the caller's own create left unclaimed. A `PUT` claims it. This resolves the difference in the 13 November note above. `exists: true, owned: false` now applies only to a namespace that another principal owns.
- The Hub UI card for personal namespaces is built in the same PR. It does not change a contract.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 13 November 2026 (read-only MCP writes)

Source: cc61052d9e89b2d10a06cc505b70e29f3632b12f (merge of PR #3699, approved by markscott-ms, part 1 of 19 of #3396).

- On a read-only Hub (`calm.readonly=true`), each MCP tool that changes data returns a tool error. Read and search tools still run. The REST read-only filter does not cover `/mcp`, so this is the MCP equivalent.
- The read-only check runs before the permission check. A tool with no permission annotation and no `@Authenticated` counts as a write.
- The REST audit filter does not record these refusals.
- `tools/list` still lists the write tools on a read-only Hub. Hiding them is a planned follow-up, not merged, and no decision is recorded.
- The other constraints above are unchanged.

## Correction, 13 November 2026 (starter architecture)

Source: a4d2a9ca34a22aa181b56a06260845bcebae0d29 (merge of PR #3694, approved by rocketstack-matt, closes #3689; first parent 34b995680031519162ad2a7920db89877c339a12).

- On create, Hub also writes `my-architecture` version `1.0.0` as the owner, after the owner grant. This is a third write. The "two store calls" statement in the 13 November note is out of date.
- The starter write is best effort. A failure is logged and `PUT` still returns 201, so a namespace can exist without it. The write is internal, not a REST request, so the REST audit filter does not record it.
- Content deletion requires global admin. So a new namespace is not empty while the starter exists. The "deleting an empty personal namespace" reclaim path then applies only when `calm.namespaces.personal.starter-architecture=false` or after a global admin deletes the content.
- The starter depends on `META-INF/calm-schemas/versions.txt`. With no release listed, Hub skips it with a warning.
- The actor node and the description hold the principal name. With `calm.auth.allow-public-read=true`, all users can read them.
- Decision status: the approved, merged PR is the decision. Issue #3689 still shows "Design reviewed and approved" unchecked. No other decision is recorded.
- The other constraints above are unchanged.

## Team note, 13 November 2026 (group grants)

Source: 1bec366348281a58ec4ce0968634ceaa08fc18fa (merge of PR #3682, approved by rocketstack-matt, part of #3681).

- A user-access grant can name a group (`subjectType: group`). A grant with no `subjectType` is a user grant. The unique indexes are unchanged, and user lookups exclude group rows.
- Group membership comes from `calm.auth.groups.provider`: `none` (default, so group grants give no access) or `ldap`. A deployment can replace the resolver with its own `GroupMembershipResolver` bean. Only direct membership counts.
- Group grants are checked only when user grants deny. On a directory error, uncached groups are denied and nothing is cached. Groups cached as members keep access until `cache.positive-ttl` expires. This is a temporary exception to fail-closed behaviour.
- Group grants can be namespace, domain or GLOBAL admin. This supersedes "only a named user can be an admin" above. The wildcard `*` is still not an admin, and it is not a valid group name. A member of a GLOBAL admin group bypasses the checks and can delete content.
- The user-access APIs accept `subjectType`. `/user-access/current` includes group-derived grants.
- LDAP uses the UnboundID LDAP SDK 7.0.5, a new runtime dependency. Native images refuse `provider=ldap` at startup. Invalid LDAP settings stop startup. `simple` bind over `ldap://` needs StartTLS. GSSAPI sets JVM-wide system properties.
- Membership and DN caches are in memory and are lost on restart.
- Issue #3681 still shows "Design reviewed and approved" unchecked. The approved, merged PR is the decision. Nested groups and the admin UI panels are not decided or built.
- The other constraints above are unchanged.

## Correction, 13 November 2026 (read-only MCP tools/list)

Source: fb766775a638eba87425dd4c670f30dd49d92451 (merge of PR #3721, approved by markscott-ms, follow-up to #3699).

- On a read-only Hub, `tools/list` hides each MCP tool that changes data, for all users. The 13 November note that `tools/list` still lists them applies only before this change.
- `tools/call` still refuses a hidden tool by name with the read-only error.
- A tool registered through `ToolManager` has no method, so it stays listed and must refuse writes itself.
- This is not a per-user filter. ADR 0014 still applies.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 13 November 2026 (oldest MongoDB)

Source: cec3df66ac6a5b80c17ccb9e028bf3c841230f8d (merge of PR #3700, approved by markscott-ms, part 2 of 19 of #3396).

- The oldest MongoDB that Hub supports is 5.0. Earlier docs said 4.4+. MongoDB 4.4 cannot store a decorator that has a `$schema`.
- The integration suite runs on `mongo:5.0`. The `calm.it.mongo-image` property selects another image. This does not decide #3396.
- The other constraints above are unchanged.

## Team note, 13 November 2026 (reserved decorator types)

Source: e4040ea72581394abbbc60921d2ff245560e31ca (merge of PR #3703, approved by markscott-ms, part 5 of 19 of #3396).

- An operator can reserve a decorator type with `calm.decorators.reserved."<type>".writers`. Only the listed principals can create or update that type, through REST or MCP. A namespace grant does not override this. Global admins are not exempt from it. Other callers get 403 (REST) or a tool error (MCP). No type is reserved by default.
- A reserved decorator is append-only. A `PUT` stores a successor (201, new id). The old decorator stays in its history, at `GET .../decorators/{id}/history` and in the MCP tool `getDecoratorHistory`. One request gives an `UPDATE` and a `CREATE` audit entry.
- Delete needs global admin and removes the whole history. It gives 409 if another write supersedes the decorator first.
- Decorators outside reserved types still overwrite in place. The statement above that updates overwrite in place applies only to them. Decorators still share one document per namespace, because #3639 is not done.
- Hub validates a decorator with a bundled `$schema` on write (400, at most 20 errors). A decorator with an unknown `$schema` is not validated. This adds a dependency on the bundled calm-schema files and on `io.vertx:vertx-json-schema`.
- Writes over 1 MiB give 413. Wrong field types give 400. In GitHub mode, decorator writes give 501 before these checks.
- Not decided or not built: #3639 and Hub-owned fields (#3716). Issue #3396 is a proposal with its design checkbox unchecked. This approval covers only the code in PR #3703. The PR lists differences from ADR 0017 (#3581). No decision on ADR 0017 is recorded here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 13 November 2026 (extension manifests)

Source: ef195db61ca6b2441cb40d651249f07290434ac8 (merge of PR #3704, approved by markscott-ms, part 6 of 19 of #3396).

- Hub reads extension manifests (`extension.json`, hubApi 0) at start up, from `calm.extensions.dir` and from the built-in classpath index (ADR 0012). Without either, Hub has no extensions.
- A bad manifest or setting stops start up, including a bad setting on a disabled extension. Only the build's built-in index and the operator's folder supply manifests. No API adds one. Settings are read at start up only.
- `GET /api/calm/extensions` lists enabled extensions for any signed-in user. It checks sign-in only, not namespace or domain grants. It never shows `backend-url`. On a read-only Hub it leaves out write routes that are not `readOnly`, and the commands and contributions that use them.
- Hub does not call extension services yet. `backend-url` is stored but unused, so no trust boundary to an extension exists yet. The identity assertion (#3706) and the proxy (#3707) are not merged.
- Native images include `META-INF/calm-extensions/**`.
- Difference, not resolved: ADR 0012 says an invalid manifest stops Hub. Merged code checks command `input` only for path parameters, and does not validate `input` or `output` as JSON Schema. The PR does not list this as a deliberate difference. No decision is recorded.
- Issue #3396 still shows "Design reviewed and approved" unchecked. This approval covers only the code in PR #3704. The UI extension points, the CLI and MCP exposure are not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 14 November 2026 (extension identity signer)

Source: d08d6bc39f655badd142fd12219be1b98dec6a73 (merge of PR #3706, approved by markscott-ms, part 8 of 19 of #3396. It makes ADR 0010 Accepted.)

- Hub signs a short-lived identity assertion for extensions (`typ: calm-ext+jwt`). It uses the JDK, with RS256 (RSA 2048 bits or more) or ES256 (P-256). A shared secret is refused. Keys are set in `calm.extensions.identity.*`.
- `GET /api/calm/auth/jwks` is public in every profile. It lists the public keys. It is an exception to the authenticated default. It is not a permission-checked REST request.
- Hub refuses a bearer token with `typ: calm-ext+jwt` in every auth mode, with a 401. An assertion is never a credential to Hub.
- Hub does not start if an enabled extension has routes and no signing key. The first public key must match the private key.
- The extension id `identity` is reserved.
- Hub sends no assertion yet. The proxy (#3707) is not merged. This updates the 13 November extension manifests note: #3706 is merged, and no outgoing call is signed.
- Difference, not resolved: `docs/docs/calm-hub/index.md` says Hub signs a JWT "for each call". No merged code path signs a call. No decision is recorded.
- The PR lists no native-image test for the signer.
- Issue #3396 still shows "Design reviewed and approved" unchecked. This approval covers only the code in PR #3706 and the status of ADR 0010. The proxy and the `jti` audit entry are not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 14 November 2026 (extension proxy)

Source: 55a173fbcb3b26ce17b91a55864173f70a06b0ee (merge of PR #3707, approved by markscott-ms, part 9 of 19 of #3396).

- Hub calls extension backends. `/api/calm/extensions/{id}/api/{route path}` proxies each route that a manifest declares. This supersedes "Hub does not call extension services yet" (13 November) and "Hub sends no assertion yet" (14 November). MCP tools do not use the proxy yet (#3712).
- Hub signs a short-lived identity assertion for each proxied call. It carries the caller's principal, extension, route, scope, the namespace or domain that the scope checks, method, path and query, and a hash of the body. Only a short list of request headers is forwarded. The caller's token and cookies never reach the backend. This resolves the 14 November difference about "a JWT for each call".
- Every route scope needs a signed-in caller, also with `calm.auth.allow-public-read=true`. Hub takes the namespace or domain only from the path.
- On a read-only Hub, `ReadOnlyRequestFilter` exempts only the proxy path. The proxy then allows `GET` and each `readOnly` route. Other JAX-RS paths still get `405` for mutating methods.
- Each call to a route that is not `readOnly`, including `GET`, writes an `EXTENSION` audit entry with the extension id, route id and `jti` when sent. New values: action `READ`, entity type `EXTENSION`, outcomes `FAILURE` and `UNKNOWN`. An older Hub cannot read these rows, so delete or archive them before a rollback. This is an operator exception to the append-only audit log.
- Hub does not start if an enabled extension has routes and `calm.auth.enabled=false`, unless `calm.extensions.allow-without-auth=true`. Use that setting for local development only.
- Per-extension or global limits apply to request and response size, connect and request time, and concurrent calls. A backend failure gives `502`, a timeout `504`, and a busy extension `503`. Replies are buffered. A `POST` with no JSON `Content-Type` gets `415`, also with no body. This applies to extension routes only.
- Backends read Hub's public keys from `GET /api/calm/auth/jwks`. Their `iss` must match `calm.hub.base-url`.
- Accepted by markscott-ms: an extension can receive data from a `users.<name>` namespace, or from any namespace with global read removed, and may store it outside Hub's access control. An admin of the `users` root can use an extension's write or admin route on every personal namespace under it.
- Not decided or not built: #3396 is still a proposal with its design checkbox unchecked. This approval covers only PR #3707. The MCP proxy (#3712) and the follow-up fixes (a JWKS fetch cooldown, and a backend `401` that becomes `502` and is audited as `UNKNOWN`) are not merged.
- Difference, not resolved: the PR does not say whether the REST audit filter also records a proxied `POST`, `PUT` or `DELETE`. The filter does not name the proxy resource. The 13 November difference on PUT audit entries stays open.

## Team note, 14 November 2026 (extension blocks)

Source: 670f4eb087b730246bf1faee52cc79920d1cc902 (merge of PR #3708, approved by markscott-ms, part 10 of 19 of #3396).

- The Hub UI renders the blocks that an extension route returns. The merged schema defines seven types: `markdown`, `keyValue`, `stats`, `table`, `cards`, `alert` and `links`. The PR text lists six.
- Hub serves the hubApi 0 blocks schema at `GET /api/calm/extensions/schema/0/blocks.schema.json`. It needs a signed-in caller, also with `calm.auth.allow-public-read=true`. Neither Hub nor the UI validates a reply against it. The UI accepts a reply when `hubApi` matches and `blocks` is an array. An unknown block type shows a placeholder.
- In the UI, Markdown skips raw HTML and shows images as alt text. External links must be `http` or `https`. A Hub link needs `namespace`, `type`, `id` and `version`, none of them `.` or `..`. Otherwise the link shows as text.
- A dropped file's node leaves the selection when the file goes away, so extension requests do not send it with the loaded architecture's identity.
- Decision status: the approved, merged PR is the decision for this code. Issue #3396 still shows "Design reviewed and approved" unchecked. The placements are interim. The PR says #3713 replaces them. The CLI and MCP exposure are not decided or built here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 14 November 2026 (built-in extensions)

Source: 2dc48b0981fba06513dcb6c2c9ab37f9805b5f44 (merge of PR #3709, approved by markscott-ms, part 11 of 19 of #3396. First parent 670f4eb087b730246bf1faee52cc79920d1cc902.)

- Hub ships two built-in extensions from the classpath index, `control-evaluation` and `deployment`. They are enabled by default. `calm.extensions."<id>".enabled=false` turns one off. Hub has these two extensions even when `calm.extensions.dir` is not set. The statement "Without either, Hub has no extensions" in the 13 November note applies only before this change.
- The hubApi 0 overlay schema adds optional `hide`, `key` and `time`, and no longer requires `default`. A bad built-in manifest stops start up, as with any other manifest.
- Cross-component dependency: the Hub UI draws decorator views from `GET /api/calm/extensions`. If the registry cannot load, the UI draws the bundled copy of both built-in views, even when an operator turned one off. The merged code does this. The PR does not decide it as a permanent rule.
- Issue #3396 is still a proposal with its design checkbox unchecked. This approval covers only PR #3709. Other extension points, the CLI and MCP exposure are not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 14 November 2026 (conventions)

Source: b45be1ed07c0d04469409952e042fa275a1e60db (merge of PR #3744, approved by markscott-ms, refs #3727. It makes ADR 0019 Implemented.)

- Hub has a convention resource at `/api/calm/namespaces/{namespace}/conventions/{type}`. Versions are immutable. Each namespace can name one default per type, and a child namespace inherits the nearest ancestor's default. `c4-mapping` is the only type. `GET /api/calm/convention-types` lists the types for any signed-in user, with no grant check.
- Permissions: creating conventions needs WRITE. Setting or removing a default needs ADMIN on that namespace. Reading the default needs READ on the requested namespace, and the existing rule also checks its ancestors. Conventions have no DELETE.
- Lifecycle: a namespace that holds a convention or a default cannot be deleted. So the empty personal namespace reclaim path also needs no convention or default.
- Storage: Mongo collections `conventions`, `conventionVersions` and `conventionDefaults`, with a unique index (schema version 17). Nitrite has the same stores. In GitHub mode, `conventions/<type>/default.json` is the default and is read by path, not by id. Hub does not write these files.
- Dependency: Hub validates each type against its own bundled schemas in `META-INF/calm-convention-types/`, not against released calm-schema releases. The `c4-mapping` file is a temporary copy of an open calm-schema change (finos/calm-schema#54). Replace it when calm-schema publishes the standard. Hub does not start if a type schema is missing or broken.
- Difference, not resolved: the `getConvention` MCP tool accepts semver only, so GitHub-mode commit versions cannot be read through it. The PR says a follow-up is planned. No decision is recorded.
- Decision status: the approved, merged PR is the decision. Issue #3727 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 14 November 2026 (convention default status)

Source: 1e38a517bcfbf91edad0d4dd7614367d8c5328df (merge of PR #3745, approved by markscott-ms, refs #3727).

- `GET /api/calm/namespaces/{namespace}/conventions/{type}/default` returns `204 No Content` when the namespace exists and no namespace in its chain sets a default. An unknown namespace still returns `404`. This replaces the `404` for "no default" that ADR 0019 described.
- Clients must treat `204` as "no default applies" and `404` as an error. The CLI client and the planned `calm docify` (#3750) depend on this.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 14 November 2026 (MCP extension tools)

Source: 471dad65289cdc0f070505ca3b1ddc7ca3ee2a9d (merge of PR #3712, approved by markscott-ms, part 14 of 19 of #3396; first parent b70ce4bd5681d42cc04d4585f9488ada1fd5d86d).

- With MCP on, Hub registers one `ext_<id>_<command>` tool for each command of an enabled extension. Each MCP call goes through `ExtensionProxyService`. This supersedes "MCP tools do not use the proxy yet (#3712)" in the 14 November extension proxy note.
- Each MCP call has the proxy's scope, read-only, audit and size rules. Scope is checked before the input schema. On a read-only Hub, commands of write routes are not registered as tools.
- Command input is checked against a limited JSON Schema 2020-12 subset. Patterns match in linear time (RE2J). An argument is limited to 1 MiB.
- A 2xx reply that does not match the command's output schema is a tool error.
- Hub skips, with a warning, a command whose schema it cannot register, and start-up continues. This is an MCP registration rule only. Manifest checks are unchanged.
- Decision status: the approved, merged PR is the decision for this code. Issue #3396 still shows "Design reviewed and approved" unchecked. The follow-ups named in the PR (a second authorisation check, a size check during argument copy) are not merged.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 15 November 2026 (decorator timestamps)

Source: 100b49ac42b8ef1e09281e12192c9155d0caa8a5 (merge of PR #3716, approved by markscott-ms, part 18 of 19 of #3396. First parent 5bb86c1df884431ad41a6c6870eb558b6a1551b0.)

- Hub sets the decorator times, from the Hub server clock, as UTC ISO-8601 strings with milliseconds. It stores `creationDateTime` and `updateDateTime` beside the decorator in MongoDB and NitriteDB, and returns them on every read, also through MCP. A superseded history entry gets `supersededDateTime`. The successor's `creationDateTime` equals that time.
- An in-place update keeps `creationDateTime` and moves `updateDateTime`.
- A write that sends `creationDateTime`, `updateDateTime`, `supersededDateTime`, `supersedes` or `supersededBy` at the top level of a decorator gets `400` on REST, or a tool error on MCP. This is a breaking change. A key inside `data` is still accepted.
- A decorator stored before this change has no times. Hub never invents a `creationDateTime` for it. An in-place update gives it an `updateDateTime` only.
- Correction to the 13 November reserved decorator types note: the Hub-owned fields are merged, so they are no longer listed as not built.
- Decision status: the merged PR is the decision for this code. Issue #3396 is still a proposal with its design checkbox unchecked, and this approval does not decide the rest of it or #3639.
- Difference, not resolved: a `Decorator` omits absent times, but a history entry sends `supersededDateTime: null`. The reviewer asked for one shape. The author planned a follow-up, which is not merged. No decision is recorded.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 15 November 2026 (MCP commit SHA versions)

Source: f514e084e5dd5c4007e89b0513eac5dedfa330ee (merge of PR #3761, approved by rocketstack-matt, fixes #3755; first parent 5a78c6142e366d1ced380d9d0f08e585ead42658).

- The MCP get tools for architectures, patterns, standards, interfaces, controls, timelines and conventions accept the same versions as their REST endpoints, including commit SHAs in GitHub mode. Five of them also accept `-SNAPSHOT`. This resolves the difference in the 14 November conventions note about `getConvention`.
- The MCP create and update tools still accept semver only.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 15 November 2026 (decorator storage limit)

Source: 7b130fd0893a9e2a487dce2d8ea2fba5a315f6dc (merge of PR #3581, approved by rocketstack-matt. It adds ADRs 0015 to 0017 as Proposed, with no code.)

- Reserved decorator types share one MongoDB or NitriteDB document per namespace. A write that would pass 16 MB gives 413. Then every decorator write in that namespace fails until #3639 is done. The 24 October note on shared documents does not state this limit.
- A `PUT` on a decorator that is already superseded gives 409.
- The `validation` type, the `system` flag, supersede by key, the validation and outbox designs (ADRs 0015 and 0016) and #3639 are proposals. They are not built, and this approval does not authorise them.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 16 November 2026 (extension ADR status)

Source: 107032061a24dd2cc8429e37db18e16fb745fce1 (merge of PR #3582, approved by rocketstack-matt, documentation only, part 4 of 4 of #3396).

- ADRs 0009 and 0011 to 0017 are Accepted. This supersedes their "Proposed" status in the 15 November note. Acceptance records the design. The status lines say what is built.
- ADRs 0015 and 0016 are Accepted and not built. This supersedes the 15 November statement that they are proposals. Merged code has no validation, outbox, `validation` type or `system` flag. The PR gives no build date.
- Decided, not built (ADR 0015): validation runs after the write, and the first enforcement is `record` only. A validator error or timeout is `not-met`, never a pass. GitHub mode is out of scope. Validation needs calm-server changes that are not merged.
- Decided, not built (ADR 0016): delivery is at least once. Events are thin and hold no document. A subscriber reads the document with its own grant.
- Trust boundary (ADR 0013): no third-party extension code runs in Hub's origin. Extension UI code, if any, runs only in a cross-origin sandboxed iframe without `allow-same-origin`. The `postMessage` bridge never carries a token. The iframe tier is not built.
- Difference, not resolved: ADR 0012 is Accepted. It requires JSON Schema validation of each command input and says an invalid manifest stops Hub. Merged code checks command input only for path parameters (13 November note). The status "manifest validation built" does not resolve this. No decision is recorded.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 16 November 2026 (diagram lenses)

Source: 12d88399601f8016bf2d5d56c5f15464237b486f (merge of PR #3771, approved by markscott-ms, part of #3728).

- An extension can contribute a `diagram-lens`. Its readOnly POST route returns a graph, and Hub draws it with the extension's notation file. No extension code or markup runs in the browser (ADR 0013). The Diagram tab does not list lenses yet (#3749).
- A readOnly POST route can declare `hubData`. Hub then reads the document, its detailed architectures and the convention default with the caller's scope, and sends them as the body. The caller's body is not sent.
- `calm.extensions."<id>".send-identity=false` stops Hub from sending an identity assertion to that extension. Hub then needs no identity key for it, and its audit entries have no `jti`. Allowed only when every route is GET or readOnly. This supersedes "Hub signs a short-lived identity assertion for each proxied call" (14 November) for such extensions.
- An open service (`CALM_OPEN_ACCESS=true`) receives user-scoped data with no assertion. Hub does not check its identity. This is an operator choice.
- Hub ships a core notation file. The C4 and ea-layers services run as sidecars, not inside Hub.
- Cross-component dependency: calm-hub-ui adds the ELK layout library.
- Decision status: the merged PR is the decision for this code. Issue #3728 still shows "Design reviewed and approved" unchecked. Other C4 mapping work is not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 16 November 2026 (lens ids)

Source: d9fd6078c249fc7e2f17fde190a05e25fc413e92 (merge of PR #3749, approved by markscott-ms, part of #3728; first parent 12d88399601f8016bf2d5d56c5f15464237b486f).

- The Diagram tab lists two built-in lenses, `calm` and `json`, then the `diagram-lens` entries of enabled extensions. `?lens=<id>` selects one. `?tab=json` redirects to the `json` lens.
- Lens ids are a contract. Hub does not start if two enabled extensions declare one lens id, or if an extension declares `calm` or `json`. The merged code is in `ExtensionRegistry` and `ExtensionManifestLoader`.
- Cross-component dependency: the Diagram tab gets extension lenses from `GET /api/calm/extensions`. Until that loads, only `calm` and `json` show, and a link to an extension lens waits.
- Decision status: the merged PR is the decision for this lens UI. Issue #3728 still shows "Design reviewed and approved" unchecked. Other C4 work is not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 18 November 2026 (extension logos)

Source: a71aebf4ea549e4065da280811ac0215677aab48 (merge of PR #3810, approved by markscott-ms, closes #3797).

- An extension manifest can declare `logo`, with a required `light` file and an optional `dark` file, both in the extension folder. Hub checks each file at start up. A bad or missing logo stops start up, as with other manifest problems.
- Hub serves the checked images at `GET /api/calm/extensions/{id}/logo/{light|dark}`. It needs a signed-in user, as `GET /api/calm/extensions` does. It checks no namespace or domain grant. Hub never fetches a logo from a URL.
- Trust boundary: Hub serves extension-supplied SVG. The UI shows it only as an `img` from a `data:` URL, so no script runs (ADR 0013). `ImageAsset` also refuses active or external SVG content. This is a second defence.
- Cross-component dependency: a Content-Security-Policy for the Hub UI must allow `img-src data:`. Without it, the UI shows the markers.
- The registry lists logo file names and leaves out the images.
- Decision status: the merged PR is the decision for this code. Issue #3797 still shows "Design reviewed and approved" unchecked. Search and chat attribution and organisation branding are not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 18 November 2026 (organisation branding)

Source: 7791971f9cbe0e48e79f5e9eb1f0f33def9afbfe (merge of PR #3812, approved by markscott-ms, closes #3795. First parent 9b99631968f33bd1efa6c37a0866e83fdc21e14d.)

- Operators set the name, logo and colours under `calm.ui.branding.*`, and the start page and menu layout under `calm.ui.navigation.*`. Hub checks them at start up. A bad value or logo file stops start up.
- `GET /api/calm/ui` returns new `branding` and `navigation` sections. Each is left out when it is not configured.
- `GET /api/calm/ui/branding/logo/{light|dark}` serves the configured logo. It needs a signed-in user and checks no namespace or domain grant.
- Hiding Namespaces or Control domains changes navigation only. It does not revoke access, disable APIs or break authorised deep links.
- Cross-component dependency: the Hub UI reads `/api/calm/ui` for branding and the start page. If the read fails or times out, the UI uses its defaults.
- Decision status: the approved, merged PR is the decision for this code. Issue #3795 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 18 November 2026 (extension destinations)

Source: 789408fab859eab9e3f112c9f67947d7d1ddbada (merge of PR #3813, approved by markscott-ms, refs #3799, stacked on #3812).

- An extension link names a destination: `href`, `hub` (one resource version, with optional `element` and `extension`), or `screen` (a top-level extension screen, with an optional resource `context` and `params`). The contract is `blocks.schema.json` `$defs/destination` and `$defs/link`. The 14 November rule for a `hub` link still holds: namespace, type, id and version are required.
- A lens `hub` target accepts `element` and `extension`. The manifest loader reserves the lens param names `extension` and `exact`.
- A link is not a permission. Hub checks access when each page loads. A screen route checks its own `scope`.
- `ExtensionDestinations` checks destinations and links with limits that the schema cannot express. Difference, not resolved: the user docs and `calm-hub/AGENTS.md` say search results and chat citations pass through it, and that Hub drops links to namespaces the user cannot read. No caller appears in the merged changed paths, so this evidence does not show that Hub applies the check. No decision is recorded.
- Decision status: the merged PR is the decision for this code. Issue #3799 still shows "Design reviewed and approved" unchecked. Other extension points, search and chat attribution are not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 18 November 2026 (extension table filters)

Source: 12507f829a185f006e3c9564345b28b8996a2c8d (merge of PR #3814, approved by markscott-ms, closes #3801; first parent 789408fab859eab9e3f112c9f67947d7d1ddbada).

- The extension `blocks` contract (`hubApi` 0) adds, without a breaking change: a stat `filter`, a table `id`, a table `search` and a table `source`. A `source` is a `GET` route with `readOnly`. It replies with one page of `rows` and `total`, the number of matching rows. Hub sends `filter`, `q`, `page` and `pageSize` as query parameters.
- The PR changes no Hub server code, and Hub does not validate replies against the schema. The docs say Hub refuses a source route that is not `GET` with `readOnly`. That check is in the UI (`SourceTable.tsx`), and the 4096-character request-line check is in `extension-service.ts`.
- A stat `value` is the figure for the whole dataset. A table with `rows` is filtered in the browser, so its `rows` must be the whole dataset.
- Cross-component dependency: an extension that uses `source` needs this Hub UI. An older UI shows `rows` only and no stat filter, so `rows` is the fallback.
- The UI keeps each table's state in the screen URL as `<table id>.filter`, `.q` and `.page`, with at most 12 table keys and pages up to 10000. This is a UI rule, not a server contract.
- After a successful action that is not `readOnly`, the UI reloads the block slots of that extension, and the filters stay.
- Decision status: the approved, merged PR is the decision for this code. Issue #3801 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 18 November 2026 (extension forms)

Source: ced854794e44c67c835fbb9aa64f865a179f0c5c (merge of PR #3815, approved by markscott-ms, closes #3798. First parent 12507f829a185f006e3c9564345b28b8996a2c8d.)

- An extension declares a form in `contributes.form`. A `form` block places it in a `screen`, `designer-tab` or `detail-panel` slot. Field types are `text`, `multiline`, `number`, `choice` and `checkbox`. A bad form stops start up.
- Hub sends a submission to `POST /api/calm/extensions/{id}/forms/{form}`. The caller must be signed in. The body is `{submission, context, input}`. `submission` is a lower-case UUID. Hub takes `context` only from the declared target: none, a resource version or a node.
- A form call goes through the extension proxy, so its scope, read-only, size, identity and audit rules apply. Each reply has `Calm-Extension-Dispatch`: `not-sent`, `sent` or `unknown`. `502` and `504` give `unknown`.
- The generic proxy and MCP refuse a form route with `404`. No other entry or command may name that route. Start up stops if one does.
- Hub does not deduplicate. The UI repeats an unknown outcome with the same submission ID only. A backend must use that ID to detect a duplicate.
- This supersedes "seven types" in the 14 November blocks note: the blocks schema now has eight, with `form`. It also supersedes "exempts only the proxy path" in the 14 November proxy note: the read-only filter also exempts `/forms/`. The proxy still refuses writes on a read-only Hub.
- Cross-component dependency: calm-hub-ui needs this endpoint and the dispatch header. An older UI shows a `form` block as a placeholder.
- Decision status: the approved, merged PR is the decision for this code. Issue #3798 still shows "Design reviewed and approved" unchecked. The iframe tier is not built.
- Difference, not resolved: an open review issue at merge says patterns with nodes declared in `allOf` leave the element-target node selector empty. I did not check the merged code for this.
- Difference, not resolved: the PR does not say whether the REST audit filter records a form `POST`. This joins the open difference on PUT audit entries.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 18 November 2026 (extension inspector)

Source: bde34e5389a42869f2cd9f2aba48ff0b246e847f (merge of PR #3817, approved by markscott-ms, closes #3800; first parent ced854794e44c67c835fbb9aa64f865a179f0c5c).

- Designer-tab, detail-panel and action views now show in the inspector beside the diagram. The Extensions tab is removed. An old `?tab=extensions` link redirects to `?extension=<id>`. Manifests, routes and Hub server code are unchanged.
- Designer-tab and action routes can now receive a relationship `unique-id` as `selectedElement`. Detail-panel routes receive node ids only. Extension services must not assume that the value is a node.
- Placement is still interim. This PR does not reference #3713, so the 14 November note stands.
- Decision status: the approved, merged PR is the decision for this code. Issue #3800 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 18 November 2026 (form target pattern nodes)

Source: 98f2e06f8aaa7190955e95054383e394eb133a1f (merge of PR #3825, approved by markscott-ms, follow-up to #3815; first parent bde34e5389a42869f2cd9f2aba48ff0b246e847f).

- The Hub UI form target picker lists a pattern's nodes as the diagram finds them: at the root, else in the first `allOf` branch that declares them. It does not resolve `$ref` or nested composition. This resolves the open difference in the 18 November forms note. The Hub server and the form contract are unchanged.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 18 November 2026 (extension search providers)

Source: 338d62ed9cd028576d3f5d386afb066d68bc34e3 (merge of PR #3818, approved by markscott-ms, closes #3802. First parent 97a6320e83c5c9238689bf05e6bab501f35697af.)

- An extension can declare a `search-provider` route. Hub calls it at `GET /api/calm/extensions/{id}/search/{provider}` for a signed-in caller, with an identity assertion. Each call returns one page of at most 10 results and an optional cursor. The route must be a readOnly POST with no path parameters and no `hubData`. A bad manifest stops start up. The generic proxy and MCP cannot call the route.
- Hub leaves out each result, or `hub` destination, whose namespace the caller cannot read. Hub cannot check a result with no namespace, so the provider must filter that record by the caller. A route grant does not give access to every result.
- An invalid summary is left out, and the result stays. The id, title and namespace checks do not change.
- Search calls are not audited, because the route must be readOnly (14 November proxy rule).
- Search results are the first caller of the namespace check in `ExtensionDestinations`. The 18 November destinations difference is resolved for search results only. Chat citations still have no caller in merged code.
- Cross-component dependency: calm-hub-ui calls this route. An older UI shows no provider results.
- Decision status: the approved, merged PR is the decision for this code. Issue #3802 still shows "Design reviewed and approved" unchecked. Other search and chat attribution is not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 19 November 2026 (extension chat)

Source: 63393cf1067088baace44b70163fff66a47890bc (merge of PR #3819, approved by jpgough-ms, closes #3803. First parent 0e3bc4648541485e379b39021290f3c20103ed5d.)

- Hub has a chat route, `POST /api/calm/extensions/{id}/chat/{entry}`, for a `chat` entry of an enabled extension. It needs a signed-in caller and streams `text/event-stream`. Hub limits a request to 100 messages of 16,000 characters, and the last message must be from the user.
- Hub sends a shared context only when the caller opts in. Hub reads the shared document with the caller's read scope. A shared namespace that the caller cannot read gives `403`.
- Hub passes a citation only when the caller can read every namespace in its link. Other citations are left out. This gives chat citations a caller, so the chat part of the 18 November destinations difference is resolved.
- `calm.extensions.chat-provider` (`<id>` or `<id>/<entry>`) selects one chat for the whole Hub. Hub never picks one itself.
- Audit: each chat message of a signed-in user is audited as `READ`, although the route is `readOnly`. The entry holds the extension id, route id and `jti` when sent. When a context is shared, it also holds that resource's namespace, type, id and version, and a `DENIED` outcome if the caller cannot read it. The message text is never held. A `401` is not audited. This supersedes "Search calls are not audited" for chat calls only. Search provider calls stay unaudited.
- Audit on a read-only Hub: `AuditService` writes no store entry there, only the log line. The audit entry has new `resourceType` and `resourceId` fields.
- Streams: each extension has limits for generic proxy streams (8), chat streams in their own pool (8), streams per user in each pool (2), idle time (30 s) and maximum duration (300 s). A stream starts only on a `200` reply. A watchdog frees the slot and the backend connection at the maximum duration, also when the writer never runs. This supersedes "Replies are buffered" for streamed replies.
- `ReadOnlyRequestFilter` also exempts the chat route. A `readOnly` chat route therefore works on a read-only Hub.
- Trust boundary (ADR 0013 and 0011): submitting a search sends its query to the chosen provider. Architecture context is sent only on opt-in. The provider keeps data under its own retention, outside Hub's control. Hub stores no conversation. The UI keeps conversations in memory only.
- Cross-component dependency: calm-hub-ui calls the chat route and reads the event stream. An older UI shows no chat.
- Decision status: the merged PR is the decision for this code. Issue #3803 still shows "Design reviewed and approved" unchecked. Persisted history and write actions are not decided or built.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 19 November 2026 (lens decorators)

Source: 4fadc7743e292f892a445428f7fc1a09dda90fff (merge of PR #3820, approved by jpgough-ms and markscott-ms, related to #3800).

- An extension lens of hubApi 0 draws decorator badges. Hub places a badge on each lens element whose `calm` list names the decorator's applies-to id.
- On an edge, `calm` now names CALM relationship ids, up to 32. Before this change, `calm` named nodes only and drew no decorators. An edge shows only `error` and `warn`.
- Hub never moves a badge to another element. A decorated id that no element names is reported on the diagram as not shown.
- This adds no data sent to the extension. `hubData` is unchanged, and the lens gets no decorators.
- Cross-component dependency: calm-hub-ui draws the badges. An older UI draws no lens decorators.
- Decision status: the approved, merged PR is the decision for this code. Issue #3800 still shows "Design reviewed and approved" unchecked. Other decorator placement is not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 25 November 2026 (decorator storage)

Source: 0978c259dccbd9850f7a999e348704386be375df (merge of PR #3697, approved by rocketstack-matt, closes #3639 and #3696, first parent 4016dae1475132b9ac0f39ed58ff0bfef2686c86. It makes ADR 0020 Implemented.)

- MongoDB and NitriteDB store one document per decorator, not one document per namespace. This supersedes the 22 October, 13 November and 15 November statements that decorators share a namespace document, and the deferral of decorator storage in ADR 0004.
- The 16 MB limit now applies to one decorator. A namespace has no such limit. A decorator over 16 MB still gives 413. The 15 November statement that one write blocks every decorator write in a namespace no longer applies.
- MongoDB answers target and type filters with the `(namespace, target, type)` index. NitriteDB filters in memory.
- A supersede is two writes on both stores. The successor is inserted first, and the unique `(namespace, supersedes)` index is the lock. A failure between the writes leaves both decorators current.
- The upgrade from schema 17 to 18 cannot be reversed. An older CALM Hub cannot read the new shape, so back up `decorators` first. A duplicate decorator ID in a namespace stops the split step. Hub refuses requests until an operator removes the duplicate and clears the migration lock.
- REST and MCP APIs are unchanged. Reserved decorator types stay append-only, and other decorators still update in place.
- Decision status: the merged PR is the decision for this code. Issues #3639 and #3696 still show "Design reviewed and approved" unchecked. The PR implements option B of #3696.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 27 November 2026

Source: 8189b09b94eb91a19234edc04406f9b6dd6fa0cf (merge of PR #3785, approved by markscott-ms, first parent 9ae428ad9732a41a0e315537aff217ec94b54521).

- GitHub mode gives no access to a namespace with no `groups` and no `calm.oidc.roles.access`. This stays the default. The setting `calm.oidc.roles.allow-authenticated-read` (default `false`) lets any authenticated user read such a namespace when it is `true`. Anonymous callers get no access from it.
- This is a second read bypass in GitHub mode, separate from `calm.auth.allow-public-read`. A reviewer noted that it also makes the controls of those namespaces readable.
- Correction to the 22 October statement that the permission checker uses stored grants. That applies to the database modes. GitHub mode has no stored grants. Its read access comes from the namespace `groups`, then `calm.oidc.roles.access`, then this setting.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 28 November 2026 (GitHub resource identity)

Source: 73f7d528eeb6c15dd80b85b2c78de7df6cc7dfac (merge of PR #3832, approved by markscott-ms, part 2 of 4 of #3830. First parent 69195d7588f3acde49b07e82d4ea7527fea52b46.)

- In GitHub mode, a resource id is the file stem, with optional `path` and `variant`. The document `unique-id` is no longer part of identity or search matching. The hash-derived ids are removed.
- An id that matches more than one file gives 404 on REST and a tool error on MCP. Hub never picks one file.
- Breaking for API clients: `SearchResult.id`, namespace summary ids, control detail ids and `CustomIdentifiable.getId()` are strings. MCP id parameters are strings, with optional `path` and `variant`.
- New unversioned `GET /calm/namespaces/{namespace}/{type}/{name}`. `path` and `variant` query parameters work on name-based and storage routes. Name-based read routes accept GitHub stems. Per the PR thread, the create route keeps `CUSTOM_ID_REGEX`, so the relaxed rule in #3830 does not apply to create.
- MongoDB and NitriteDB keep numeric ids and URLs. No migration.
- Cross-component dependency: this merge does not change calm-hub-ui or the docs. Clients must read and send string ids. The UI and docs follow in #3834, which is not merged.
- Decision status: the merged PR is the decision for this code. Issue #3830 still shows "Design reviewed and approved" unchecked. Other parts of #3830, and VS Code, are not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 28 November 2026 (string ids in the Hub UI)

Source: 3de33e048698546aa13c7795fc286ca8839cf1f2 (merge of PR #3834, approved by markscott-ms, part 4 of 4 of #3830. First parent 73f7d528eeb6c15dd80b85b2c78de7df6cc7dfac.)

- calm-hub-ui and the docs now use string ids. This resolves the 28 November dependency "The UI and docs follow in #3834, which is not merged."
- The UI sends `path` and `variant` only for controls. Search and the route loaders for other types still drop them, so the UI cannot open a same-stem GitHub resource of those types. A follow-up is planned. No decision is recorded.
- The 22 October rule "never latest" applies to versions. The unversioned `GET` resolves latest to the highest version in MongoDB and standalone, and to the clone HEAD in GitHub mode (`mcp-and-api.md`, `github-storage.md`).
- Difference, not resolved: the PR design says latest is the "first entry from the existing version list". The docs say that list is oldest first. This record does not check the backend code for latest. No decision is recorded.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 29 November 2026 (GitHub omitted tags)

Source: 0b7148976269749d845076ed6b8750868206a559 (merge of PR #3877, approved by markscott-ms, first parent 3de33e048698546aa13c7795fc286ca8839cf1f2).

- In GitHub mode, a request that omits `path` or `variant` still means "any". If several files match, Hub chooses the one file with no value for each omitted part. If more than one remains, Hub gives 404 on REST and a tool error on MCP. The 28 November statement that Hub never picks one file applies only to tags the caller supplies.
- An explicit empty tag (`?path=`) still means "none".
- Clients must send only the tags they have. The VS Code extension (#3843) depends on this.
- Decision status: the approved, merged PR is the decision for this code. Issue #3830 is unchanged.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 29 November 2026 (namespace deletion guard)

Source: f827aab0a519a73dfb662750701978bb22cb292f (merge of PR #3887, approved by markscott-ms, fixes #3886).

- A namespace that holds a narrative document (`knowledge` or `sad`) cannot be deleted. `DELETE /api/calm/namespaces/{namespace}` gives 409. Before this change, the delete removed the namespace and its grants and left the documents orphaned. The check now matches the other namespace-scoped resources, such as conventions.
- Decision status: the approved, merged PR is the decision for this code. The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 1 December 2026

Source: 16b80c75a12af8472b0548db11cc30a37c35ee2d (merge of PR #3914, approved by rocketstack-matt, part 1 of the #3912 stack).

- Mongo and Nitrite headers and versions now store `creationDateTime`, `createdBy`, `updateDateTime` and `updatedBy` beside `content`. The writer is the caller's principal, the name that `UserAccess` grants use.
- A store write with no caller fails. In-process writes (migrations, the standalone demo seeder) run in `SystemWrites.run(...)` and record `system`.
- A PUT overwrite changes only the update stamps. Existing records have no stamps, and there is no migration.
- The API, UI, GitHub-mode stamps and decorator `createdBy`/`updatedBy` from #3912 are not merged here. Issue #3912 still shows "Design reviewed and approved" unchecked, and this approval covers only PR #3914.
- ADR 0016 (Accepted, not built) now puts its outbox in `metadata.calm.hooks`.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 1 December 2026 (layout cleanup)

Source: 4674e5e804a797adfd086e42d221fbe145763a6d (merge of PR #3921, approved by rocketstack-matt, fixes #3920).

- Deleting an architecture or pattern also deletes its saved default layout. This applies to MongoDB and NitriteDB. GitHub mode stores no layouts, so nothing is deleted there.
- The cleanup runs after the primary delete and is best effort. A failure is logged, and the delete still returns 204.
- A failed cleanup leaves an orphaned layout. That layout still blocks `DELETE /api/calm/namespaces/{namespace}` with 409. No REST endpoint deletes a layout, and this PR adds none. The namespace check stays as a guard.
- The layout delete is internal, not a REST request, so the REST audit filter does not record it.
- Decision status: the approved, merged PR is the decision for this code.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 1 December 2026 (decorator writers)

Source: 7722f06951e2e737ec93d524a6d03c01b0b96cbb (merge of PR #3915, approved by rocketstack-matt, part 2 of the #3912 stack, first parent 00f06216fd1946e4681114fa3d1f184e0d081497).

- Decorators record `createdBy` and `updatedBy` beside the times, from the caller's principal. A create sets all four fields. An in-place update sets `updateDateTime` and `updatedBy`. A supersede gives the old decorator `supersededDateTime` only.
- REST and MCP return the writers. A write that sends `createdBy` or `updatedBy` at the top level gets `400` (REST) or a tool error (MCP), as for the times. Clients that copy a decorator into a write must remove both writers.
- Decorators that the split migrations stored before this change have no writers. The migrations do not copy them.
- This supersedes the 1 December note that decorator `createdBy` and `updatedBy` from #3912 are not merged. The rest of #3912 (version and header stamps, the API for them, UI and GitHub-mode stamps) is not merged here. Issue #3912 still shows "Design reviewed and approved" unchecked, so this PR decides only the decorator writers.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 1 December 2026 (version and header stamp API)

Source: 5a24b67765520608b5c587ffbcf7072d702236b9 (merge of PR #3916, approved by rocketstack-matt, part 3 of the #3912 stack, first parent c22eb05423cbf7b6648f85cc3ba7c7a15126bc67).

- The API now returns the write stamps of headers and versions. This supersedes "the API for them" as not merged in the 1 December notes. Resource lists, `?detail=true` version lists, the MCP list tools and `Last-Modified` on a version `GET` return them. A version `GET` still returns the stored CALM document unchanged.
- `GET …/versions/{version}/metadata` returns `{"calm": {…}}`. The `calm` key is reserved for CALM tooling. #2856 adds its keys beside it, and is not merged. The metadata route gives the same `400` and `404` as the version `GET`.
- New keys are additive. `?detail=true` is opt-in. A field is left out when no value is stored.
- GitHub mode returns no stamps (`GitHubWriteStampStore`). Git-derived stamps are not built.
- Decision status: the approved, merged PR is the decision for this code. Issue #3912 still shows "Design reviewed and approved" unchecked. The UI and the GitHub-mode stamps are not decided or built here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 1 December 2026 (GitHub mode stamps)

Source: c5457141cf299bd57a68e0abbff5b3a066747913 (merge of PR #3917, approved by rocketstack-matt, part 4 of the #3912 stack, first parent 308463b5083f4571d93659e9210231e16ffbf4b5).

- GitHub mode now returns write stamps for a version, read from git. This supersedes "GitHub mode returns no stamps" and "Git-derived stamps are not built" in the 1 December note above.
- In GitHub mode, `createdBy` and `updatedBy` are the commit author's GitHub login, or the git author name. They are not Hub principals, and Hub does not verify them.
- For a version, `creationDateTime` and `updateDateTime` both equal the author time of that version's commit. They do not give the time the file was first created.
- A version GET sends `Last-Modified` only from cached history. `…/metadata` and `?detail=true` fetch the history. Resource lists show no stamps, and a version read from the local clone has none.
- ADR, document and control configuration versions have no stamps in GitHub mode.
- Decision status: the merged PR is the decision for this code. Issue #3912 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 2 December 2026 (audit PATCH)

Source: 3c7098d144546c339af5237001717434aa39655a (merge of PR #3936, approved by rocketstack-matt, part 2 of 6 of #2856).

- The REST audit filter also records PATCH requests, successful and unauthorised or forbidden. A metadata PATCH is an `UPDATE` with the caller. The 22 October statement that lists only POST, PUT and DELETE applies only before this change.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 2 December 2026 (resource metadata)

Source: 3c7098d144546c339af5237001717434aa39655a (merge of PR #3936, approved by rocketstack-matt, part of #2856).

- Versioned documents and versions have `…/metadata` GET and PATCH routes. PATCH takes `application/merge-patch+json` and needs WRITE (DOMAIN_WRITE for controls). It changes only `status` and `user`. The `calm` key is reserved for CALM tooling, and PATCH refuses it.
- `status` can be `ARCHIVED`. Archive is stored metadata, not deletion. It does not change `updateDateTime` or `updatedBy`. Lists, search and MCP do not hide archived items yet, so archive has no visible effect in this merge.
- Every metadata PATCH depends on `resteasy.patchfilter.disabled=true`, which the merge sets in `application.properties`.
- GitHub mode returns 501 for PATCH. Read-only Hub returns 405.
- Decision status: the approved, merged PR is the decision for this code. Issue #2856 still shows "Design reviewed and approved" unchecked. Name-based control metadata, an `archivedBefore` filter and a status index (#3947) are not decided or built.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 2 December 2026 (archived lists)

Source: 8eac6df485ec1e52950105e88278c62b9edd4dcf (merge of PR #3937, approved by rocketstack-matt, part 3 of 6 of #2856. First parent 3c7098d144546c339af5237001717434aa39655a.)

- REST lists of documents and versions leave out archived items unless the request has `?includeArchived=true`. This covers the versioned types, the name-based `/calm/...` routes (including controls and configurations) and `detail=true`. An archived document stays readable by its id.
- A client that lists documents gets fewer items once a document is archived, unless it sends `includeArchived=true`. The PR marks this as non-breaking.
- This supersedes "Lists, search and MCP do not hide archived items yet, so archive has no visible effect in this merge" in the 2 December note above. Search, MCP list tools and namespace counts still show archived items. This is a temporary gap, not a decision.
- Decision status: the approved, merged PR is the decision for this code. Issue #2856 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 2 December 2026 (archived search, counts and capabilities)

Source: dbcd9d1ebdedab43e26c89977cc02565fbb052d8 (PR #3942, approved by rocketstack-matt, part 4 of 6 of #2856. First parent 8eac6df485ec1e52950105e88278c62b9edd4dcf.)

- `GET /calm/search` and the namespace and domain counts leave out archived documents. Search takes `?includeArchived=true`. This supersedes "Search, MCP list tools and namespace counts still show archived items" in the archived lists correction above. MCP list tools and the MCP search tool still show archived items. That gap is open.
- An archived document still counts as content. A namespace that holds only archived documents cannot be deleted.
- `GET /api/calm/ui/config` always has a `capabilities` section with `writable` and `archive`. Both are `false` on a read-only Hub and in GitHub mode. The UI hides archive actions when `archive` is `false` or the section is missing. Capabilities say what the Hub can do, not what a user may do. A user still needs write permission on the namespace. The section needs sign-in, as the rest of `ui/config` does.
- Decision status: the approved, merged PR is the decision for this code. Issue #2856 still shows "Design reviewed and approved" unchecked. The other parts of #2856 are not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 2 December 2026 (archived MCP list and search)

Source: 9f50e0fbd92532780dd593179dae2d378470b403 (merge of PR #3945, approved by rocketstack-matt, part 5 of 6 of #2856).

- The MCP list and list-versions tools for architectures, patterns, standards, interfaces, timelines, ADRs, controls and conventions, and `searchHub`, leave out archived items unless the optional `includeArchived` argument is true. This matches the REST routes.
- A tool that reads one item by id still returns it. A tool that lists to find a document by name still sees archived items.
- This closes the MCP gap in the 2 December archived search correction. The MCP list tools and the MCP search tool now leave out archived items by default.
- Decision status: the approved, merged PR is the decision for this code. Issue #2856 still shows "Design reviewed and approved" unchecked. The UI part of #2856 is not built here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 6 December 2026 (decorators for every version)

Source: 739da755024db82e07d85f63564d27fdbdcd7768 (merge of PR #3967, approved by markscott-ms, closes #3964. First parent 9b17bcd5605bbd8fc44ea3d9dfab9d4ce9877591.)

- A decorator whose target is an architecture path with no version (`/api/calm/namespaces/{namespace}/architectures/{id}`) applies to every version of that architecture.
- A REST or MCP read with a version target also returns these decorators. A read with the architecture target returns only these. Both stores use `DecoratorTargets.matching`. Superseded decorators stay out.
- The match is an exact string comparison. A name-based path does not match, so the decorator must use the numeric id form.
- The namespace filter is unchanged, so an architecture-level decorator never matches in another namespace.
- Patterns are not covered. `.../patterns/{id}` is still open in #3964.
- Cross-component dependency: calm-hub-ui marks these decorators "All versions". An older UI does not mark them.
- Decision status: the approved, merged PR is the decision for this code. Issue #3964 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 6 December 2026 (hubData for designer tabs and detail panels)

Source: 3d151177d6e8931ed6467d41c5ce7ef2140f3d03 (merge of PR #3968, approved by markscott-ms, closes #3965. First parent 739da755024db82e07d85f63564d27fdbdcd7768.)

- A designer tab or a detail panel can name a `readOnly` `POST` route with `hubData`, as a diagram lens can. Hub reads the document with the caller's scope and sends it as the body, so the extension needs no Hub account for that read. Before this change, these two points accepted only `GET` routes. A screen and a landing card still need `GET`.
- Hub refuses a designer tab or a detail panel on a `POST` route without `hubData` at start up. The UI shows an alert and sends no request.
- The proxy, identity assertion and audit rules are unchanged. Hub replaces the body before it signs.
- Cross-component dependency: calm-hub-ui sends the context in the query and as the body for these routes. An older UI does not load them.
- Not decided or not built: a `decorators` value for `hubData` (open question in #3965). Issue #3965 still shows "Design reviewed and approved" unchecked. The merged PR is the decision for this code.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 6 December 2026 (extension chat suggestions)

Source: a6fd75ff2e2aec6afa56be8d7c75dbb0994ce437 (merge of PR #3988, approved by markscott-ms, closes #3973. First parent 3d151177d6e8931ed6467d41c5ce7ef2140f3d03.)

- A `chat` entry can declare `opening` (at most 500 characters) and `suggestions` (at most 4, each at most 200 characters). The extension schema defines them. Hub does not send the opening to the route as history. The PR says an older Hub refuses a manifest with these fields.
- A chat stream can carry a `suggestions` event, `{"suggestions": [...]}`. Hub checks it: 1 to 4 non-blank replies of 1 to 200 characters, with no control characters. Hub drops an event that breaks these limits and keeps the stream. The citation check is unchanged. This adds to the `delta`, `citation`, `done` and `error` events.
- A click on a suggestion sends its text as the user's message. Suggestions are text from the extension and run no code in Hub's origin (ADR 0013).
- The architecture is sent only when the user keeps Share on. An opt-out holds after New conversation and for another version.
- The chat pane and the link that keeps the open lens are calm-hub-ui only. The chat request, its audit record and the read-only rules are unchanged. Conversations stay in memory per version.
- Cross-component dependency: calm-hub-ui draws the pane, the opening and the suggestion buttons.
- Difference, not resolved: the diff shows no start-up check for `opening` or `suggestions`. Whether a bad value stops start up is not decided here.
- Decision status: the merged PR is the decision for this code. Issue #3973 still shows "Design reviewed and approved" unchecked. Other pane placements and persisted conversations are not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 6 December 2026 (GitHub clone origin)

Source: 1be99c0d061b2141b850d896330aa3b8a5de4234 (merge of PR #3993, approved by rocketstack-matt and byrash, fixes #3086. First parent f232fad59978dc94c95852b92326b3c8151a766b.)

- GitHub mode sends the service token only to the configured repository. `pullRepo` continues only when `origin`, with `insteadOf` rules applied, is exactly `<calm.github.oauth.base-url>/<owner>/<repo>.git`. Otherwise it logs an error and does not sync that namespace. The fetch opens that checked URL, not `origin` by name.
- A clone whose `origin` does not match is not fetched and not re-cloned. After an operator changes a namespace's repository, the operator must delete its clone directory.
- The default `calm.github.clone-directory` is now `${user.home}/.calm-hub/clones`, not `/tmp/calm-hub-clones`. An explicit setting still applies. A container with no writable home must set `CALM_GITHUB_CLONE_DIRECTORY`. `Dockerfile.native` sets `/tmp/calm-hub-clones`.
- A branch that the remote no longer has now fails that namespace's fetch. The namespace keeps its old working tree. This replaces the silent reuse of stale content, as the PR discussion records against JGit 7.7.1.
- Difference, not resolved: #4005 is open. A malformed branch value (`*`, `:`, empty, `a*b*`) still throws an unchecked exception that can stop the sync of all namespaces. No decision is recorded.
- Not decided: a clone directory that another local user can write to is still not checked for planted git settings, such as `http.sslVerify`. The docs require a directory only the CALM Hub user can write to.
- Decision status: the merged PR is the decision for this code. The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 6 December 2026 (caller permissions in the identity assertion)

Source: e2a1a304e40709de66f34327548a5dbe5b9b3d31 (merge of PR #3989, approved by markscott-ms, closes #3975. First parent 71c9fba84a59bc9fe13061cf0de1429730a76fdf.)

- A route with `callerPermissions: true` adds a `perm` claim to the signed identity assertion: the caller's actions (`read`, `write`, `admin`) on the `{namespace}` of the path. This extends the claim list in the 14 November extension proxy note. Other routes get no `perm` claim.
- The extension backend now learns the caller's actions on that namespace. The claim is information only. Hub still checks each write on the route scope.
- The loader refuses a `callerPermissions` route with no `{namespace}` path parameter. The registry refuses it when `send-identity` is `false`.
- No REST API, storage or audit change. An older Hub refuses a manifest with this field. A backend that reads `perm` needs this Hub version.
- Decision status: the merged PR is the decision for this code. Issue #3975 still shows "Design reviewed and approved" unchecked. The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 7 December 2026 (extension forms with saved data)

Source: 961ba93747a1f045c963bcb590d507bbbd101fe3 (merge of PR #3996, approved by markscott-ms, closes #3971. First parent dcc587ad669a7378fac3e6946bf3055a6b14e47a.)

- A `choice` field can take its options from a `GET` `readOnly` route (`optionsFrom`), in place of `options`. The UI calls the route through the proxy with the typed text in `query`. The loader refuses a `query` that is a context name, a route that is not `GET` `readOnly`, a path parameter that the form target does not give, and a route that another entry names.
- Hub does not hold the option list. It checks the chosen value only as one line of text of at most 1000 characters. The backend must check it.
- A form reply can name a `next` link. For a `2xx` JSON object body, whatever its content type, Hub removes `next` when it is not a valid link or names a namespace that the caller cannot read. The UI shows the link and does not follow it.
- A form can have no fields. Block `values` and `fixedTarget` are UI rules. Hub does not validate them.
- Decision status: the merged PR is the decision for this code. Issue #3971 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 7 December 2026 (extension file fields)

Source: 8e9f70b0178193172bd6c934cae014d960bc3a3c (merge of PR #3997, approved by jpgough-ms, closes #3974. First parent 961ba93747a1f045c963bcb590d507bbbd101fe3.)

- An extension form can take a `file` field, with 1 to 10 `accept` media types. `multiple` allows up to 5 files. Hub checks each type from the file bytes, never from the name or the browser's claim.
- The form endpoint stays JSON. Each file reaches the backend in the input as `{name, type, size, content}`, with `content` in base64.
- Hub sets `maxBytes` when the manifest omits it, so the files fit the extension's `max-request-bytes`. With the default 1 MiB limit, one file can be about 774 KB. A form whose files cannot fit stops start up.
- Hub never stores or logs file content. For a form call on a non-readOnly route, the audit entry holds `files` as `field:type:size`, never the name or content. `files` is a new optional field in MongoDB and NitriteDB. The changed files include no migration.
- A file name is one line of at most 255 characters. Hub refuses a path separator, a colon, control characters, Unicode line breaks and bidi controls. An extension must treat the name as untrusted display text.
- Trust boundary: file content now leaves Hub for the extension backend through the form proxy, with the same identity assertion and scope checks as other form input.
- Cross-component dependency: calm-hub-ui reads `accept` and `maxBytes` and sends the files. Per the issue, an older Hub refuses a manifest with the `file` type.
- This supersedes the field types in the 18 November forms note (text, multiline, number, choice and checkbox). `file` is added. The rest of that note is unchanged.
- Decision status: the merged PR is the decision for this code. Issue #3974 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries. This PR does not say whether the REST audit filter records a form POST.

## Correction, 7 December 2026 (archived timelines and latest)

Source: 04356c23dccd20c469cad7559a4c0801c39d457a (merge of PR #3961, part of #2856. First parent 8e9f70b0178193172bd6c934cae014d960bc3a3c.)

- The generated timeline of an architecture leaves out archived versions, and skips an archived stored timeline, unless the request has `includeArchived=true`. A stored timeline uses its latest current release.
- The latest flow version (`GET .../flows/{flowId}`) also passes over archived versions. A document whose versions are all archived uses all of them, so it stays readable.
- This refines the 13 November timeline lookup note. A snapshot still does not hide a release.
- Decision status: the merged PR is the decision for this code. Issue #2856 still shows "Design reviewed and approved" unchecked. Showing archived versions in timelines and version lists (#3960) is not built.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 7 December 2026 (extension wizards)

Source: d2153b8e431127c7bef5a830f8e4549a10ff99ea (merge of PR #3998, approved by jpgough-ms, closes #3976. First parent 20605106004a4631f826cd7e8c302fa853ef29cb.)

- An extension can declare a `wizard` contribution: ordered steps, each with fields or forms. It names a `GET` `readOnly` `state` route and a `POST`, `PUT` or `PATCH` route that saves a step. Both are dedicated routes, so the generic proxy, MCP and other contributions cannot call them.
- Hub saves a step at `POST /api/calm/extensions/{id}/wizards/{wizard}/steps/{step}`, through the form path: scope, identity, limit, audit and read-only rules apply as for a form. Hub stores no wizard data.
- `ReadOnlyRequestFilter` now also exempts this step path. This supersedes the 18 November note that the filter exempts only `/forms/`. A read-only Hub leaves out a wizard whose save route is not `readOnly`.
- A wizard that breaks these rules stops start up.
- Cross-component dependency: calm-hub-ui draws wizards and needs this endpoint. An older UI shows a `wizard` block as a placeholder.
- The review finding on step drafts across targets is fixed in the merged code: step drafts are keyed by target.
- Decision status: the merged PR is the decision for this code. Issue #3976 still shows "Design reviewed and approved" unchecked. The PR does not say whether the REST audit filter records a step POST. This joins the open difference on PUT audit entries.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 8 December 2026 (extension caller menu)

Source: 0493082605b8c5d291b63c7fd38d87ecd3aaae2f (merge of PR #4034, approved by jpgough-ms, closes #4027. First parent 58d655f3e91b4fd2d713f6b0301982132538ab87.)

- An extension screen can declare `"menu": "caller"`. Its side-menu and home-card links show only when the extension's `menuRoute` reply lists the screen id for the caller: `{"screens": [...]}`. The UI reads the route through the proxy, with the identity assertion. It shows no caller screen while the reply loads or after it fails.
- `menuRoute` must name a declared `GET` `readOnly` route with no path parameters. A manifest needs `menuRoute` and a `caller` screen together. The registry refuses `send-identity=false` with a `menuRoute`. `menu: false` is unchanged.
- The reply hides links only. It is not an access check. A link still opens the screen, and the route scope still controls access. The service must check each call.
- This is an additive manifest change, and `hubApi` stays 0. An older Hub refuses a manifest with `menuRoute` or `menu: "caller"`.
- Cross-component dependency: calm-hub-ui calls `menuRoute` and needs this version.
- Decision status: the merged PR is the decision for this code. Issue #4027 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 8 December 2026 (wizard step links)

Source: ce42f9a9d0f02c5951584b8d565de18e8319da3a (merge of PR #4031, approved by jpgough-ms, closes #4024. First parent 0493082605b8c5d291b63c7fd38d87ecd3aaae2f.)

- A wizard id and a wizard step id have at most 64 characters in `hubApi` 0 manifests. A longer id is refused as a bad manifest. This adds a limit to the 7 December wizard note.
- A screen destination can set `<wizard>.step` in `params` to a step id. Hub refuses a value that is not a step id. The key stays in the browser, as the table keys do, and Hub never sends it to the screen route.
- The limit of 12 now counts table keys and wizard step keys together. This supersedes "at most 12 table keys" in the 18 November table filters note.
- Cross-component dependency: calm-hub-ui reads and writes the key. The PR does not say how an older UI handles it.
- Decision status: the merged PR is the decision for this code. Issue #4024 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 8 December 2026 (namespace-only screen context)

Source: 46f82ac3b4e7c98c034db0155e068547baba99b9 (merge of PR #4030, approved by jpgough-ms, refs #4023. First parent b9f3be0af187f9e545f9c1b8036c9e7cccd12790.)

- A screen destination's `context` is a resource, or a namespace alone. The screen route gets `namespace` in its query and in its `{namespace}` path value, so `callerPermissions` and `read`, `write` and `admin` scopes work for a record screen. The contract is `blocks.schema.json` `$defs/screen`.
- Hub READ-checks the namespace of a namespace-only link that it passes on (search results, chat citations, form `next` links), as for a resource context. A link is not a permission. Each route call keeps its scope check.
- A form or wizard still needs a resource target. Existing screen links and URLs do not change.
- Cross-component dependency: calm-hub-ui reads and sends the namespace-only context. An older UI refuses such a link.
- Decision status: the merged PR is the decision for this code. Issue #4023 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 8 December 2026 (Office files in extension forms)

Source: e8002acbdef8673796685c1a95d41ba5e5828a84 (merge of PR #4032, approved by jpgough-ms, closes #4021. First parent 46f82ac3b4e7c98c034db0155e068547baba99b9.)

- A `file` field can accept PowerPoint (`.pptx`), Word (`.docx`) and Excel (`.xlsx`) files. Hub detects each type from the part names in the ZIP directory and never unpacks the archive. The rest of the 7 December note is unchanged.
- Hub refuses an Office file with a macro part, a ZIP64 or split archive, a comment, duplicate or overlapping entries, or bytes outside the entries. An Office file name must end in the extension of its type, in ASCII letters of any case.
- Hub checks part names only. It does not prove that a file has no macros or other active content, and it does not limit the unpacked size. The backend must treat the content as untrusted, limit the unpacked size and save the file with the extension of its `type`.
- `calm.extensions.file-types` can only narrow the accepted types. With no value, Hub allows every type it detects. Hub does not start if the list names a type that it cannot detect, or if an enabled extension accepts a type that the list does not allow. `file-types` is a reserved extension id.
- Cross-component dependency: calm-hub and calm-hub-ui each detect these types, and both test the same `extensions-test/office/cases.json` fixtures. The UI takes its types from `accept` and needs no setting.
- Legacy binary `.ppt`, `.doc` and `.xls` files are not accepted. They need a parser that is not built.
- Decision status: the merged PR is the decision for this code. Issue #4021 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 8 December 2026 (chat openings)

Source: 00d5d1c5c3bd76394050e48f58f826cb48ca1d48 (merge of PR #4033, approved by jpgough-ms, closes #4026. First parent e8002acbdef8673796685c1a95d41ba5e5828a84.)

- An entry with `opensConversation: true` can stream an opening. Hub accepts a chat request with no messages only for such an entry and only with a `context`. This supersedes the 19 November rule (1 to 100 messages, last from the user) for openings only.
- The field is additive and `hubApi` stays `0`. An older Hub refuses a manifest with it.
- Trust boundary: the PR says no architecture goes to the provider before the user agrees to share it. In the chat beside a resource, Share is on by default, so the context goes when the chat opens, before any message. No decision on that default for openings is recorded. The rule that context is sent only while Share is on still holds.
- The opening reply goes back to the route as the first `assistant` message. The manifest `opening` still never goes as history.
- Openings are audited as other chat messages, per `docs/docs/calm-hub/extension-points.md`. The PR does not change audit code.
- Cross-component dependency: calm-hub-ui sends openings. The PR does not say how an older UI handles the field.
- Decision status: the merged PR is the decision for this code. Issue #4026 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 9 December 2026 (chat menu)

Source: d8215f1e42467d46485c6eb3ebf50033205852a9 (merge of PR #4042, approved by jpgough-ms, closes #4041. First parent 00d5d1c5c3bd76394050e48f58f826cb48ca1d48.)

- A `chat` entry accepts `menu`, with the same values as a screen: `true` (default), `false` or `caller`. This extends the 8 December screen rules to chat entries.
- The `menuRoute` reply takes an optional `chats` list beside `screens`: `{"screens": [...], "chats": [...]}`. This extends the 8 December reply contract. A chat id and a screen id can match, so the lists stay separate.
- A `caller` screen or chat needs `menuRoute`, and `menuRoute` needs one. The other rules are unchanged.
- `menu` hides links only. Search, the inspector and a direct link still open the chat, and the route scope still controls access.
- An older Hub refuses a manifest with chat `menu`. calm-hub-ui needs this version to read `chats`.
- Decision status: the approved, merged PR is the decision for this code. Issue #4041 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 9 December 2026 (chat companion)

Source: 85743426bf0ff3bc120a7e96ce3ee6c9ade5a796 (merge of PR #4043, approved by jpgough-ms, closes #4040. First parent d8215f1e42467d46485c6eb3ebf50033205852a9.)

- A `chat` entry can name a `companion`, the route of a `designer-tab` of the same extension. The chat beside a resource shows that tab's blocks above the conversation. Hub refuses a manifest whose `companion` is not such a route, and refuses the field on any other entry. The field is additive and `hubApi` stays `0`. An older Hub refuses a manifest with it.
- The companion adds no route or scope. The designer-tab route keeps its proxy, identity and scope rules.
- Cross-component dependency: calm-hub-ui draws the companion and needs this version. An older UI shows no companion.
- Decision status: the approved, merged PR is the decision for this code. Issue #4040 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 9 December 2026 (inspector width)

Source: 216b83a81ca01b7f98e3360137e20fba40849aca (merge of PR #4047, approved by jpgough-ms, closes #4046. First parent 85743426bf0ff3bc120a7e96ce3ee6c9ade5a796.)

- An extension manifest can set `inspectorWidth`, an integer from 320 to 1600. The inspector opens at that width on the extension's views, and on its chat when the extension is the chat provider. The field is additive and `hubApi` stays `0`. An older Hub refuses a manifest with it.
- A user can resize the inspector and the chat companion. Each extension keeps its own width for the session.
- The open inspector tab and the chosen view of each extension are kept per browser history entry, in session storage. Hub stores none of this, and the URL does not change.
- Cross-component dependency: calm-hub-ui reads `inspectorWidth` and needs this version.
- Decision status: the approved, merged PR is the decision for this code. Issue #4046 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 10 December 2026 (chat availability)

Source: 16cfb3f095f674f490d09791c79b577efc2b6956 (merge of PR #4058, approved by jpgough-ms, closes #4051. First parent 216b83a81ca01b7f98e3360137e20fba40849aca.)

- A `chat` entry can set `"availability": "caller"`. The UI then shows the chat in the menu, on the home card, in the inspector, in search and at `/chat` only when the `chats` list of the `menuRoute` reply names it. While the reply loads, or when it fails, the chat does not show. This extends the 9 December chat menu note: `menu` still hides links only, and `availability` hides every surface.
- The loader refuses an `availability` chat with no `menuRoute`. This extends the 8 and 9 December `menuRoute` rules. The merged Java code only parses the field and checks it at start up. The hiding is in calm-hub-ui. The route `scope` still controls access, and the service must check each message.
- Additive. `hubApi` stays `0`. An older Hub refuses a manifest with this field. calm-hub-ui needs this version.
- Decision status: the merged PR is the decision for this code. Issue #4051 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 10 December 2026 (extension proposals)

Source: 5abe0a65b4be7819992a06864817fca506ac07d5 (merge of PR #4060, approved by jpgough-ms, closes #4048. First parent a259c8891c63b4cbd3ae5812e0753137d97cbbcd.)

- An extension can propose an architecture in a form or wizard reply, a chat `proposal` event or a `proposal` block. Hub saves it only after the user reviews it and presses Save. The save uses the user's WRITE grant, so `createdBy` is the user. The extension gets no write grant and no CALM Hub account. This is a new write path from extension content into the store.
- `POST /api/calm/extensions/{id}/proposals/check` checks the document against `core.json` of the release that its `$schema` names. It saves nothing. An unknown `$schema` fails. Hub does not check against the 2020-12 meta-schema. The check is exempt from the read-only filter, as the proxy, form, chat and wizard paths are.
- `POST /api/calm/extensions/{id}/proposals/save` writes an architecture through the name-based path. A refusal is audited. A numeric id with no name gets `409`. A release cannot be overwritten. A read-only Hub gives `405`. A body over the extension's `max-response-bytes` plus 16 KiB gives `413`.
- Hub writes `metadata.calm.proposal` (the extension id and whether the user changed the proposed target) with the version. Any other version write clears it. `calm` is the key that the 2 December note reserves for CALM tooling, so this is a Hub-owned key under it.
- Proposals live in the browser only. Hub stores no draft.
- Decision status: the merged PR is the decision for this code. The PR asked maintainers for input on the read-only exemption of the check, and no separate decision is recorded. Issue #4048 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 10 December 2026 (chat companion refresh)

Source: fe378a97a4e12992d9f56007f1eacfe7453e9adb (merge of PR #4055, approved by jpgough-ms, closes #4053. First parent df2829a6b76ca8216d61a17eee7e9abe592cd555.)

- A `chat` entry with a `companion` can set `refreshCompanion`: `"never"` (default) or `"after-reply"`. The field is additive and `hubApi` stays `0`. An older Hub refuses a manifest with it.
- With `"after-reply"`, the UI refreshes the whole extension after each reply that ends with `done`, as it does after a confirmed write. An `error` or Stop does not refresh. Other views of the extension load again when they next show. This extends the 18 November note on reloads after a write.
- CALM Hub refuses `refreshCompanion` on an entry with no `companion`. The chat route, its audit and its scope rules are unchanged.
- Cross-component dependency: calm-hub-ui needs this version to refresh the companion after a reply.
- Decision status: the merged PR is the decision for this code. Issue #4053 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 10 December 2026 (chat attachments)

Source: 79aed6bd2d116aa11b4d2c7d943ba0ac7587ca65 (merge of PR #4057, approved by jpgough-ms, closes #4050. First parent fe378a97a4e12992d9f56007f1eacfe7453e9adb.)

- A `chat` entry can set `attachments`: `accept`, `maxBytes` and `max` (1 to 5, default 1). Files use the form `file` field rules: types detected from the bytes, `calm.extensions.file-types`, and the Office checks. A chat whose attachments cannot fit `max-request-bytes` stops start up. The field is additive, and `hubApi` stays `0`.
- Only the last user message sends file content. An earlier message names each file with `name`, `type` and `size`, and Hub refuses content there. Hub refuses attachments on an assistant message or on an entry that declares none.
- Trust boundary: file content now leaves Hub for the chat route, as message text does. Hub stores no conversation, and the UI keeps drafts in memory only. The route must treat content as untrusted.
- Audit: the chat `READ` entry adds `attachment:<type>:<size>` for the files of the last message. It never holds a name or content.
- Size: the message text reserve is 6 bytes for each character. It does not cover a shared context. A `413` keeps the files in the draft. The shared size budget depends on #4059, which is not decided here.
- Cross-component dependency: calm-hub-ui sends attachments and needs this version.
- Decision status: the merged PR is the decision for this code. Issue #4050 still shows "Design reviewed and approved" unchecked.

## Correction, 10 December 2026 (GitHub sync isolation)

Source: 62b77f64d415b1624a3e68fbd0258c42e8fae234 (merge of PR #4037, approved by rocketstack-matt, fixes #4005. First parent 79aed6bd2d116aa11b4d2c7d943ba0ac7587ca65.)

- A runtime exception while syncing one GitHub namespace now fails only that namespace. The other namespaces are still fetched, and the registry is still rebuilt. This resolves the 6 December difference about #4005.
- Startup skips, with a warning, an entry with a blank repo or an invalid branch name. An explicit empty branch (`name|repo|`) is now skipped. Before this change it fell back to `main`. An entry with no branch field still defaults to `main`.
- The merged PR is the decision for this code. The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 10 December 2026 (chat status event)

Source: ef65a31ca165d10bd160c450c114ae2ade988ec4 (merge of PR #4056, approved by jpgough-ms, closes #4052. First parent 12b067026c988718507cd1efbb4d71fb18ba0376.)

- The chat stream has a `status` event, `{"text": "..."}`, for progress before the first `delta`. It adds to the `delta`, `citation`, `suggestions`, `proposal`, `done` and `error` events.
- Hub drops a `status` that is not one line of 1 to 200 characters with no control character. Hub does not keep it or send it back as history.
- The PR says a `status` resets the idle timeout. The stream timer code is not in the changed paths. Only its test file changed.
- Additive. `hubApi` stays `0`. An older UI ignores the event. calm-hub-ui needs this version to show it.
- Decision status: the merged PR is the decision for this code. Issue #4052 still shows "Design reviewed and approved" unchecked.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 10 December 2026 (chat hubData and namespace context)

Source: 812cc00f70021ae6c60fdfbfaa366626fd4c2a5f (merge of PR #4059, approved by markscott-ms, closes #4049. First parent d809735f9fc9b979908682bc8f2f0777b7ac9074.)

- A `chat` entry can declare `hubData`. For a shared context, Hub reads it with the caller's scope and adds it to the chat request. A message that shares nothing gets no `hubData`. A chat route cannot declare `document`.
- New `hubData` values `patterns`, `standards` and `interfaces` send the latest version that is not archived of each document, for the namespace and each readable parent. Each value is at most 50 items and stays within the body limit. `hubData.truncated` names each list that a limit cut. A store failure gives `503` and is audited as a failure.
- Designer tabs and detail panels can use the new values. A `hubData` route needs `{resourceType}/{resourceId}` in its path only for `document`.
- A shared chat context can be a namespace alone. Hub read-checks that namespace. This extends the 8 December namespace-only screen context.
- Trust boundary: when the user shares a namespace, its patterns, standards and interfaces leave Hub for the chat provider, read with the user's scope. The provider keeps them under its own retention. This extends the 19 November chat note, which covered only shared architecture context.
- Additive. `hubApi` stays `0`. Cross-component dependency: calm-hub-ui offers the namespace share from the namespace page in the same PR.
- Decision status: the merged PR is the decision for this code. Issue #4049 still shows "Design reviewed and approved" unchecked. The `decorators` value for `hubData` is not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 24 December 2026 (CALM 1.4)

Source: 314388f7af5481142c95b79f0dce87ed9dcdf990 (merge of PR #4072, approved by rocketstack-matt, closes #4070. First parent 082e7fb18717170c0cb4fda1009e4b5fdb2dd1b1.)

- The npm packages supply releases 1.0 to 1.4. Hub bundles 1.4 through `versions.txt` and `1.4/files.txt`, serves the 1.4 schema, and lists it in `/calm/schemas`. The statements above that list 1.0 to 1.3 apply only before this change.
- Generated architecture timelines refer to CALM 1.4 (`TIMELINE_SCHEMA`). The 24 October timelines correction for 1.3 applies only before this change.
- A decorator that names the 1.4 `$schema` is validated against the bundled 1.4 schema. It may omit `applies-to`, and `target-type` may include `flow`. A decorator that names 1.3 keeps the 1.3 rules. The PR does not change Hub's Java decorator code.
- Tool support for branching timelines and for removal of relationship `protocol` is not in this PR. Not decided or built here.
- Cross-component: calm-models, the VS Code requirement validator and the docs follow 1.4 in the same PR.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 17 December 2026 (Node minimum)

Source: 50df6ac89055f3e7c296f92c369940c0129ede88 (merge of PR #4134, approved by rocketstack-matt, fixes CVE-2026-143945 in Node.js).

- The project now needs Node `>=26.15.1 <27.0.0-0` or `>=27.0.0-alpha.0.4.0`, with npm 11.21.3. This supersedes "Node 26.0.0 or newer" above. `engine-strict=true` blocks installs on other versions.
- The C4 and ea-layers extension services accept a wider range: Node 22.12 or later below 26, and the same 26.15.1 and 27 alpha ranges. Their Docker images and the `calm-hub-keys` Compose step use `node:26.15.1-alpine`.
- Decision status: the approved, merged PR is the decision for this code. Hub's Java 21 target is unchanged.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 18 December 2026 (CALM Hub layout)

Source: 45cfb2f2f3b450b59c70f2e5000ae297934465e4 (merge of PR #4132, approved by jpgough-ms, step 3 of #4124, closes #4130. First parent 8776fd5c617f25b0703bdf33f353a4301936a814.)

- CALM Hub UI gets its diagram layout and edge routing from `layoutGraph()` in `@finos/calm-diagram/layout`. Its own copy of the ELK layout and routing is removed. Folding, dragging, snap to grid, saved layouts, the version comparison, the reroute workers and the 10 s limit stay in `calm-hub-ui`. The limit is passed to the shared layout as `LAYOUT_TIME_LIMIT_MS`.
- Cross-component dependency: `calm-hub-ui` now depends on `@finos/calm-diagram`. The change is in the UI only. No Hub server code changes.
- Decision status: the merged PR is the decision for this layout code. Issues #4124 and #4130 still show "Design reviewed and approved" unchecked. Node packs in CALM Hub (step 4 of #4124) are not decided here.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Team note, 21 December 2026 (whole-target decorators)

Source: a96213f04af72715da83f8da2215433eaf918efe (merge of PR #4170, approved by rocketstack-matt. It makes ADR 0024 Accepted and supersedes the `applies-to` sentinel section of ADR 0015. The PR changes only Markdown.)

- A decorator for the whole target has no `applies-to`. Hub's own writers omit the field for it. This is decided, not built: no Hub writer uses the sentinel or writes a `validation` decorator yet.
- Readers treat a missing, an empty or a version-URL-only `applies-to` as the whole target. This is a decision for readers. No Hub code changes in this merge. Hub UI support is #4074, which is not approved.
- Stored decorators keep the old form. Hub does not rewrite them. A reader outside Hub that does not know the old form shows the version URL as an element id.
- A finding's `subject` can still be the version URL.
- Issue #4074 still shows "Design reviewed and approved" unchecked. The 19 November lens badge rule places badges by element id only, so a whole-target decorator gets no lens badge.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 22 December 2026 (numeric proposal save)

Source: 38398ec5101c6741852be560767e097ccdf96339 (merge of PR #4197, approved by markscott-ms, closes #4107. First parent 5e0323be5d798b5ad945ed72ea97242e3ee08b30.)

- A proposal save to a numeric id with no name adds the version through the numeric id, with the same version rules as a named architecture. The 10 December note that says a numeric id with no name gets `409` applies only before this change.
- A numeric id with a name still saves on the name. A number that matches no architecture gets `404`. A version saved on a number has a Location on the numeric API. GitHub mode gives `501`.
- A release still cannot be overwritten. The grant rules are unchanged.
- Decision status: the approved, merged PR is the decision for this code.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

## Correction, 23 December 2026 (applied chat proposals)

Source: 2a68d4194a322506acf7c6d75b8a44a6e832c3e2 (merge of PR #4198, approved by markscott-ms, closes #4108; first parent 139527fd9ddfaba2eccf03819b28d599ab0fdbca).

- The 10 December statement that Hub saves a proposal only after the user reviews it and presses Save applies only when the operator does not set `calm.extensions."<id>".apply-proposals=snapshot`. Without that setting, apply gives `403`.
- With the setting, `POST /api/calm/extensions/{id}/proposals/apply` saves a chat proposal with the user's WRITE grant, without a review. Only the chat provider can apply. A read-only Hub gives `403`.
- Apply never writes a release. It saves the next free minor snapshot of the base, or overwrites the snapshot that the same conversation of the same extension last saved. An overwrite loses earlier content of that snapshot.
- The conversation id comes from the request. The own-snapshot rule therefore limits accidental overwrites, not a user with WRITE.
- A change is schema-checked (`422`) and size-limited (`413`). Undo, which restores `before` over the conversation's own snapshot, skips both checks and gives `409` for any other version.
- Applied versions carry `calm.proposal` with `conversation` and `applied: true`. Other writes clear it, as before.
- Known gap, open: #4204. An unnamed architecture can get a placeholder name, such as `Architecture 5`.
- Decision status: the merged PR is the decision for this code. Issue #4108 still shows "Design reviewed and approved" unchecked, and it asks maintainers for input on writes without a confirmation step.
- Cross-component dependency: calm-hub-ui needs this version for Apply changes, Undo and Show changes.
- The other constraints above are unchanged, including the open difference on PUT audit entries.

