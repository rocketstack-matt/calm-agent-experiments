# Hub before the next release

16 November 2026, after integration 083 (PR #3582, CALM Hub extensions design in CALM; ADRs 0009 and 0011–0017 accepted). Source: 107032061a24dd2cc8429e37db18e16fb745fce1.

## Hub web app (browser)

The Hub web app shows diagrams. Saved node positions use an internal Hub format, outside the CALM specification.

- decorator overlays (merged in #3705, #3709): The web app draws decorators on the diagram from decorator-view entries, which it reads from the extension registry. The built-in views are control evaluations and deployments, from the classpath manifests in `calm-hub/src/main/resources/META-INF/calm-extensions/builtin/`. If the registry cannot load, the UI draws a bundled copy, which a test keeps the same as the manifests. The Deployments tab is gone, and `?tab=deployments` opens the Decorators tab filtered to `deployment`.

- decorator view identity and legend (merged in #3714): The web app keys each decorator view by extension and view id, not by view id alone. A disabled extension frees its view id for another extension. Legend choices are kept per browser in local storage. With no stored choice, the built-in views and the first three extension views in registry order are on. Control-evaluation callouts use only the built-in view, so an operator view with that id does not drive them.

- browser → server: The web app uses Hub’s REST API.

- extensions (merged in #3708, approved): The web app loads the extension registry and shows extension screens, designer-tab contributions (in the Extensions tab, #3713), landing cards, detail panels and actions. It renders only the Tier 1 blocks (see Hub extensions). A failing extension stays in its own slot. A designer tab beside Diagram and JSON is not built.

- decorators: A decorator’s `schema` and `type` are optional in the web app’s contract, as `$schema` is in CALM. The Hub-owned `creationDateTime` and `updateDateTime` are UTC ISO-8601 strings that the API returns on every read (#3716). They are optional, because a decorator stored before #3716 has none.

## Hub (server)

Hub runs on Quarkus. Its Java build targets 21 and the project needs Node 26.0.0 or newer.

- server → permissions: Hub checks resource permissions on REST requests.

- decorator writes: REST and MCP decorator writes go through `DecoratorWriteService`. It refuses a body over 1 MiB (413), a wrong type for `$schema`, `unique-id` or `type` (400), a body with a Hub-owned field (`creationDateTime`, `updateDateTime`, `supersededDateTime`, `supersedes` or `supersededBy`) (400), and a decorator that does not match a bundled `$schema` (400). A `$schema` Hub bundles is checked with vertx-json-schema, against the decorator Standards in `META-INF/decorator-standards/` (listed in `files.txt`). In GitHub mode, every decorator write gives 501.

- server → directory: With `calm.auth.groups.provider=ldap`, Hub reads group membership from an LDAP directory through the UnboundID LDAP SDK, because Quarkus disables JNDI. The default is `none`. Native images refuse `ldap`, and Hub does not start with invalid LDAP settings. The bind password is a secret. TLS verifies the host name. GSSAPI sets JVM-wide Java security properties.

- server → storage: Hub reads and writes through the stores.
- validation and write seam (ADR 0015 and ADR 0016, accepted, not built): Architecture validation is planned as a Hub feature behind an SPI, and post-write events through a store write seam and outbox. Hub has no domain events and no validation service today. ADR 0017 says Hub checks bundled Standards itself, with no validator call.
- decorator times (storage, #3716): Hub stores `creationDateTime` and `updateDateTime` beside each decorator in MongoDB and Nitrite, not in it. `updateDateTime` changes on each in-place update. A superseded entry gets `supersededDateTime` and keeps its own `updateDateTime`. Times are UTC ISO-8601 with milliseconds, and every decorator read returns them, also through MCP. A decorator stored before #3716 has no `creationDateTime`, and Hub never invents one; an in-place update gives it an `updateDateTime` only. Absent times differ in shape: a decorator omits the field, a history entry sends `supersededDateTime: null`. A reviewer asked for one shape; the follow-up is not merged.

- server → schemas: The Hub build bundles the released schemas, 1.0 to 1.3, with a hand-maintained file index. The releases come from the `@finos/calm-schema` npm packages. Seeds load no drafts, and the Hub build and read-only images no longer read or mount `calm/` (#3496). calm.finos.org still serves the 1.0 release candidates and the 2025-03 and 2026-03 drafts until #3240 step 6 finishes. A new release fails the Hub build until versions.txt lists it and it has a files.txt. Generated architecture timelines refer to the last release in versions.txt (CALM 1.3). A test fails when they name another release.
- seed data: The 16 AI governance control requirements use `control-id` and `description`, and the `mcp-api-pipeline` architecture uses the CALM `controls` object with `requirement-url`, so the seeds validate against their `$schema` (#3559, closes #3469). `shared/src/calm-hub-seed.spec.ts` checks every seed document.
- seed draft references: The seed flows, architectures and patterns in `init-mongo.js`, `init-nitrite.sh` and the Cypress fixture declare CALM 1.3 (#3510, #3513). No seed refers to the removed 2024-04 or 2024-10 drafts. `calm-hub/k8s/` was removed in #3510, so the repo has no Kubernetes manifests.

- standards: Hub seeds hand-copied decorator standards from calm-schema releases into `finos.calm`: deployment 1.0 (standard id 1, seeded first), Kubernetes 1.0 and control evaluation 1.0. They replace the draft deployment standard, which #3496 deletes. Their calm.finos.org `$id`s resolve since 26 October 2026 (#3240 step 5). This is a stopgap: the source decision (#3434) is open. Seed deployment decorators target architectures only.

- audit: The REST audit filter records successful and unauthorised or forbidden POST, PUT and DELETE requests after routing. A decorator PUT that supersedes a reserved-type decorator gives an `UPDATE` of the old id and a `CREATE` of the new id. Database audit entries are append-only, except for the rollback step below. No REST endpoint exposes the log. Extension calls, REST or MCP, write `EXTENSION` entries (see Hub extensions). Before a rollback to a Hub that predates #3707, delete or archive the entries with the `READ` action or the `EXTENSION`, `FAILURE` or `UNKNOWN` values, because an older Hub cannot read them (developer guide).

- identity: The `$id` of each name-based document is `CALM_HUB_BASE_URL` plus its path. The default is `http://localhost:8080`. The read-only images set `https://hub.calm.finos.org`, so their seeded documents resolve on that Hub. Override it with `-e CALM_HUB_BASE_URL`. The EC2 host gets the compose value only after `docker compose up -d`; until then it can serve localhost ids.

- implements: To find implementations of a pattern, Hub checks each readable architecture’s $schema when queried. Compare the path to that pattern version, ignoring host and normalising version spellings. A missing pattern version gives 404. Do not infer a match from similar shapes.

- timelines: Timelines use the name-based API too, at `/calm/namespaces/{namespace}/timelines/{name}/versions/{version}`, and accept `-SNAPSHOT` versions. Numeric-ID timeline endpoints still work. `/architectures/{id}/timeline` matches a timeline whose moments reference the architecture by numeric or mapped URL. It reads the latest release, so a snapshot never shadows a release (#3631, first part of #3608).

## Hub extensions (extensions)

Partly built. PR #3582 (merged 16 November 2026, approved) accepts ADRs 0009 and 0011–0017. ADR 0010 was accepted in #3706. ADRs 0015 and 0016 are accepted but not built. Merged #3704 (approved) implements the manifest loading and listing parts. Merged #3706 (approved) signs the identity assertion and publishes the JWKS. Merged #3707 (approved) implements the proxy and its audit. Merged #3708 (approved) adds the Tier 1 blocks UI. Merged #3709 (approved) loads decorator views from the registry and ships the two built-in manifests. The proxy follows ADR 0011, which #3707 does not change. Streaming replies and their limits are not built. Hub calls an extension only through that proxy, for a declared route. The Hub UI on `main` calls declared routes from #3708. MCP extension tools call the proxy on `main` from #3712. The CLI (#3710) is built, per ADR 0014. The diagram tab registry (#3702) is internal to calm-hub-ui, not an extension API. Accepting the ADRs does not show native-image support. The step-0 spike (a native image run of the signer, `vertx-json-schema` and `ToolManager`) is not done.

- decision (ADR 0009, accepted): An extension is an external HTTP service. Hub loads no extension code. Hub proxies the extension's declared routes behind its own auth, scope checks, read-only rule and audit.
- install (loading merged in #3704, settings in #3707): Only the operator installs an extension. Hub reads manifests from `calm.extensions.dir` and the built-in classpath index at start up. The built-in index lists `control-evaluation` and `deployment` (#3709). The operator turns one off with its `enabled` setting. Per-id settings `calm.extensions."<id>".enabled`, `order`, `backend-url`, `allow-http`, the timeout and size limits and `max-concurrent-calls` work as properties or environment variables. Defaults are under `calm.extensions.http.*`. `calm.extensions.allow-without-auth` (default `false`) is for local development only. No API changes extensions at runtime.
- identity (ADR 0010 accepted; signing merged in #3706): Hub never sends the user's token to an extension. Each proxied call carries a request-bound assertion (`X-Calm-Hub-Identity`) signed by Hub with RS256 or ES256 with the JDK. The default lifetime is 60 seconds, at most 300. HS256 and shared secrets are rejected. Keys come from `calm.extensions.identity.*`, and `GET /api/calm/auth/jwks` publishes the public keys without credentials. A bearer token with `typ` `calm-ext+jwt` is refused in every auth mode. Hub does not start when an enabled extension has routes and no signing key. An extension calls Hub with its own service account, and Hub rejects the assertion as a credential.
- proxy (implemented in #3707; ADR 0011 accepted): Each route declares a scope, and Hub fails at start up without one. Hub matches declared routes only, applies the same ancestor rules as the permission checker, pins the backend host and does not follow redirects. Backends use HTTPS, except loopback or `allow-http=true`. Hub sends only allow-listed headers, never the caller's token. Replies carry `Content-Security-Policy: sandbox; default-src 'none'` and only allow-listed headers. A backend 401, 407, 5xx or 3xx other than 304 becomes `502`, and a timeout `504`. Hub refuses to start when an enabled extension has routes and `calm.auth.enabled=false`, unless `allow-without-auth` is set. A read-only Hub allows GET and `readOnly` routes only. `ReadOnlyRequestFilter` exempts only the proxy path, so the proxy enforces the rule. A POST needs a JSON Content-Type (`415`), also with no body. Replies are buffered; streaming is not supported.
- personal namespaces through the proxy (accepted in #3707 review; not an ADR): An extension route can take a personal namespace (`users.*`) or another private namespace. The backend then sees that data and may store it outside Hub's access control. An admin of the `users` root can write or admin each personal namespace through an extension route. The reviewer accepted both points. The alternatives, refusing `users.*` or an opt-in per extension, are not chosen.
- audit (implemented in #3707): A proxied call to a route that is not `readOnly`, including `GET`, is audited as entity type `EXTENSION` with the extension id, route id and assertion `jti`. Outcomes are `SUCCESS`, `DENIED` (scope refused), `FAILURE` (refused after the scope check, so no call was sent) and `UNKNOWN` (sent, but the reply failed or was unusable). Calls refused before the scope check (`404`, path `400`, `405`) are not audited.
- manifest (ADR 0012 accepted; checks merged in #3704): `extension.json` with `id` (the folder name), integer `hubApi` (0 in code, then 1) and `routes`. Commands and contributions refer to routes by id, except `decorator-views`, which need no route. Unknown fields are errors. A decorator overlay may have `hide`, `key` and `time` (the last two are JSON Pointers that keep the newest entry per key), and `default` is optional (#3709). The ids `dir`, `identity`, `http` and `allow-without-auth` are reserved (#3707). Hub also checks route scopes and path parameters, ambiguous routes, decorator view ids across enabled extensions and MCP tool names of at most 64 characters. Command `input` and `output` are checked only as objects, not as JSON Schema. A reviewer noted that ADR 0012 says a bad manifest stops Hub; the team has not decided this. The backend URL is configuration, not manifest. An enabled extension with routes needs `backend-url`, an absolute http or https URL with no user info, query or fragment.
- registry (merged in #3704, decorator views in #3709): `GET /api/calm/extensions` lists enabled extensions in order for any signed-in user, without backend URLs. The built-in extensions appear by default, so the list is not empty without configuration. Each entry carries its `decorator-views`. On a read-only Hub it leaves out write routes that are not `readOnly`, and the commands and contributions that use them. The proposal also omits other routes this Hub cannot run; the merged code does not.
- dependencies (accepted): UI, CLI and MCP all call the same proxied route. The MCP tools call the proxy service, because MCP requests skip the REST filters. The proxy is a JAX-RS resource. Hub adds no JWT library: the JDK signs (ADR 0010, #3706). `vertx-json-schema` is declared already (integration 058) and validates manifests (#3704) and MCP tool input and output (#3712). Native images include `META-INF/calm-extensions/**` and the JSON Schema 2020-12 meta-schemas. If Hub cannot load the 2020-12 meta-schema, it makes no MCP extension tools and logs an error.
- built-in features (accepted): Built-in features such as validation plug in through a CDI interface, not as extensions.
- UI (ADR 0013 accepted; Tier 1 merged in #3708, designer-tab contributions in #3713; iframe tier and a designer tab of its own not built): Three tiers. Decorator views need no extension code and Hub draws stored decorators. Blocks are JSON that Hub renders, and the Tier 1 blocks are merged. A cross-origin iframe tier comes later, without `allow-same-origin`. No extension code runs in Hub's origin, because the OIDC token sits in Web Storage. Module Federation and import maps with shared React are rejected. Deployments is a built-in decorator view and `DeploymentPanel` is removed (merged in #3705). Decorator views come from the registry since #3709.
- blocks contract (merged in #3708, approved): Hub serves the `hubApi` 0 blocks schema at `GET /api/calm/extensions/schema/0/blocks.schema.json`, for a signed-in caller. The schema allows markdown, keyValue, stats, table, cards, alert and links blocks. The UI renders each one, skips raw HTML in markdown, allows only http and https links, and refuses a path value that Hub would refuse, before the call. #3708 adds no reply validation in Hub.
- MCP tools (merged in #3712, approved; follows ADR 0014, accepted): Hub registers one `ext_<id>_<command>` tool for each command of an enabled extension, when `calm.mcp.enabled` is true. Hub checks the scope before the input schema, then calls the extension through the proxy, with the same rules as REST. Each input and output schema must use the 2020-12 subset that the MCP TypeScript SDK accepts. A command outside it gets no tool and a warning, and an extension never stops Hub from starting in this path. An output schema checks each 2xx reply, and a mismatch is a tool error. A read-only Hub makes no tool for a command whose route it cannot run. Input patterns match with RE2J. Manifests and their schemas remain trusted operator configuration. The rule that a bad command is skipped covers MCP tools only. ADR 0012 (a bad manifest stops Hub) is still undecided.
- CLI and MCP (ADR 0014 accepted): The CLI uses generic dispatch, `calm hub ext <id> <command>`, not generated subcommands. If the native spike fails, two static tools replace the MCP tools. The spike is not done, so native image support for the MCP tools is unverified.

## Conventions (conventions)

Versioned tool settings, one set per convention type. Decision: ADR 0019 (Implemented, PR #3744, approved). Only `c4-mapping` exists.

- decision: One resource, `/api/calm/namespaces/{ns}/conventions/{type}`, then `/{id}/versions/{version}`. Types are the `ConventionType` enum. Each names its path segment, schema `$id` and schema file in `META-INF/calm-convention-types/`. A new type needs a schema file and an enum constant, not new storage or endpoints.
- validation: Hub checks each write against its type's schema. An unknown type gives 400. Hub does not start when a bundled type schema is missing or its `$id` differs.
- versions: Immutable. Create gives 1.0.0.
- defaults: `{type}/default` names one convention version in the same namespace. Setting or removing needs ADMIN. A read needs READ. It returns the default of the namespace, else of its nearest ancestor (`org.ab.cd`, `org.ab`, `org`), with `inherited`. A default that names an unreadable convention is skipped with a warning. No default in the chain gives `204 No Content` (#3745, superseding 404). An unknown namespace still gives 404, so a client must read 204 as "no default" and 404 as an error.
- lifecycle: Conventions have no DELETE. A default can be removed (204). A namespace that holds a convention or a default cannot be deleted, because children inherit it.
- storage: Mongo collections `conventions`, `conventionVersions` and `conventionDefaults`, with one default per namespace and type (schema version 17). Nitrite is the same, under a store lock. GitHub mode is read only: `conventions/<type>/*.json`, with `default.json` as the default. Hub does not validate those files.
- audit: REST writes record `CONVENTION` and `CONVENTION_DEFAULT` entries.
- temporary exception: The bundled `c4-mapping` schema is a copy of the calm-schema#54 change. Replace it when that is published (ADR 0019).
- clients: The CLI (`calm hub push|pull|list convention`, #3745) and `CalmHubClient.getNamespaceDefaultConvention` treat 204 as no default and throw on 404. The calm-hub-ui namespace page lists conventions and the applicable default read-only (#3746), and reads 204 the same way. It uses the existing REST API only.

## MCP tools (mcp)

The MCP tools are experimental. Their HTTP endpoint is POST /mcp, off unless the operator enables it.

- conventions: `ConventionTools` are read tools for a convention and the resolved default. No MCP tool writes conventions. See Conventions.
- versions (merged in #3761): Read tools accept the same versions as their REST endpoints: semver or, in GitHub mode, a commit SHA. Architecture, pattern, standard, interface and timeline read tools also accept `-SNAPSHOT`. Create and update tools accept semver only.

- mcp → storage: The tools also use the stores. MCP requests do not pass through the REST filters.
- read-only: On a read-only Hub (`calm.readonly=true`), each MCP tool that changes data returns a tool error before the permission check. Each `*Tools` class needs `@ReadOnlyHubGuard`, and a test fails without it (#3699). Read tools still run. `tools/list` hides the write tools for all users (#3721, `ReadOnlyHubToolFilter`). `tools/call` still gets the read-only error. A tool registered through `ToolManager` has no method, so it stays listed and must refuse writes itself.
- namespaces: While personal namespaces are on, `createNamespace` rejects a direct child of the root. Personal namespaces come only from `PUT /api/calm/me/namespace`.

## Permissions (permissions)

Permissions distinguish namespaces from flat control domains. The usual deployment requires authentication.

- permissions → storage: The permission checker uses stored grants.

- reserved decorator types: An operator lists the writers of a type in `calm.decorators.reserved."<type>".writers`. Hub checks them after the WRITE check, for REST and MCP. Other callers get 403 or a tool error, and a namespace grant does not override this. No type is reserved by default. Delete needs global admin and removes the whole history.

- read: For a namespace read, check every level including the namespace. A write or admin grant at any ancestor or the namespace itself covers that action. Write includes read. Admin includes both. A deployment can bypass namespace read checks by enabling public read. Extension routes still need a signed-in caller, also with public read (#3707).

- search: Search returns namespaced results only from readable namespaces, and controls only from readable domains. A result with no owner is skipped when a filter applies. Search and MCP search both pass the readable domains to the store. Both include group grants.

- grants: Ordinary namespace creation gives everyone read access there. Personal namespaces are the exception. A named user, a group or the wildcard can receive read or write. Only a named user or a group can be an admin. Global admins, including members of a group with a GLOBAL admin grant, bypass the checks. Deleting content requires global admin.

- group grants: A group grant applies to each direct member and follows the same rules as a user grant. Membership comes from one resolver: `none` by default (no group access), or `ldap`. Nested groups are not resolved, and a deployment can replace the resolver with its own source in code. A resolver exception gives no group access. The built-in LDAP resolver keeps cached memberships through a directory outage until they expire, and denies uncached groups. The permission checker reads group grants only when user grants deny.

- personal namespaces: Built in #3690 (ADR 0018, `Accepted`), with the Hub UI card in #3692. This supersedes the earlier "not built" status. Off by default (`calm.namespaces.personal.enabled`). Start-up creates the root (`users`) with a `*` read grant. If the root exists without one, start-up logs an error and Hub adds nothing. `PUT /api/calm/me/namespace` creates `users.<segment>`, with an ADMIN grant for the caller and no `*` read. The segment replaces `.`, `@` and `_` with `-`. Other characters give 422. `GET` and `PUT` return 404 unless auth is on, Hub is not read-only or in GitHub mode, and the root has a `*` read grant (checked per request). "Owned" needs an `admin` grant on the namespace itself. ADMIN on the root does not count for ownership, but it gives WRITE and ADMIN, not READ, on each personal namespace. A taken segment gives 409. A namespace with no grants can be claimed only by the principal named in its description. If the owner grant fails, the new namespace is deleted. With public read on, all users can read personal namespaces. `GET` reports a namespace that the caller can claim (no grants, named in its description) as not created (`exists: false, owned: false`), since #3692. Before #3692 it reported it as taken. The CLI (`calm hub whoami`, `calm hub create my-namespace`) is built in #3693. The starter architecture is built in #3694 (approved, merged). After the owner grant, Hub writes `my-architecture` 1.0.0 as the server, through the normal document path, with `$schema` set to the newest bundled release. Its actor is named after the principal. Operators can turn it off with `calm.namespaces.personal.starter-architecture` (default `true`). A failed write logs a warning and the PUT still returns 201, so a namespace can exist without it. A PUT that returns 200 does not write it again. The REST audit filter records only the PUT.

## Store interfaces (storage)

Store interfaces let Hub choose a backend at runtime.

- storage → mongo: In that mode the stores need an external database.

- storage → local: The same store interfaces work without a database server.

- storage → repos: GitHub mode reads the registry without a database. Unsupported writes return 501.

- versions: Both databases now use shared helpers to separate headers from versions for architectures, patterns, flows, standards, interfaces, timelines, decision records and conventions. Store semantic versions with dots. Decision revisions stay numeric and their titles are on the headers.

- controls: Control requirements and configurations now use two such helpers. That closes the deferral for controls only. Decorators still share a namespace document (#3639 is open). An update to an unreserved decorator overwrites it in place. An update to a reserved-type decorator stores a new decorator that supersedes the old one, and `GET .../decorators/{id}/history` returns the chain. The team agreed to defer the redesign of decorator storage.

- user access: Each grant stores `subjectType` (`user` or `group`). A row without it is a user grant, so no migration is needed. The unique indexes do not include it, because user and group names are unique. User lookups exclude group rows.

## MongoDB (mongo)

MongoDB is the default. The oldest supported version is 5.0 (#3700). MongoDB 4.4 refuses a `$`-prefixed key in an update, so it cannot store a decorator that has a `$schema`.

## Nitrite (local)

Standalone uses an embedded Nitrite 5.4.2 database (4.5.0 before #3480). The writable builder allows `org.bson.Document`, so writable files from 4.5.0 keep their decorators. The read-only builder has no such allowance. The read-only distribution opens a preloaded one without writes. The seed script `create_standards` loads every subdirectory of `mongo/standards/finos.calm/` through the numeric API, deployment first. The name-based seed skips those subdirectories.

- seed contract: `init-nitrite.sh` has no `-s, --schema-path` option and no `CALM_SCHEMA_BASE_PATH`. A caller that passes `-s` fails with "Unknown option" (#3496).

- decorator data: Stored values are Nitrite documents, lists and JDK types only. Extended-JSON keys such as `$numberDecimal` are plain data, not converted. Invalid or non-object JSON gives 400. A key with a dot is stored nested, so `{"a.b":1}` reads back as `{"a":{"b":1}}`. This limit predates integration 058 and MongoDB does not have it.

## GitHub registry (repos)

The GitHub registry rebuilds from clones on sync. Each namespace maps to a repository and branch. Versions are commit hashes, never latest. It treats standards/ and standard-nodes/ as standards. Merged code (4f26674, #3376) replaces the building-blocks/ alias with standard-nodes/, which the VS Code plugin writes to. Files there are one-node architectures, not JSON Schemas. Markdown files are still served as Standards. The agreed decision is only that a reusable node definition is a Standard (#3052). The folder layout is not agreed, and #3228 (open) proposes removing the standard-nodes/ alias and the Markdown Standards.

## Schema packages (schemas)

The npm packages supply releases 1.0 to 1.3. They do not include standards. How Hub gets standards is open (#3434).
