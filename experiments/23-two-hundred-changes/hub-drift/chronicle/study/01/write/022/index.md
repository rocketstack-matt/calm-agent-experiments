# Hub before the next release

26 October 2026, after integration 022 (PR #3480). Source: e6fe2e03deba8b8db10f3b9dd039f1e22e26f6af.

## Hub web app (browser)

The Hub web app shows diagrams. Saved node positions use an internal Hub format, outside the CALM specification.

- browser → server: The web app uses Hub’s REST API.

- decorators: A decorator’s `schema` is optional in the web app’s contract, as `$schema` is in CALM.

## Hub (server)

Hub runs on Quarkus. Its Java build targets 21 and the project needs Node 26.0.0 or newer.

- server → permissions: Hub checks resource permissions on REST requests.

- server → storage: Hub reads and writes through the stores.

- server → schemas: The Hub build bundles the released schemas, 1.0 to 1.3, with a hand-maintained file index. The releases come from the `@finos/calm-schema` npm packages. Seeds load only the 2026-03 draft from `calm/`, until #3240 step 6 removes it. The 1.0 release candidates and the 2025-03 draft are no longer loaded, but calm.finos.org still serves them. A new release fails the Hub build until versions.txt lists it and it has a files.txt. Generated architecture timelines refer to the last release in versions.txt (CALM 1.3). A test fails when they name another release.
- seed data gap: The 16 AI governance control requirements and the `mcp-api-pipeline` architecture fail validation against every CALM version, although they declare 1.3. Tracked in #3469.

- standards: Hub seeds hand-copied decorator standards from calm-schema releases into `finos.calm`: deployment 1.0 (standard id 1, seeded first), Kubernetes 1.0 and control evaluation 1.0. They replace the draft deployment standard. Their calm.finos.org `$id`s return 404 until calm-schema can publish `standards/*`. This is a stopgap: the source decision (#3434) is open. Seed deployment decorators target architectures only.

- audit: The REST audit filter records successful and unauthorised or forbidden POST, PUT and DELETE requests after routing. Database audit entries are append-only. No REST endpoint exposes the log.

- identity: The `$id` of each name-based document is `CALM_HUB_BASE_URL` plus its path. The default is `http://localhost:8080`. The read-only images set `https://hub.calm.finos.org`, so their seeded documents resolve on that Hub. Override it with `-e CALM_HUB_BASE_URL`. The EC2 host gets the compose value only after `docker compose up -d`; until then it can serve localhost ids.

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

Standalone uses an embedded Nitrite 5.4.2 database (4.5.0 before #3480). The writable builder allows `org.bson.Document`, so writable files from 4.5.0 keep their decorators. The read-only builder has no such allowance. The read-only distribution opens a preloaded one without writes. The seed script `create_standards` loads every subdirectory of `mongo/standards/finos.calm/` through the numeric API, deployment first. The name-based seed skips those subdirectories.

- decorator data: Stored values are Nitrite documents, lists and JDK types only. Extended-JSON keys such as `$numberDecimal` are plain data, not converted. Invalid or non-object JSON gives 400.

## GitHub registry (repos)

The GitHub registry rebuilds from clones on sync. Each namespace maps to a repository and branch. Versions are commit hashes, never latest. It treats standards/ and standard-nodes/ as standards. Merged code (4f26674, #3376) replaces the building-blocks/ alias with standard-nodes/, which the VS Code plugin writes to. Files there are one-node architectures, not JSON Schemas. Markdown files are still served as Standards. The agreed decision is only that a reusable node definition is a Standard (#3052). The folder layout is not agreed, and #3228 (open) proposes removing the standard-nodes/ alias and the Markdown Standards.

## Schema packages (schemas)

The npm packages supply releases 1.0 to 1.3. They do not include standards. How Hub gets standards is open (#3434).
