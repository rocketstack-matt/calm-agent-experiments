# Hub before the next release

22 October 2026, before the first integration. Source: 8394ce9158b94e87e80d9cdd61924dd6da892237.

## Hub web app (browser)

The Hub web app shows diagrams. Saved node positions use an internal Hub format, outside the CALM specification.

- browser → server: The web app uses Hub’s REST API.

- Grant administration (#3683): The approved change adds group management to the existing namespace and domain grant panels. The merged browser sends explicit `subjectType` (`user` or `group`) and the subject name as `username` through the existing REST service. It rejects `*` for groups, treats responses without `subjectType` as user grants, and revokes by grant ID. The unchanged current-access hook recognizes a group-derived `GLOBAL` admin grant returned by Hub. Browser controls do not resolve membership or enforce authorization; Hub remains the authority.

- Personal namespaces (#3692): The approved browse rule keeps an empty personal root visible if the caller can see any descendants. The merged browser applies this display rule to the browse grid, desktop rail and mobile menu, using the root derived from the name returned by Hub and the caller's namespace counts. Without a returned name it leaves the list unchanged. This does not change server visibility or permissions.

  The intro card uses authenticated GET and explicit, bodyless PUT at `/api/calm/me/namespace`. It offers Create for an absent or claimable namespace, and Open and Copy name for an owned one. It rechecks GET after a PUT conflict and reloads namespace counts when PUT handling resolves to owned. A taken name or unsupported principal is shown as such; an inactive endpoint or failed initial load hides the card.

- diagram renderer (#3665): Review approved moving architecture, pattern and Compare diagrams from React Flow 11 to `@xyflow/react` 12 rather than suppressing the StrictMode warning. The merged geometry helpers read measured size from `node.measured` and absolute position from `node.internals.positionAbsolute`, with no v11 fallback. Top-level `width` and `height` now set the rendered size.

- multi-parent diagrams (#3576): Review approved drawing a node and its descendants under each `deployed-in` or `composed-of` parent, while keeping one CALM identity and preserving parent-relative saved positions where possible. The merged Hub renderer skips missing parents, self-links and cycle-closing links, and omits a parent already reached through another parent. The primary drawing keeps the CALM ID in the last retained parent; copies have parent-derived React Flow IDs but retain the original CALM data for details, search, overlays and flows. If removing a redundant parent moves the primary drawing, its saved coordinates can still be relative to the old parent.

  With a dimensioned saved layout, a nested drawing with no saved position goes below its siblings and only its ancestor containers grow. Placement and container growth use saved sibling dimensions when the node has no size of its own, before falling back to defaults (#3665). This also applies to patterns; position-only layouts still reflow. No layout format, REST API or CALM model change.

  A relationship to a containing drawing connects only to the drawings it contains. Otherwise a single drawing connects to all copies at the other end; with copies at both ends, the renderer prefers pairs that share the most distinguishing containers and uses the first pair if none share one. More than 1,000 extra node drawings or extra edges makes the renderer draw each node once in its primary parent. The main Hub diagram warns; Compare does not yet warn.

- node style metadata (#3550, #3587): The approved fix uses `metadata.standard-node-style` for `background` and `text` overrides shared with CALM Canvas, without legacy compatibility reads. The merged Hub visualizer reads only that key. Nodes with only `building-block-style` or `fidelity-style` use default colours; saved documents are not migrated.

- resource navigation (#3531): The approved fix makes a manual hash path change reload the resource. The merged browser uses the pathname when router history state is absent. In that case a query-only edit does not reload, even after a failed load. Router-managed query changes retain a loaded resource and can retry a failed load.

- node links (#3414): Review kept details selection in Hub, not Drawer. The merged code clears selection on resource navigation and data load, then opens a matching node from the loaded diagram by `?node=<unique-id>` in the hash route only. A missing match opens nothing. Selecting an item with a different ID or closing details removes `node` by replacing the URL, keeping other query parameters and skipping the navigation reset. No REST API or CALM model change.

- browser storage: The existing UI rule requires components to accept injectable `Storage`. The merged details panel defaults to `sessionStorage`, so its width survives reopening in the same browser session without a server write or CALM model change. If writing the preference fails, the new width stays only in the open panel. (#3413)

- presentation mode (#3415): Review kept the injectable storage rule and moved app-wide state to the theme layer. The merged diagram and JSON views share that store. When the graph mounts, `present=1` or `present=0` sets the mode; the hash query takes precedence over the page query. An absent or invalid value leaves the mode unchanged. The setting uses `sessionStorage` so it survives tab switches that drop the query; if storage is unavailable, it still works in memory. No server write, CALM model change or relayout.

- diagram text and saved layouts (#3647): The approved change makes text size a viewer preference, separate from zoom and shared layout geometry. The merged theme store uses injectable `Storage` and defaults to `localStorage`; it defaults to 100%, works in memory if storage fails, and does not live-sync across tabs. Desktop architecture and pattern diagrams provide the controls; mobile and Compare use the setting without controls. It also applies in presentation mode.

  On restore, layouts with saved container sizes keep them, including layouts from CALM Canvas. The merged renderer restores card positions but does not set card `width` or `height` from storage (#3665). Cards size to their text, and arrows and callouts follow their rendered geometry. A large card can extend past its saved container until a drag reflows it.

  At 100% outside presentation mode, drag-end still saves card measurements. Otherwise the merged save path clears card `width`, `height` and `measured` before fitting nonempty containers to the standard 250 × 100 card size. It omits card dimensions for both local scratch positions and positions reported for a shared default. The live diagram still fits the rendered cards during the drag. There is no layout format, REST API or CALM model change.

- diagram image export (#3652): The approved scope is SVG or PNG of the whole diagram as currently drawn, not just the visible viewport, for desktop architectures, patterns and the current flow step; no mobile or Compare control. The merged browser captures the rendered React Flow diagram with `html-to-image` (also used by CALM Canvas), including drawn edge labels and decision callouts, on the current theme background. It downloads a local Blob and reduces PNG scale to fit browser canvas limits. No Hub export endpoint, persistence or CALM model change.

- diagram tab contract (#3702): The approved change centralises built-in tabs in the browser's `DIAGRAM_TABS`, not an extension registry. In the merge, unknown or hidden `?tab=` values show Diagram. Only unknown IDs are removed from the URL; a known tab can become visible when resource data loads. Version navigation keeps the active tab and its declared query parameters, including the Decorators `type` filter.

- decorator reads and rendering (#3440, #3500, #3702): The approved change makes `DiagramSection` the source of all decorator types for the active architecture version. The merged code uses the existing values endpoint with an exact target, resolving slugs to numeric IDs and replacing dots in the version path with hyphens. `fetchDecoratorsForTarget` optionally filters by type and rejects on failure; the older `fetchDecoratorValues` still returns an empty list on failure. Target resolution returns no target for an unmapped slug but rejects on lookup failure; either outcome is retried.

  The shared poll refreshes every 5 seconds while a consumer is visible (Diagram, Decorators, Deployments or an open details drawer) and the browser tab is visible. It backs off to 30 seconds after three consecutive failures, including when a view resumes. It keeps the last successful list on failure, distinguishes unmapped from unavailable when there is no list, and does not reuse data across architecture loads. Hub passes the list through `DecoratorsContext`: node and relationship details match `applies-to` by element ID. Patterns have no list and dropped files do not inherit Hub decorators in the diagram or details.

  The built-in Deployments tab still uses `DeploymentPanel` with the deployment subset. The generic renderer must not import Hub code, so it can be shared later with VS Code; no shared package ships here. It tolerates absent fields, including the optional `$schema` and `type`. Copyable JSON uses the write field names, keeps extra fields and omits Hub-owned timestamps. The UI can display timestamps if returned, but this merge does not add them to the API. No server, storage or CALM model change.

- pattern interfaces (#3513): Review flagged generic CALM 1.3 references being shown as interface types. The merged visualizer keeps interface IDs but does not assign a type from `interface-type` or `interface-definition`; it still uses named definitions from older patterns.

- versioned interface details (#3500): The interface panel shows JSON only for the active namespace, interface and version. It does not show another selection's data while loading, and late responses cannot replace the current results. The merged fix uses the existing REST service.

- control evaluations (#3451, #3702): The approved change lets the browser display recorded results from the calm-schema control evaluation 1.0 Standard; it does not evaluate controls or depend on Hub seeding the Standard. The merged Drawer uses `fetchDecoratorsForTarget` with `type=control-evaluation` and the exact architecture-version target. Despite #3702's one-list rule, the merge retains this separate evaluation poll alongside the shared poll. The author deferred its removal to #3705 and fixed the review blocker: a rejected slug lookup clears the cache so the next refresh can retry.

  Drawer polls only for Hub architecture versions, not dropped files or patterns. It polls every 5 seconds while visible and refreshes on return to the tab. It keeps the last results for the active architecture on failure and backs off to 30-second polling after three consecutive failures. The merged Drawer only renders results for the current loaded architecture and ignores late responses from a previous load (#3500). The Evaluations tab lists the returned results newest first.

  Review required selection of the latest valid result per source element and control before folding containment relationships into their drawn container. The merged diagram does that and deduplicates by decorator ID, so a newer result on another source cannot hide a failure. `not-met` takes precedence over `met`; a latest `not-applicable` supersedes older results for that pair but adds no badge.

- decision overlay (#3452): The approved overlay displays those same recorded evaluations; it does not evaluate controls or grant approval. Nodes and containers show blocked, approved by a named approver, or met. The merged summary caps blocked controls at two plus a remainder count, with the first finding per listed control. A not-met edge can show its first available finding.

  The graph follows presentation mode unless the user sets a separate overlay preference. An explicit presentation toggle clears the override. On mount with a valid `present` query, the merged graph ignores the saved override and removes it from storage (#3500). The graph accepts injectable `Storage`, defaults to `sessionStorage`, and works in memory when storage fails. There is no server or CALM model change.

  Review kept callouts outside React Flow’s measured node bounds so edges still attach to nodes. Reported sizes guide fitting and presentation label clearance without changing those bounds.

- diagram viewport (#3473): Review required the load fit to include callouts as they appear, resize or disappear, then yield to viewer movement, including zoom controls, minimap and drag auto-pan. The merged code matches moves to expected fit positions. Callouts can take the load fit below the usual desktop zoom floor; without them the normal floor still applies. Desktop restores a saved viewport instead of following the load fit; mobile and embedded panes ignore saved viewports on load and still refit on resize.

  Review required automatic fits not to be saved as viewer choices. The merged code skips saves while following the load fit, so a refresh fits afresh until the viewer moves. Once following stops, the code saves any reported move when a storage key exists, including later automatic resize fits.

## CALM Lab (browser)

- Hub renderer port (#3576): Review kept a separate port, not an import from `calm-hub-ui` or a new shared package. Lab renders the live editor buffer, including incomplete documents. The port mirrors multi-parent drawing and limits and shows the fallback notice. The PR description says Lab can reuse a cycle-closing parent for a copy; the merged parser instead excludes pairs rejected during its original-order pass from the copy pass. Hub starts from the reverse order, so the two can retain different parents in a cycle.

## CALM CLI and shared Hub client

- Personal namespaces (#3693): The approved CLI keeps discovery and explicit creation separate and drops the proposed `@me` shortcut. Push still takes the namespace from the document's `$id`; it neither resolves a shortcut nor creates the namespace.

  The merged `calm hub whoami` and `calm hub create my-namespace` use the existing Hub connection and auth configuration. The shared client calls GET and bodyless PUT at `/api/calm/me/namespace`, respectively; Hub remains the source of identity and ownership. Discovery returns `name`, `exists` and `owned`. Creation returns `name`, `created` (true only on 201) and `location` (Hub's header or the namespace API path). The CLI reports Hub errors, including 404 when inactive, 422 for unsupported principals and 409 on a creation clash. The browser capability manifest marks `hub whoami` unsupported; `hub create` remains unsupported.

## Hub (server)

Hub runs on Quarkus. Its Java build targets 21 and the project needs Node 26.0.0 or newer.

- server → permissions: Hub checks resource permissions on REST requests.

- server → storage: Hub reads and writes through the stores.

- REST read-only mode: When `calm.readonly=true`, the JAX-RS filter rejects POST, PUT, PATCH and DELETE on every JAX-RS path with HTTP 405 before resource matching and REST access checks. MCP uses its own guard.

- Numeric version writes (#3726, documentation only): POST to `/api/calm/namespaces/{namespace}/{resource}/{id}/versions/{version}` takes an envelope with `name`, `description` and the CALM document encoded as a JSON string in `architectureJson`, `patternJson` or `flowJson`. It does not take the raw CALM document used by the name-based API.

- document identity (#3450, #3461): Hub drops the supplied `$id` when storing name-based documents and reconstructs it on read from `calm.hub.base-url`. Domain-control documents keep their stored `$id`. The approved change gives the seeded read-only distribution the public Hub base even when run locally. Both merged read-only images (native and static) set `CALM_HUB_BASE_URL=https://hub.calm.finos.org` at runtime; operators can override it without rebuilding. The application fallback remains `http://localhost:8080`; the seed stage and MongoDB images are unchanged. EC2 Compose retains the same default and its `.env` override, but the image no longer depends on the host applying that file. The merge does not verify the live instance.

- server → schemas (#3437, #3468, #3496): The build bundles npm releases CALM 1.0 through 1.3 with a hand-maintained version and file index; GitHub mode serves that classpath bundle. The approved retirement removes 1.0-rc1, 1.0-rc2 and the 2025-03 and 2026-03 draft schema records from normal fresh seeds. The merged MongoDB and Nitrite seed scripts load only the npm releases via `CALM_RELEASE_SCHEMA_PATH`; Compose and both read-only images no longer mount or copy `calm/` for seeding. `CALM_SCHEMA_BASE_PATH` is no longer read, and `init-nitrite.sh` rejects `-s` / `--schema-path`. This does not purge existing schema records or migrate stored documents.

- Seed schemas (#3468, #3510, #3513): Fresh MongoDB seeds use CALM 1.3 for the two placeholder flows and placeholder architecture that referenced 2024-04, without changing their IDs or counters. The approved pattern migration replaces non-resolving 2025-03 Hub-style schema references with canonical CALM 1.3 release URLs in the MongoDB and Nitrite seeds, including the read-only preload source. In the merged seeds, interfaces use the generic `interface-type` with explicit required fields; MongoDB's affected control constraints use `requirement-url` and `config-url`. Existing stored patterns are not migrated. The TraderX “Add or Update Account” seed flow still declares 1.2 and uses legacy control keys.

- Seed validation (#3469, #3559): The approved fix corrects fresh AI governance seeds, not stored records. The merge gives all 16 CALM 1.3 control requirements `control-id` and `description`. Both backends seed `mcp-api-pipeline` with controls keyed by control ID and versioned Hub REST `requirement-url` links. MongoDB uses the seeded IDs in `ai-governance`; Nitrite rewrites the links to API-assigned IDs in `finos-ai-governance` and skips the architecture if the map is empty. Hub still does not validate at seed time. The shared test checks extracted release-schema instances against their declared `$schema`, not every seed document or link resolution; it skips patterns and non-JSON seed builders.

- timeline mapping (#3631): The approved Hub step adds `timelines` under `/calm/namespaces/{namespace}` without replacing the numeric API. Mapped writes take a raw timeline with a canonical `$id` and a nonblank top-level `title`. The name maps to a numeric ID in the same timeline store. Numeric writes retain their request envelope and release-only version input; numeric version reads also accept snapshots and Git SHAs. Numeric listings expose a custom ID when mapped. Global-admin deletion by numeric ID removes all versions and then attempts mapping cleanup without rolling back on failure. The proposed shared, CLI and workspace support in #3608 is not part of this merge.

  Mapped POST starts at `1.0.0` or `1.0.0-SNAPSHOT`, allows re-posting a snapshot, and rejects duplicate releases or a snapshot for an existing release. Publishing by mapped POST removes the matching snapshot after the release write on a best-effort basis; a numeric write does not do that cleanup. The API docs call releases immutable, but the merged mapped and numeric PUT paths can upsert release content in writable stores when `allow.put.operations` is enabled and the caller has write permission.

- architecture timelines (#3440, #3631): Review required a snapshot not to shadow a release. The merged service checks each stored timeline's highest release, or newest snapshot if it has no release. It returns the first matching timeline unchanged. A moment's `detailed-architecture` reference can contain the numeric `/architectures/{id}/versions/` marker or the same-namespace mapped `/calm/namespaces/{namespace}/architectures/{name}/versions/` marker. With no match, Hub generates an implied timeline using the latest bundled CALM release (currently 1.3).

- Agentic SDLC Blueprint (#3429): The Blueprint resolves its pattern and two Standards by `$id` through its own URL mapping, not through Hub. The approved change removes `finos.agentic-sdlc` and those documents from fresh Hub seeds, including the hosted read-only preload; it does not delete existing data. Hub still seeds the SDLC Common Controls domain. Its `sdlc-control-requirement` Standard stays in `finos.sdlc-common-controls`; `finos.calm` is reserved for Standards released by calm-schema (#3726). The name-based pattern API is unchanged.

- Decorator writes (#3703, ADR 0017): The approved PR ships operator-configured reservations, history and schema checks, with explicit differences from the ADR. The merged REST and MCP create/update paths share `DecoratorWriteService`. It checks JSON objects up to 1 MiB of UTF-8 (REST 413 above that), and checks types when present: `$schema`, `unique-id` and `type` are strings; `target`, `target-type` and `applies-to` are arrays of strings. Invalid JSON or field types get a fixed REST 400; an unstoreable key also gets 400. A known `$schema` mismatch gets 400 with up to 20 errors at JSON Pointers and a `moreErrors` count for the rest. Missing or unknown schemas skip schema validation, not the field checks. Legacy fields with bad types read as null; stored decorators are not migrated.

  Hub validates offline with `vertx-json-schema`, not CALM Server. It uses indexed, bundled deployment, Kubernetes and control-evaluation Standards and the exact base decorator definition URLs of bundled CALM releases. A bundled schema with an unresolved Hub schema reference stays unknown and is logged. Hub does not fetch caller-supplied schema URLs or consult the stored Standards catalogue for these checks.

  PUT supersedes the current numeric ID it names, not a match on a data key, when either the old or new type is reserved. It returns 201 with the successor ID and `Location`; other updates return 200 and keep the ID. Updating a superseded ID returns 409. Both list endpoints show only current entries, while a direct GET still reads older IDs. Namespace READ covers `GET .../decorators/{id}/history`, which takes any chain ID and returns entries current first, with links and decorator values. DELETE by any chain ID removes the whole chain, including the current entry; if a concurrent write supersedes the resolved current entry first, DELETE returns 409 without deleting. Hub-owned timestamps and rejection of Hub-owned fields in write bodies are deferred to #3716.

- audit: The REST audit filter records successful and unauthorised or forbidden POST, PUT and DELETE requests after routing. A superseding decorator PUT records UPDATE for the old ID and CREATE for the new one. A chain DELETE records only the requested ID. MCP decorator calls do not enter this log. Database audit entries are append-only. No REST endpoint exposes the log.

- implements: To find implementations of a pattern, Hub checks each readable architecture’s $schema when queried. Compare the path to that pattern version, ignoring host and normalising version spellings. A missing pattern version gives 404. Do not infer a match from similar shapes.

## Hub extensions

#3579 and #3580 approved documentation only; ADRs 0009–0014 remain Proposed. The separately approved #3704 ships manifest discovery and listing from ADR 0012, not the full extension runtime. Hub does not call extensions or issue assertions, and this merge adds no browser, CLI or MCP consumer. The proof of concept is on a separate branch. The #3702 browser tab registry and generic Decorators view remain built-in, with no common overlay engine or Deployments redirect.

- Manifest and registry (ADR 0012, #3704): At startup Hub loads one `extension.json` per operator-installed `<id>` folder under `calm.extensions.dir`, plus manifests in the built-in classpath index. There is no runtime install API. The index ships empty; the schema and index also ship in native images. IDs must match their folders and be unique across both sources. Invalid manifests or settings stop startup, even on disabled extensions. Hub accepts only integer `hubApi: 0` and rejects unknown fields, including a manifest-level `$schema`. The move to `1` when author types are published and at least one minor release of overlap for later changes remain proposed, as does sharing this version with assertions and UI context.

  Beyond schema shape, Hub checks route and contribution IDs and references, required `{namespace}` or `{domain}` parameters for scoped routes, and same-method route overlaps with equal numbers of literal segments. Commands require any route path parameters in their input and tool names at most 64 characters, but startup does not validate command `input` or `output` as JSON Schemas; the review notes later MCP handling, not a shipped tool policy. Screen, designer tab, landing card and detail panel contributions must name GET routes. Unfillable designer tab parameters warn rather than fail. Decorator views need no route and their IDs must be unique across enabled extensions.

  Per-ID properties or environment variables set `enabled` (default true), `order` (default 0) and `backend-url`. Unknown IDs warn for recognised setting names; profile-prefixed settings are not covered by this warning. An enabled extension with routes needs an absolute HTTP(S) backend URL with a host and no credentials, query or fragment. This is startup validation, not the proposed proxy transport policy. Authenticated `GET /api/calm/extensions` returns enabled manifests in `values`, by order then ID, without backend URLs or per-route permission filtering. On read-only Hub it keeps GET and `readOnly` routes, removes commands and route contributions that reference omitted routes, and keeps route-free decorator views. A filtered contribution point can remain as an empty list. Listing a route does not make it callable.

The remaining runtime contracts are proposed, not shipped:

- Runtime (0009): Extensions are external HTTP services. Hub does not load their code. Built-in features remain Hub code behind CDI interfaces, distinct from extensions. UI, CLI and MCP use one proxied route contract. The RESTEasy Classic proxy stays in JAX-RS to retain Hub REST controls; MCP must invoke the same proxy service because it bypasses those filters.

- Identity (0010): Hub never forwards the caller's credential. It sends a short-lived, request-bound assertion for the target extension in `X-Calm-Hub-Identity`, signed with operator-managed keys verifiable through a public JWKS that supports rotation. Hub does not accept the assertion as a Hub credential. An extension that calls Hub uses its own least-privilege account. Hub filters search and chat context and results by the caller's read access; other extensions must enforce caller visibility themselves.

- Proxy (0011): Namespace and domain route checks use matched path parameters and existing Hub permission rules. On read-only Hub, only routes marked `readOnly` can use non-GET methods. The proposed auth-off startup guard (explicit opt-in required with enabled extensions) is not in #3704. Proxy-auth requires restricting direct access to Hub. The proxy pins configured backend origins, disallows redirects, requires HTTPS except for loopback or explicit cluster-internal opt-in, restricts headers and reply types, sandboxes replies, limits requests and streams, and audits routes not marked `readOnly`.

- Browser UI (0013): Hub first renders stored decorators by type in a generic Decorators view and through one node and edge overlay engine. Each overlay maps one status field to `ok`, `warn`, `error` or `info`; data mappings are one JSON Pointer and one block type, without expressions or templates. Deployments would move here from `DeploymentPanel`, with `?tab=deployments` redirected. `designer-tab` is only for views computed on request; stored results stay decorators so other clients can read them. Hub renders service-supplied JSON blocks and publishes their `hubApi`-versioned schema for clients such as VS Code. Search, chat and action rendering stays Hub-owned.

  No extension code runs in Hub's origin while the OIDC token is in Web Storage; `mount` is for Hub code only. No Module Federation or shared-React import maps. A later tier for screens and designer tabs uses a sandboxed cross-origin iframe with no same-origin access. Hub retains `X-Frame-Options: DENY` on its own pages and restricts frame origins by CSP. The bridge never sends tokens; data uses the proxy. Only blocks exist in the separate proof of concept, not decorator views or iframes.

- CLI and MCP (0014): The CLI uses fixed `calm hub extensions list`, `calm hub extensions describe` and `calm hub ext` commands with JSON output by default and existing Hub config flags. No network-registered subcommands or built-in overrides. CLI input and MCP arguments use the same manifest schema and Hub validates input. At startup Hub would register one schema-backed `ext_<id>_<command>` tool per available command in stable name order, with hints from the manifest and route. Commands unavailable on read-only Hub are neither listed in CLI nor registered in MCP. MCP must be enabled; calls check caller scope through the same proxy service as REST for permissions, read-only enforcement, audit and limits, rather than filtering tools per caller. Native `ToolManager` registration and caller security identity still need a spike before acceptance; if either fails, use static `extensions_list` and destructive `extensions_call` tools.

## CALM Canvas (VS Code extension)

- Hub connection (#3376): Canvas still works with local assets. The approved integration adds a read-only client of Hub REST for Standards, patterns and control requirements. The extension host delegates browser OIDC sign-in to Hub's `/api/calm/auth/plugin-login` and accepts the token through a nonce-checked loopback callback. Bearer tokens go in VS Code SecretStorage under a Hub URL hash. A stored token rejected with 401 or 403 triggers sign-in again; other connection failures do not. Disconnect removes the active token and clears the global Hub URL in the merged code, so it does not retain the address for reconnect (#3494). The VS Code minimum remains 1.88.

- node style metadata (#3587): The merged SVG importer writes `metadata.standard-node-style`, matching the appearance panel. Canvas reads only that key and no longer falls back to `fidelity-style`.

- Asset lifecycle (#3376): Canvas adds Hub assets to the local palette. An empty namespace selection shows all available namespaces; this is a display filter, not a Hub permission grant. After connection, Canvas can show the Hub URL's cached palette before background sync rechecks Hub. The disk cache in `~/.calm/cache/` is keyed by Hub URL hash, not by user. Disconnect removes remote palette entries from the live canvas but does not purge disk; a clean refresh clears that Hub's cache. Resolved Standard controls are cached by resource and version, excluding `-SNAPSHOT` versions; that exclusion does not apply to the palette snapshot.

- Resource identity (#3376): Standard and pattern version reads use numeric REST IDs. A Standard without a custom ID can still be dropped with its controls. A versioned `definition-id` is written only for a versioned Hub entry with a custom ID, not its numeric fallback. The merged drop path still requests definition resolution even if it did not write an ID. Reopening a pinned definition can supply controls without replacing nonempty controls saved on the node. Requirement schemas resolve from local assets first, then through the connected Hub; unversioned Hub control references from Standards are pinned when lookup succeeds. The extension accepts semantic versions and Git SHAs in control CURIEs.

## MCP tools (mcp)

The experimental MCP tools are disabled unless the operator sets `calm.mcp.enabled=true`. Their Vert.x endpoint, `POST /mcp`, remains reachable when the tools are disabled and does not pass through JAX-RS filters.

- mcp → storage: The tools also use the stores.

- Decorators (#3703): Create and update use Hub's shared decorator write service after MCP argument checks and namespace WRITE. Update still needs `allow.put.operations`; a superseding update reports the new ID, and a stale ID produces a tool error. `getDecoratorHistory` needs namespace READ and reports the chain current first. There is no MCP delete tool.

- Read-only MCP (#3699, #3721): Review approved refusing writes before tool permission checks and then hiding the same tools from `tools/list` Hub-wide, not by caller or scope. When `calm.readonly=true`, the merged guard and list filter use the same rule for `@Tool` methods: block any scope other than namespace or domain read, or a method with neither `@PermissionsAllowed` nor `@Authenticated`. Read-scope and authentication-only tools still use their normal checks. `tools/call` is not filtered: calling a hidden tool by name still returns the guard's read-only error, not “tool not found.” Writable Hub lists tools unchanged.

  Tools registered through `ToolManager` have no method and stay listed if registered. Their handlers must enforce read-only restrictions; the filter does not implement the proposed extension command registration rules in ADR 0014.

## Permissions (permissions)

Permissions distinguish namespaces from flat control domains. The usual deployment requires authentication.

- permissions → storage: The permission checker uses stored grants.

- read: For a namespace read, check every level including the namespace. A write or admin grant at any ancestor or the namespace itself covers that action. Write includes read. Admin includes both. A deployment can bypass namespace and domain read checks by enabling public read.

- Reserved decorator types (#3703): `calm.decorators.reserved."<type>".writers` adds an exact authenticated principal-name allowlist after namespace WRITE, for both the stored and replacement type on update. Neither a namespace grant nor global admin bypasses it; anonymous callers cannot qualify. No type is reserved by default, and the merge adds neither a built-in `validation` type nor a `system` flag from ADR 0017. Hub logs configured types at startup. A reservation does not establish who wrote existing entries. REST returns 403 for a nonwriter; MCP returns a tool error. REST deletion still needs global admin but does not require reserved writer membership.

- search visibility (`379e346fc`): REST and MCP resolve the same caller scopes and pass them separately to the search store. MongoDB and Nitrite filter controls by readable domain and other results by readable namespace before per-type limits. An active scope excludes records without an owner; an empty allowed set returns no results for that scope. An absent scope is unrestricted (auth off, no access validator, public read or global admin). GitHub registry controls belong to namespaces and continue to use the namespace filter, not domain grants.

- Grants (#3682): The approved change adds group grants to the existing namespace and domain user-access API. The merged API accepts and returns `subjectType`: `user` (default) or `group`. `username` holds the user or group name. Ordinary namespace creation still gives `*` read access there. The wildcard can receive read or write, not admin, and cannot name a group. Named users and groups can receive read, write or admin; `GLOBAL` accepts only admin. Global admins bypass the scope checks, and deleting content still requires global admin. Group admin does not count as personal namespace ownership.

  The merged permission checker tries user and wildcard grants first, then adds grants for direct membership from the applicable scopes (namespace chain or domain, plus `GLOBAL`). `GroupGrants` supplies the same merge rule for permission checks, search/list/count visibility and `GET /api/calm/user-access/current`. It calls the resolver at most once per merge with distinct candidate names; an exception adds no group grants. Visibility and current-access consider all group grants when resolving, not just one scope. The current-access response lists matching grants with their original subjects. GitHub registry mode and its OIDC role resolution are unchanged. The admin UI uses this API as of #3683 without changing server permissions.

- Group membership providers (#3682): Membership augments authorization for the authenticated Hub principal; it does not authenticate the caller. `GroupMembershipResolver` is a source-level CDI contract for direct membership, not a Hub HTTP extension. A deployment's `@ApplicationScoped` implementation replaces the default bean. `calm.auth.groups.provider` defaults to `none` (stored group grants confer no access with that built-in resolver); `ldap` selects the built-in directory resolver. Invalid provider or LDAP settings stop startup. Native images refuse `ldap`; use the JVM distribution until native LDAP support ships.

  LDAP uses the UnboundID SDK, not JNDI; Quarkus keeps JNDI disabled. Hub resolves the principal to a DN with ordered searches (unique match by default), then checks that DN against the candidate groups in batches. Group names use a configured attribute (`cn` by default); the merged resolver matches returned names without case distinctions, so names in the search scope must identify groups unambiguously. The bind is anonymous, simple or GSSAPI. Simple bind requires LDAPS or StartTLS; TLS verifies the server hostname. GSSAPI needs a deployment-managed Kerberos ticket cache and sets JVM-wide JAAS and subject-credential properties. No automated test covers the Kerberos bind.

  Per-instance caches hold positive and negative `(user, group)` results and the user DN. A directory failure or timeout denies uncached groups and does not cache failed membership results; existing positive results can still grant access until expiry (5 minutes by default), even after membership is revoked. The PR says nothing is cached on error; the merged code can cache a successfully resolved DN before a later group search fails. As required in review, reusing a cached DN does not extend its expiry. The read timeout also caps searches on the server (minimum 1 second); client timeouts abandon the operation and server timeouts do not return partial results.

- Personal namespaces (ADR 0018, #3688, #3690): #3688 approved the proposal text; #3690 accepted the ADR and shipped the Hub API. The decision is explicit creation, not creation on first write or during permission checks. Authenticated GET and bodyless PUT at `/api/calm/me/namespace` need no namespace grant. Hub derives `<root>.<segment>` from the OIDC `preferred_username` or proxy-auth `Remote-User`, replacing `.`, `@` and `_` with `-` without changing case. Unsupported principal names give 422. GET returns `name`, `exists` and `owned`; only a direct ADMIN grant to the caller counts as ownership, not inherited ADMIN or GLOBAL_ADMIN. PUT returns 201 with the namespace location for a new namespace, 200 if already owned and 409 for a clash.

  A new child gets only the caller's ADMIN grant, with no wildcard READ or separate owner record. Namespace and grant writes are separate; on initial grant failure Hub attempts to delete the new namespace. The accepted recovery exception lets PUT grant ADMIN and return 200 for a grantless namespace whose description matches the caller, such as after a race or failed rollback. The approved #3692 fix makes GET report `exists: false, owned: false` for that caller even though the namespace is stored. Other existing, unowned namespaces still report `exists: true, owned: false`. Only the 201 path stages a namespace CREATE audit entry, not the 200 recovery path.

  `calm.namespaces.personal.enabled` defaults to false and does not activate in auth-off, read-only or GitHub mode. After migrations, Hub creates a missing `calm.namespaces.personal.root` (default `users`) through ordinary creation with wildcard READ; it does not repair existing grants. An invalid root stops startup when configured on, while store failures are logged. The new endpoints return 404 when inactive; the merged readiness check requires the root itself to exist and have a wildcard grant, not grants on its ancestors. Ordinary REST namespace creation (400) and MCP `createNamespace` reject direct children even for GLOBAL_ADMIN whenever configured on in a supported mode, including while the root is unusable. Deeper descendants remain subject to normal rules.

  Root ADMIN gives child WRITE and ADMIN, not READ; public-read mode still exposes the children. Owners can share through existing grants. Normal deletion of a namespace with no content or children removes its grants and frees the name. Disabling the feature preserves existing namespaces and grants. The browser card (#3692) and CLI (#3693) use the same endpoints without changing server permissions. Document share links remain a separate proposal (#3719); archiving and personal domains are not implemented.

  Starter architecture (#3694): The approved change makes the starter a best-effort part of explicit namespace creation, enabled by default via `calm.namespaces.personal.starter-architecture`. The merged Hub writes `my-architecture` version `1.0.0` after the new namespace and owner grant, using the same mapping service as `POST /calm`, not a REST call. The document uses the newest release in the bundled `versions.txt` and stores the principal as the actor name, visible under ordinary namespace read rules. A missing schema release or failed write is logged and does not undo creation or change the 201 response. Neither an already-owned nor a recovered namespace (200) gets a starter, so retrying does not backfill a missing or deleted one.

## Store interfaces (storage)

Store interfaces let Hub choose a backend at runtime.

- storage → mongo: In that mode the stores need an external database.

- storage → local: The same store interfaces work without a database server.

- storage → repos: GitHub mode reads the registry without a database. Unsupported writes return 501.

- Grant storage (#3682): MongoDB and Nitrite persist `subjectType` on new grants and treat missing values as `user`. The approved design assumes user and group names are distinct and changes neither indexes nor existing rows. The merged user lookups exclude group rows even if names coincide; MongoDB's duplicate-key fallback also matches the subject type, so an index collision does not return the other subject's grant.

- versions: Both databases now use shared helpers to separate headers from versions for architectures, patterns, flows, standards, interfaces, timelines and decision records. Store semantic versions with dots. Decision revisions stay numeric and their titles are on the headers.

- controls: Control requirements and configurations use two such version helpers. That closes the storage redesign deferral for controls only.

- Decorator history (#3703): Both writable stores still keep one document per namespace. The approved PR ships history without the per-decorator document redesign proposed as a prerequisite in #3639. The merged stores write forward and backward links next to the decorator, not inside its payload, and append the successor with the link update. MongoDB does this in one guarded document update; Nitrite serialises writes under its store lock. Only updates involving a reserved type append; no automatic retention removes older entries.

## MongoDB (mongo)

MongoDB is the default and requires an external MongoDB 5.0 or newer. #3700 approved this minimum because MongoDB 4.4 rejects `$`-prefixed keys in updates and cannot store a decorator with `$schema`. The merged integration suite defaults to `mongo:5.0`; `calm.it.mongo-image` can select a newer image. The merge changes the documented support floor and test default, not the production store or decorator layout.

- Decorator storage (#3703): New writes parse plain JSON instead of interpreting BSON Extended JSON markers. NUL keys are refused; large integers are exact up to 34 digits and become doubles above that. The namespace document is still limited to 16 MB: a write that exceeds it returns REST 413 or an MCP storage-capacity error. History makes this limit easier to reach; deleting a chain to free space also deletes its current entry.

- Kubernetes deployment (#3510): The approved change retires the legacy Hub and MongoDB manifests, including the copied seed ConfigMap. The merge removes them without a replacement. A custom MongoDB seed ConfigMap based on the current init script also needs the released schemas mounted at `CALM_RELEASE_SCHEMA_PATH`.

- Decorator seeds (#3435): Mongo's init script does not seed the standards. On a fresh seed, deployment decorators point to the canonical 1.0 standard and target architectures only; observability has no standard `$schema`. Existing decorators are not rewritten.

## Nitrite (local)

Standalone uses an embedded Nitrite database. The read-only distribution opens a preloaded one without writes.

- File trust and upgrades (#3470, #3480): Hub opens only its own database file and does not use the Nitrite importer. The approved move to 5.x supersedes the 4.x pin; the merge pins Nitrite and its MVStore adapter to 5.4.2, with allowlisted file deserialization. Review approved a compatibility exception for legacy decorators: the merged writable standalone config allows `org.bson.Document` only, not other BSON types, and does not migrate old records. Read-only images reseed at build time and open without that exception. Review verified a 4.5.0 decorator read with the exception; this does not establish support for all legacy BSON values or rollback from 5.x.

- Decorator persistence (#3480, #3703): Plain JSON nested objects become Nitrite documents, arrays become JDK lists, and BSON Extended JSON markers remain literal data. Nitrite nests dotted keys instead of preserving them literally. The merge returns 400 for keys Nitrite refuses, including empty key parts and `_id` values that are not longs. Nitrite has no MongoDB 16 MB document cap, but chains still grow in the namespace document.

- Decorator standards (#3435): The approved interim approach vendors the calm-schema releases, not the 2026-03 draft. Standalone and read-only preload use local copies of deployment, Kubernetes and control evaluation 1.0. The seeder posts them to the numeric standards API in `finos.calm`, preserving their external `$id`s and seeding deployment first to keep ID 1. The name-based seed still reads only top-level files and requires Hub `$id`s.

## GitHub registry (repos)

The GitHub registry rebuilds from clones on sync. Each namespace maps to a repository and branch. Versions are commit hashes, never latest. Unsupported writes still return 501.

- Decorators (#3703): There is still no registry representation: lists are empty and ID and history reads find nothing in an existing namespace. Review required writes to fail as unsupported, not as schema or reservation errors. The merged service checks writability first for create, update and delete, including before delete looks up the history. REST requests that reach the service return 501; earlier REST guards and MCP argument checks still apply.

- timeline mapping (#3631): Mapped reads use the existing timeline registry type. The GitHub timeline store remains read-only, including the new store operations for initial version creation and snapshot deletion.

- Standards (#3052, #3376, #3726): A Standard is a JSON Schema that extends CALM, not Markdown, a one-node architecture or a new resource type. Review required Hub to serve Standards only from `standards/` and Canvas to consume node Standards as schemas. The OSFF NY exception was temporary; cleanup remains under #3228. The merged registry still lists `standard-nodes/` alongside `standards/` and registers standalone Markdown in both. The store can prefer a same-name Markdown sibling on local HEAD reads, not on pinned-SHA GitHub API fetches. #3726 documents this as a bug (#3321), not behavior to extend or style; it does not fix it or change Markdown ADRs. Canvas still reads `nodes[0]` for name, node type and controls, so a JSON Schema without `nodes` does not supply a governed node definition.

## Schema packages (schemas)

The npm packages supply releases 1.0 through 1.3. The latest package and the 1.3 alias both pin 1.3.0. The CLI generates timelines with the latest bundled release, now 1.3. #3496 changed CLI and CALM Server bundles to npm releases only, dropping offline validation of 2026-03 draft documents; see the CLI exception below.

- Publication boundary (#3240, #3468, #3496, #3513): calm-schema alone publishes releases, interfaces and standards to `calm.finos.org`. The merged Hub seed no longer depends on 2025-03 pattern references; this does not verify a hosted Hub redeploy or authorize deleting public URLs. #3240 tracks separate cleanup of 2025-03 (still declared by OpenRewrite) and the 1.0 RCs (still used by workshop material). Its status reports a temporary 2026-03 exception for early adopters: #3534 tracks restoring CLI and site availability after #3511 removed the hosted draft, and #3533 tracks later source removal. #3513 does not implement those changes.

- Decorator standards: calm-schema owns and versions them separately from the schema npm package, which does not contain them. Deployment and control evaluation 1.0 extend the CALM 1.3 decorator; Kubernetes 1.0 extends deployment 1.0. All three are published at their canonical `calm.finos.org/standards/` URLs. #3703 packages the same interim vendored copies in Hub's classpath for write validation, separately from seeding. #3434 remains open for long-term Hub sourcing.
