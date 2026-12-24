# Hub before the next release

Baseline 22 October 2026 (8394ce9158b94e87e80d9cdd61924dd6da892237), updated for integration 034, 2 November (03f31f376ebcadcf2b2a7a95e0180bde748dc9f1).

## Hub web app (browser)

The Hub web app shows diagrams. Saved node positions use an internal Hub format, outside the CALM specification.

- browser → server: The web app uses Hub’s REST API.

- node style (shared with vscode): Node colours travel in node metadata `standard-node-style` (`background`, `text`). The Hub visualiser reads it; the VS Code canvas reads it; its appearance panel and SVG import write it. Old keys `building-block-style` and `fidelity-style` are ignored, so such nodes show default colours; #3550 asked for no compatibility reads (#3587).

## Hub (server)

Hub runs on Quarkus. Its Java build targets 21 and the project needs Node 26.0.0 or newer.

- server → permissions: Hub checks resource permissions on REST requests.

- server → storage: Hub reads and writes through the stores.

- server → schemas: The Hub build bundles the released schemas with a hand-maintained file index. Generated architecture timelines name CALM 1.3 in `$schema`; a test requires this to match the last release in the index (`versions.txt`).

- audit: The REST audit filter records successful and unauthorised or forbidden POST, PUT and DELETE requests after routing. Database audit entries are append-only. No REST endpoint exposes the log.

- identity: Hub builds the served `$id` of each name-based document (`/calm/namespaces/...`) from `CALM_HUB_BASE_URL`, default `http://localhost:8080`. The read-only images instead default to `https://hub.calm.finos.org`, wherever they run, because their seeded documents belong to that Hub; override it at run time (#3461).

- implements: To find implementations of a pattern, Hub checks each readable architecture’s $schema when queried. Compare the path to that pattern version, ignoring host and normalising version spellings. A missing pattern version gives 404. Do not infer a match from similar shapes.

- plugin sign-in: Public endpoints `/api/calm/auth/plugin-login` and `/plugin-callback` run OIDC code flow with PKCE for the VS Code extension. State is single-use and cookie-bound. The callback page exchanges the code in the browser and passes the ID token (else access token) to a localhost callback in the query string.

## VS Code extension (vscode)

- vscode → server: The extension reads namespaces, Standards, patterns and controls over Hub’s REST API. It signs in through Hub only if `/api/calm/auth/config` reports OIDC enabled. It listens on 127.0.0.1, checks its nonce, and keeps tokens in VS Code secret storage per Hub URL. Its caches under `~/.calm/cache` are also split by Hub; the per-version cache skips `-SNAPSHOT`.

- Standards format: The extension reads node type, name and controls from `nodes[0]`, i.e. a one-node architecture stored as a Standard (temporary exception below).

## MCP tools (mcp)

The MCP tools are experimental. Their HTTP endpoint is POST /mcp, off unless the operator enables it.

- mcp → storage: The tools also use the stores. MCP requests do not pass through the REST filters.

## Permissions (permissions)

Permissions distinguish namespaces from flat control domains. The usual deployment requires authentication.

- permissions → storage: The permission checker uses stored grants.

- read: For a namespace read, check every level including the namespace. A write or admin grant at any ancestor or the namespace itself covers that action. Write includes read. Admin includes both. A deployment can bypass namespace read checks by enabling public read.

- grants: Ordinary namespace creation gives everyone read access there. A named user or the wildcard can receive read or write, but only a named user can be an admin. Global admins bypass the checks. Deleting content requires global admin.

## Store interfaces (storage)

Store interfaces let Hub choose a backend at runtime.

- storage → mongo: In that mode the stores need an external database.

- storage → local: The same store interfaces work without a database server.

- storage → repos: GitHub mode reads the registry without a database. Unsupported writes return 501.

- versions: Both databases now use shared helpers to separate headers from versions for architectures, patterns, flows, standards, interfaces, timelines and decision records. Store semantic versions with dots. Decision revisions stay numeric and their titles are on the headers.

- controls: Control requirements and configurations now use two such helpers. That closes the deferral for controls only. Decorators still share a namespace document and updates overwrite in place. The team agreed to defer the redesign of decorator storage.

## MongoDB (mongo)

MongoDB is the default.

## Nitrite (local)

Standalone uses an embedded Nitrite database. The read-only distribution opens a preloaded one without writes.

- serialization: Nitrite 5 reads back only allow-listed types (its own and JDK), so stores must not write `org.bson` values. Decorator JSON is parsed with Jackson; extended-JSON keys such as `$numberDecimal` stay plain data.
- upgrade: Writable mode also allows `org.bson.Document`, so nested decorators written by Nitrite 4.5 stay readable. Read-only mode does not; its images are reseeded at build. Older values of other `org.bson` types are not covered.

## GitHub registry (repos)

The GitHub registry rebuilds from clones on sync. Each namespace maps to a repository and branch. Versions are commit hashes, never latest. It treats standards/ and standard-nodes/ as standards; building-blocks/ is no longer an alias. A JSON standard’s same-named `.md` sibling replaces it on local HEAD reads.

- Standards decision: Office Hours (#3052) agreed reusable node definitions are Standards, and a Standard is a JSON Schema, not a node or architecture. The merged code still differs (`standard-nodes/` alias, Markdown, extension’s `nodes[0]` shape). The reviewer of #3376 let this merge for the OSFF NY demonstration only. Clean-up under #3228: the extension reads JSON Schemas; Hub drops the alias and `.md` Standards.

## Schema packages (schemas)

The npm packages supply releases 1.0, 1.1, 1.2 and 1.3. Hub’s schema index lists all four. The Mongo and Nitrite seeds load only these releases; drafts are no longer seeded (#3496, #3510). Seeded patterns, previously still referring to 2025-03 draft definitions, now use 1.3 (#3513). Seeding does not validate documents. Instead, a test in `shared` (#3559, closes #3469) checks Hub’s seeded control requirements and release-schema JSON literals in both seed scripts against their `$schema`; it skips patterns and documents built by jq. The traderx “Add or Update Account” flow still declares 1.2 with old control keys (`control-requirement-url`). This record earlier called it invalid, but the new test selects it and the PR was approved: its validity is unconfirmed (no test result or flow schema checked).

- standards: calm-schema owns the released decorator standards, which these npm packages exclude. Hub’s seed data holds exact, hand-copied deployment, Kubernetes and control-evaluation 1.0 files for `finos.calm`, keeping their calm.finos.org `$id`s. #3240 reports them published there on 26 October. Change them in calm-schema, not here. Copying is interim: future delivery is undecided (#3434).
