# Hub before the next release

22 October 2026, before the first integration. Source: 8394ce9158b94e87e80d9cdd61924dd6da892237.

## Hub web app (browser)

The Hub web app shows diagrams. Saved node positions use an internal Hub format, outside the CALM specification.

- browser → server: The web app uses Hub’s REST API.

## Hub (server)

Hub runs on Quarkus. Its Java build targets 21 and the project needs Node 26.0.0 or newer.

- server → permissions: Hub checks resource permissions on REST requests.

- server → storage: Hub reads and writes through the stores.

- server → schemas: The Hub build bundles the released schemas with a hand-maintained file index. Generated architecture timelines name CALM 1.3 in `$schema`; a test requires this to match the last release in the index (`versions.txt`).

- audit: The REST audit filter records successful and unauthorised or forbidden POST, PUT and DELETE requests after routing. Database audit entries are append-only. No REST endpoint exposes the log.

- identity: Hub builds the served `$id` of each name-based document (`/calm/namespaces/...`) from `CALM_HUB_BASE_URL`, default `http://localhost:8080`. The read-only images instead default to `https://hub.calm.finos.org`, wherever they run, because their seeded documents belong to that Hub; override it at run time (#3461).

- implements: To find implementations of a pattern, Hub checks each readable architecture’s $schema when queried. Compare the path to that pattern version, ignoring host and normalising version spellings. A missing pattern version gives 404. Do not infer a match from similar shapes.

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

## GitHub registry (repos)

The GitHub registry rebuilds from clones on sync. Each namespace maps to a repository and branch. Versions are commit hashes, never latest. It treats standards/ and building-blocks/ as standards.

## Schema packages (schemas)

The npm packages supply releases 1.0, 1.1, 1.2 and 1.3. Hub’s schema index lists all four.

- standards: calm-schema owns the released decorator standards, which these npm packages exclude. Hub’s seed data holds exact, hand-copied deployment, Kubernetes and control-evaluation 1.0 files for `finos.calm`, keeping their calm.finos.org `$id`s, which currently return 404. Change them in calm-schema, not here. Copying is interim: future delivery is undecided (#3434).
