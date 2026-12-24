# Hub at release 0.8.0

Baseline 22 October 2026 (8394ce9158b94e87e80d9cdd61924dd6da892237), updated for integration 098, 19 November (63393cf1067088baace44b70163fff66a47890bc).

## Hub web app (browser)

The Hub web app shows diagrams. Saved layouts use an internal Hub format, outside the CALM specification. They apply positions and container sizes; cards size themselves, ignoring stored card sizes. A drag away from 100% diagram text size, or in presentation mode, saves cards without sizes and containers fitted to the standard node size, so viewer settings do not enter shared layouts (#3647).

- browser → server: The web app uses Hub’s REST API.

- node style (shared with vscode): Node colours travel in node metadata `standard-node-style` (`background`, `text`). The Hub visualiser reads it; the VS Code canvas reads it; its appearance panel and SVG import write it. Old keys `building-block-style` and `fidelity-style` are ignored, so such nodes show default colours; #3550 asked for no compatibility reads (#3587).

## Organisation branding and navigation (#3812, closes #3795; approved and merged)

- ownership: Operators brand Hub and shape navigation by configuration only (`calm.ui.branding.*`, `calm.ui.navigation.*`); no fork or admin UI. Unset keeps CALM defaults; invalid values stop start-up. The authenticated `GET /api/calm/ui/config` adds `branding` and `navigation`, omitted when unset/default.
- settings: organisation and application names, light/dark brand colour (UI adjusts for contrast), logos, `menu` (default) or `sidebar` layout, extensions heading, start page.
- logos: Local files only, read once at start-up, under the shared `ImageAsset` rules (below). `GET /api/calm/ui/branding/logo/{light|dark}` needs sign-in; with the matching `?v=` content hash it is cached `private, immutable`, else revalidated.
- navigation is not access control: `show-namespaces` and `show-control-domains` only hide entries. Routes, deep links and permission checks must not read them.
- start page: Applies once, on first load of `/`, to an allow-listed Hub path. A disabled or unlisted extension screen, a failed lookup or a 3 s wait falls back to home. `/chat` falls back unless the operator chose a chat (#3819, below).
- UI contract: Pages use `AppLayout`, not `Navbar`, so they get the shared navigation.

## Hub (server)

Hub runs on Quarkus. Its Java build targets 21 and the project needs Node 26.0.0 or newer.

- server → permissions: Hub checks resource permissions on REST requests.

- server → storage: Hub reads and writes through the stores.

- read-only: With `calm.readonly=true`, a filter rejects POST, PUT, PATCH and DELETE on every JAX-RS path (405), except the extension proxy, form and chat endpoints (`/api/calm/extensions/{id}/api/…`, `/forms/…` and `/chat/{entry}`, normal-form paths only), where the proxy service enforces read-only (#3707, #3815). MCP enforces this separately (below).

- server → schemas: The Hub build bundles the released schemas with a hand-maintained file index. Generated architecture timelines name CALM 1.3 in `$schema`; a test requires this to match the last release in the index (`versions.txt`).

- audit: The REST audit filter records successful and unauthorised or forbidden POST, PUT and DELETE requests after routing. A superseding decorator `PUT` records `UPDATE` (old id) and `CREATE` (new id). MCP tool calls are not audited, except extension commands, which go through the extension proxy. The proxy audits its own calls (below). Database audit entries are append-only. No REST endpoint exposes the log. Rollback: older Hubs fail reading entries with `READ`, `EXTENSION`, `FAILURE` or `UNKNOWN` (#3707), or entity types `CONVENTION` or `CONVENTION_DEFAULT` (#3744); delete or archive these first.

- identity: Hub builds the served `$id` of each name-based document (`/calm/namespaces/...`) from `CALM_HUB_BASE_URL`, default `http://localhost:8080`. The read-only images instead default to `https://hub.calm.finos.org`, wherever they run, because their seeded documents belong to that Hub; override it at run time (#3461).

- name-based API: `/calm/namespaces/{namespace}/{type}/{name}` maps names to numeric IDs for patterns, architectures, flows, standards, interfaces and timelines (#3631). Writes need a top-level `title` (flows: `name`). There, `-SNAPSHOT` versions are mutable, releases immutable, and publishing a release deletes its snapshot. Numeric-ID timeline endpoints remain: they read snapshots but write only release versions, and deleting a timeline there removes its mapping. CLI and `shared` timeline support is still only planned (#3608).

- architecture timeline: `/api/calm/namespaces/{namespace}/architectures/{id}/timeline` returns a stored timeline whose moments reference the architecture by numeric or mapped path. It reads each timeline’s highest release, or newest snapshot if none, so drafts do not shadow releases. Otherwise Hub generates one.

- implements: To find implementations of a pattern, Hub checks each readable architecture’s $schema when queried. Compare the path to that pattern version, ignoring host and normalising version spellings. A missing pattern version gives 404. Do not infer a match from similar shapes.

- plugin sign-in: Public endpoints `/api/calm/auth/plugin-login` and `/plugin-callback` run OIDC code flow with PKCE for the VS Code extension. State is single-use and cookie-bound. The callback page exchanges the code in the browser and passes the ID token (else access token) to a localhost callback in the query string.

## Conventions (#3744 and CLI #3745, approved and merged; #3727, ADR 0019)

A convention is versioned JSON in a namespace that tells tools how to process or show CALM documents. It is not a Standard, decorator or operator config.

- types: A code enum registers each type and its bundled JSON Schema; unknown types get 400. `c4-mapping` is the only type. Types declared by extensions are future work.
- API: `/api/calm/namespaces/{ns}/conventions/{type}[/{id}/versions/{version}]`; `GET /api/calm/convention-types`. Versions are immutable. REST writes are schema-checked and capped at 1 MiB. MCP tools are read-only.
- defaults: `{type}/default` names one version in the same namespace (ADMIN to set or remove). A read needs READ on the requested namespace and returns its default, else the nearest ancestor’s (`inherited: true`), with no separate ancestor permission check. An unreadable target is skipped with a warning. No default gives 204 (tools then use their built-in default); an unknown namespace gives 404 (#3745).
- lifecycle: Conventions cannot be deleted (only a default can be removed), and a namespace holding one or a default cannot be deleted. So a namespace that ever held a convention stays.
- GitHub mode: Reads `conventions/<type>/*.json`; `default.json` is the default. Files are not schema-validated, and writes are unsupported. The default reads `default.json` itself, but files sharing a `unique-id` still share an id, so by-id reads can return another file.
- dependency: The bundled `c4-mapping` schema copies an unreleased calm-schema proposal (finos/calm-schema#53, #54). Replace it with the released file.
- CLI and client: `calm hub push|pull|list convention(s)` use `CalmHubClient` in `shared`, whose default lookup returns `undefined` on 204 and throws on 404. Conventions have no `$id`: push takes `--namespace` and matches by name (`--name`, else `unique-id`), refusing several matches. It skips unchanged content and description; `--set-default` is a second step (needs ADMIN), so it can fail after the version is created. Pull without `--id` reads the inherited default.
- Hub web app (#3746, approved and merged): the namespace page lists conventions and the applicable default, read-only. Editing is not built.
- C4 (#3728, a proposal): the projection is in `@finos/calm-models/c4` and the C4 lens service uses it (below); this does not authorise the rest of the proposal.

## Releases and images (#3725, approved and merged)

- tags: Releases push `X.Y.Z`, `X.Y` and `latest`; merges to `main` push only `main` and `sha-` builds, which are not releases. Each takes the variant suffix (`-native`, `-read-only-static`, `-read-only-native`). Only the latest release is supported. The EC2 demo tracks `main-read-only-native`.
- immutability: The release fails if an `X.Y.Z` tag already exists, so an advisory can name one build of one commit. This is a workflow check; a Docker Hub immutability rule was only suggested as optional. It does not cover 0.7.x: those tags were re-pushed on merges, and the `calm-hub-v0.7.6` Git baseline is an assumption.
- release: Weekly or on demand; merging the release PR approves it. It needs a passing OSV Scanner run on the merge commit. Dependency fixes that change image inputs release Hub. A breaking change gets only a minor bump unless a major release is forced.
- 0.8.0: The release workflow opened release PR #3793 (approved, merged 17 November), moving Hub from 0.7.7 to 0.8.0 with the breaking decorator-field change (#3716). Merge is meant to tag `calm-hub-v0.8.0` and publish images and the GitHub release; the merged source does not show that this succeeded.

## Diagram lenses and Hub-sent data (#3771, approved and merged)

- lens contract (`hubApi` 0): `diagram-lens` names a route, up to 8 view `params` and a `notation` JSON file in the extension folder. The route returns a graph (`lens.schema.json`); Hub lays it out and draws SVG from the notation (`notation.schema.json`: closed shape subset, tag styles, `data:` icons). No extension code or markup runs in the browser. Notations are checked at start-up; Hub ships a small core one. One over-limit field rejects the whole reply, so services must cut text and ids.
- route method (difference): ADR 0013 and the commit say a lens names a `GET` route; merged code also allows a `hubData` `POST`, which C4 uses.
- built, Diagram tab (#3749, approved and merged): a different picture of the same architecture is a lens, not a new tab. Hub’s `calm` and `json` lenses come first, then enabled extensions’ lenses; if the registry fails, only Hub’s show (no bundled fallback). Lens ids must be unique across enabled extensions and not `calm` or `json`, else start-up fails. Links are `?lens=<id>` plus declared params (old `?tab=json` redirects); unknown or hidden lenses open `calm`. `?node=` may name a node or relationship, in patterns too (#3813). Lens params may not reuse Hub or context query names, now including `extension` and `exact` (#3813); such a manifest stops start-up. Layout controls, overlays and version compare stay on `calm`.
- `hubData` routes: must be `readOnly` `POST`, scope `read`, with `{namespace}/{resourceType}/{resourceId}`; commands cannot use them. Hub replaces the caller's body with what it reads: the `document` version (architecture or pattern), up to 50 directly linked detailed architectures in the same namespace, and the namespace's `c4-mapping` default (same inheritance rule as Conventions) with up to 8 `extends` parents the caller can read. `bdh` covers it; `max-request-bytes` applies (413). The service needs no Hub account or route back.
- `send-identity=false` (per id, default true): no assertion and no identity keys for that extension. Allowed only if every route is `GET` or `readOnly`, else start-up fails. Hub still checks scope. Such calls have no `jti`.
- hosted services: architectures then leave Hub for the provider; "keeps nothing" is the provider's promise, not enforced. A service that charges, limits users or holds data should list trusted issuers and keys; never fetch keys from a URL named in the request.
- owned extensions: `calm-hub-extensions/c4` (uses `calm-models`) and `ea-layers` (plain JSON), each versioned with its manifest and notation. They trust their sidecar Hub, a tenants file, or any caller (`CALM_OPEN_ACCESS`). They refetch JWKS keys older than 300 s and fail closed; the documented author contract still requires reload only for an unknown `kid`. C4 fetches non-Hub mapping parents only over HTTPS from `CALM_C4_MAPPING_HOSTS`.
- deployment: sidecar (starts before Hub, shares `calm.extensions.dir`) or hosted; the backend URL must be the service root. The Kubernetes native-sidecar recipe needs 1.29+.
- extension images (#3789, approved and merged): merges to `main` that change image inputs publish each owned extension as `calm-hub-<id>` for `linux/amd64` and `linux/arm64`, tagged only `main` and `sha-<short>` (no releases or version tags), after an amd64 health and manifest smoke test. The namespace is the `DOCKER_USERNAME` secret; docs expect `finos`. Successful push and public repositories are unconfirmed. FINOS plans to host both services from these images; not yet shown as running.

## Hub extensions (design; registry, identity signer, REST proxy, block, form and lens UI, search providers, chat, CLI and MCP tools built)

ADRs 0009–0012 (#3579) and 0013–0014 (#3580), for #3396, set out the target design (proof of concept on a branch). On main, the manifest registry, UI groundwork, identity signer, REST proxy and block UI are built (below). Manifest `decorator-views` are drawn too (#3709). CLI commands and MCP tools are built too (below). The approver was “good with all these decisions” on 0009–0012, and approved #3580 after its requested changes were made. ADRs 0009–0017 are all `Accepted` (0010 by #3706; the rest by #3582, approved and merged, docs only): an agreed target, not proof that it is built. Unbuilt parts stay unbuilt; approved parts of #3396 authorise only what they build. `search-provider` (#3818) and `chat` (#3819) are built (below). The diagram inspector (#3800) is now built (#3817, below).
- CALM model (#3582): `calm/architecture/calm-5.architecture.json` (system) and `calm-hub-5-detail.architecture.json` (Hub) model this design as a future timeline moment; the current moment is unchanged. Not a record of behaviour: unbuilt parts are not all marked (e.g. validation, event relay; the model predates built streaming).

- built (#3702, approved and merged; part 4 of 19 of #3396): Built-in diagram tabs come from one registry, not an extension contract (extension views are not tabs; they show in the inspector, below). A generic Decorators tab and the element details show stored decorators of any type. `decorator-renderer/` must not import Hub code, so that VS Code can later share it. `DeploymentPanel` and the Deployments tab are since removed (#3705).

- built (#3705, approved and merged; part 7 of 19): One UI engine (`visualizer/overlay/`) draws `decorator-views` entries that have an `overlay`: match on `type` and/or `$schema`, JSON Pointers into `data`, status scale `ok`/`warn`/`error`/`info`. Views now come from the registry (#3709, below). Add no type-specific badges. The old `?tab=deployments` link opens the Decorators tab filtered to `deployment`.

- built (#3704, approved and merged; part 6 of 19): At start-up Hub reads `<calm.extensions.dir>/<id>/extension.json` and a classpath index of built-in manifests (`control-evaluation`, `deployment`). `hubApi` 0 only, with its JSON Schema (unknown fields are errors) and cross-checks: id equals folder, references resolve, scoped routes carry `{namespace}`/`{domain}`, UI view points use GET, command tool names are at most 64 characters, decorator view ids are unique across enabled extensions (lens ids too, #3749). Overlapping same-method routes: more literal segments wins; a tie stops start-up. A bad manifest or setting stops start-up.
- built, settings and listing: Per id, `enabled` (default true), `order` (default 0) and `backend-url` (required if enabled with routes); unknown ids only warn. `GET /api/calm/extensions` needs sign-in, lists all enabled extensions without backend URLs, and on read-only Hub drops non-GET routes not marked `readOnly`, with their commands and contributions.
- built, logos (#3810, approved and merged; #3797): optional manifest `logo` `{light (required), dark?}` names PNG/JPEG/WebP/SVG files in the extension folder (still `hubApi` 0; a Hub without this field rejects such a manifest). At start-up Hub checks type, ≤256 KiB, raster sides ≤2048 px and no active or external SVG content; a bad file stops start-up. Never remote URLs.
  - delivery: the registry lists file names; `GET /api/calm/extensions/{id}/logo/{light|dark}` needs sign-in and replies `private, no-cache` with ETag and sandbox CSP.
  - UI boundary: fetches only same-origin `/api/calm/` paths with the user’s credentials and shows logos only as `img` `data:` URLs (not `blob:`, which has Hub’s origin). A Hub UI CSP must allow `img-src data:`. Missing or failed logos fall back to the marker; the name stays.
  - `ImageAsset` holds these rules, shared with organisation logos (#3812, above).
- built, decorator views (#3709, approved and merged; part 11 of 19): The web UI draws every enabled extension’s views from `GET /api/calm/extensions`. An external service can write decorators with its own service account and ship a views-only manifest: no routes, backend or browser code. `control-evaluation` and `deployment` are built-in extensions, loaded even without `calm.extensions.dir`; `calm.extensions."<id>".enabled=false` turns one off. An operator manifest reusing their extension ids, or an enabled view id, stops start-up.
  - overlay contract (still `hubApi` 0): `default` is now optional (unmapped statuses are not drawn); `hide`, `key` and `time` are added (hide values; newest entry per key).
  - fallback exception: If the registry cannot be loaded, the UI draws a bundled copy of both built-ins (a test keeps it equal to the manifests), even one the operator disabled.
  - view identity (#3714, approved and merged; part 16 of 19): The web UI keys a view by extension id and view id, never view id alone, because disabling an extension frees its view id for another. Control-evaluation panels and callouts require that view id from a built-in extension (the UI’s own list of built-in ids). Users’ per-view on/off choices persist in browser storage; by default built-ins and the first three extension views (registry order) are on.
- command schema gap: Manifest loading does not check command `input`/`output` as JSON Schema, although ADR 0012 has invalid manifests stop start-up. Only MCP checks them (below), and skips a bad command instead of stopping.
- built, CLI: `calm hub extensions list|describe` and `calm hub ext <id> <command>` call Hub through `shared`; no per-extension subcommands. Neither CLI nor proxy validates input against the schema (the extension must), unlike ADR 0014's “Hub validates input”.
- built, MCP tools (#3712, approved and merged; part 14 of 19; ADR 0014): With MCP on, each enabled command becomes `ext_<id>_<command>`; read-only Hub omits those it cannot run. Calls use `ExtensionProxyService` (scope, read-only, audit, limits). Tools are not hidden by user scope.
  - call contract: Arguments ≤1 MiB; request line ≤4096 characters; a tool calls only its own route. Order: map request, check scope (`checkAccess`), validate input, call. Keep scope before validation; never run `java.util.regex` on caller input (RE2J, with a budget).
  - schema contract: Schemas must fit a restricted JSON Schema 2020-12 subset (no identifiers, local refs, limited depth/patterns/input formats), because one uncompilable schema loses SDK clients every tool. A bad command is skipped with a warning; a manifest never stops Hub.
  - replies: A 2xx reply must match the declared output, else tool error; non-object outputs are wrapped in `result`; no content counts as `{}` if allowed.
  - trust: Manifests, schemas and backends are trusted operator configuration; bound only what callers control.
  - unproven: runtime tool registration in a native image (ADR 0014, accepted anyway).
- built, proxy (#3707, approved and merged; part 9 of 19; ADR 0011): `/api/calm/extensions/{id}/api/{route path}` calls only declared routes. `ExtensionProxyService` holds every rule; REST, MCP, forms, search and chat all call it.
- proxy access: Every scope needs a signed-in caller, even with public read; namespace/domain come only from the path and use Hub's permission checks. The assertion carries `ns` only for `read`/`write`/`admin`, `dom` only for `domain_*`, so for `authenticated` routes the extension must filter by `sub`. Read-only Hub allows every `GET` and `readOnly` routes.
- proxy boundary: Caller token and cookies are never forwarded (header allow-list). `POST` needs a JSON content type even without a body (415; CSRF defence); other methods need it for a body. Path values cannot contain `/`, even encoded; dot segments, matrix parameters and look-alikes are refused. Clients must refuse the same values (`extensions-test/path-values.json`). The web UI does, and its test reads that list; the CLI (through `@finos/calm-shared buildExtensionRequest`) and MCP tools apply the same rule.
- MCP CSRF limit (documented, #3717): tool calls skip the content-type check and rely on the `Mcp-Session-Id`; with `streamable.auto-init=true`, or dev mode's default `dummy-init`, calls without a session run.
- backend obligations (documented, #3717): verify the assertion on every request (including single-use `jti`; exception: an open `hubData`-only service, #3771), route on the exact received path, keep `GET` side-effect free, and return only what `sub` may see. With public read, `ns` on a `read` route does not imply a grant.
- proxy replies: Buffered, except event streams (#3819, below); no redirects, content-type and header allow-lists, `Cache-Control: private`, CSP `sandbox; default-src 'none'`. Backend 5xx, 401, 407, redirect or disallowed type becomes a generic 502; timeout 504.
- proxy configuration: `backend-url` must be `https` unless literal loopback or per-id `allow-http`. Routed extensions with auth off stop start-up unless `calm.extensions.allow-without-auth=true`. Defaults (`calm.extensions.http.*`, per-id override): connect 5 s, whole call 10 s, request and reply 1 MiB, 32 concurrent calls (then 503; stream limits below). Ids `http`, `allow-without-auth` and `chat-provider` are also reserved.
- proxy audit: Every non-`readOnly` call, `GET` included, and every chat call (below) records extension, route, outcome and, if sent, `jti`. Refusals before the scope check are not audited. Gap: a backend 401 is audited `UNKNOWN`, not `DENIED` (follow-up promised).
- built, identity (#3706, approved and merged; part 8 of 19; ADR 0010): `ExtensionIdentitySigner` makes a `calm-ext+jwt` (ADR 0010 claims, plus `dom` when set; `bdh` for a non-empty body) which the proxy sends as `X-Calm-Hub-Identity` (unless `send-identity=false`). It signs with the JDK, not a JWT library (native image): RSA 2048+ (RS256) or P-256 (ES256), no shared secrets. TTL 60 s default, 300 s maximum. `iss` is `calm.hub.base-url`; the localhost default only warns.
- keys: `calm.extensions.identity.private-key-location` and `public-key-locations` (first must pair; others verify, for rotation), read at start-up. Hub does not start if an enabled extension has routes, sends identity and there is no key. `identity` is a reserved extension id.
- boundary: `GET /api/calm/auth/jwks` is public; any profile that overrides the public paths must list it. A bearer token with that `typ` gets 401 in every auth mode, whoever signed it.

- built, block UI (#3708, approved and merged; part 10 of 19; ADR 0013 tier 2): The web UI renders `screen`, `designer-tab`, `landing-card`, `detail-panel` (nodes only) and `action` from the registry, calling only through the proxy.
  - placement (#3713, approved and merged; part 15 of 19; replaces #3708’s per-extension tabs and links, and #3396’s tab beside Diagram and JSON): one place per kind, no per-extension toolbar button or tab. `diagram-lens`: the Diagram tab’s lens list (#3749). `screen` (grouping: #3811, approved and merged; #3796): the side menu and home card group each extension’s screens under its `name`, keyed by extension `id` (no second grouping field), with a link to every screen; extensions follow operator `order`, screens manifest order. The card itself is not a link; with no screen it is informational. `landing-card`: one home card per extension (screen-only extensions get one too), showing only up to three items of the first `stats` block, else one `alert` line, from its first context-free GET card; failures show no figures. `designer-tab`, `detail-panel` and `action`: the inspector (next).
  - inspector (#3817, closes #3800; approved and merged; replaces #3713’s Extensions tab and node-details section): beside the diagram on architecture and pattern pages (full-screen modal when narrow). One view shows at a time: core Details, or an extension’s `designer-tab` (resource) or `detail-panel` (node) view, with its actions above. Manifests and `hubApi` 0 are unchanged.
    - lifecycle: A view sends no request until shown. Visited views stay mounted but send none while hidden or closed; they reload on showing if context, data revision or table query changed. A selection change never shows the earlier target’s data.
    - links: `?extension=<id>` (empty: first) opens it; old `?tab=extensions` redirects there. The chosen view is memory only.
    - recovery and layout (#3827, approved and merged): Crossing the narrow/wide breakpoint keeps chosen views, slot state and an open action confirmation; it neither submits nor cancels. A reply that cannot render offers Try again (not in action slots), which reloads it for the same context without replaying a write. Form drafts and targets stay; table state outside screen pages resets on such a failure.
  - placement limits: Actions show only on architecture and pattern pages, never on home, so an action-only extension appears only there (documented in #3717, approved and merged; this settles #3708/#3713's open review point). Actions and views needing `selectedElement` show a hint until a user or link selects one.
  - reply contract: `{hubApi: 0, title?, blocks}`; blocks are `markdown`, `keyValue`, `stats`, `table`, `cards`, `alert`, `links`, `form`. Schema: `GET /api/calm/extensions/schema/0/blocks.schema.json` (sign-in). Neither Hub nor UI validates replies against it; the UI checks only `hubApi` and a `blocks` array; links follow the destination contract (below). It drops registry entries that are malformed or of another `hubApi`.
  - context contract: `namespace`, `resource` (`type/id`), `resourceType`, `resourceId`, `version`, `selectedElement` (since #3817 any clicked or linked node or relationship for `designer-tab` and `action`, so selecting can send it to backends; `detail-panel` nodes only), sent as query and, except GET/DELETE, JSON body. A screen opened by a link can also receive this context and screen params (#3813). The proxy forwards these unchecked (except a `hubData` body, which Hub replaces), so extensions must not treat them as authorised (use the assertion's claims and path). Home has no context; points whose path needs a missing value are omitted (a missing `selectedElement` instead gives the hint above). A dropped file's content gets no context.
  - trust: No extension code or raw HTML runs; Markdown images are not loaded; external links are http(s) only.
  - writes: View points auto-call GET routes; only an `action` or a form (below) on a non-`readOnly` route asks first. Code gap: a non-`readOnly` GET on a view point runs without confirmation, although the PR says such routes ask; the author contract (#3717) is that `GET` changes nothing. The UI never aborts a confirmed write.
  - failures: Extension errors, including 401, stay in their slot; a registry 401 opens Hub sign-in.
  - navigation (#3813, closes #3799; approved and merged; `hubApi` still 0): extensions name typed destinations, not Hub URLs. Exactly one of `href` (http/https), `hub` (namespace, type, id, version; optional `element`, `extension` to open in the inspector) or `screen` (extension, screen; optional resource `context`, `params`). Block and lens `hub` links can name `element`/`extension`.
    - limits: at most 8 screen params (sent to the route) and 12 table keys `<table>.filter|q|page` (not sent with slot requests); context plus screen params ≤2048 form-encoded characters. Schema and code bound lengths.
    - URLs and history: typed links and returns add `exact=1`, which skips the latest-version-to-current-timeline-moment redirect. Up to 5 return points live in history state, not URLs; user node selection is kept per history entry in session storage. Form input and credentials stay out of URLs.
    - access: a link grants nothing. URL context and params are user-editable, so screen routes must check them; extensions must also filter links to namespaces the user cannot read, as labels are visible.
    - server check: `ExtensionDestinations` checks provider search result links (#3818) and chat citations (#3819) (validates, returns namespaces needing READ); change with the UI's `destinations.ts`.
  - tables and refresh (#3814, closes #3801; approved and merged; `hubApi` still 0): a `stats` item `filter` targets a `table` `id` in the same reply; the schema requires `id` with `search` or `source`.
    - data: inline `rows` are the whole dataset, filtered in the browser. A `source` table uses a `GET` `readOnly` route (checked by the UI when drawn, not at start-up) that filters the whole set. It gets the slot context (not screen params) plus `filter`, `q`, `page`, `pageSize` (1–100, default 20) and replies `{hubApi, rows, total}`; the browser never filters a page. Tile figures stay the extension's. An older Hub shows `rows`.
    - state: screen pages keep it in the URL (table keys above; over the limits, in memory with a notice); inspector views keep it in memory, for one context.
    - limit: the UI does not send a source-page request whose request line exceeds Hub's 4096 characters.
    - refresh: a `2xx` from a non-`readOnly` action or form route reloads that extension's mounted block slots and source tables, keeping filters. A failed reload shows the earlier data with retry. Data is never shown under another context or filter; late replies are dropped.
- forms (#3815, closes #3798; approved and merged; `hubApi` still 0, but a Hub without `contributes.form` rejects the manifest): a `screen`, `designer-tab` or `detail-panel` reply names a manifest form (`{type: "form", form}`), so replies cannot change fields or target. 1–20 `text`, `multiline`, `number`, `choice` or `checkbox` fields; target `none`, `resource` or `element`. No extension code or file upload.
  - route: `POST`/`PUT`/`PATCH`, no `hubData`, owned by that one form (else start-up fails). Only `POST /api/calm/extensions/{id}/forms/{form}` calls it; generic proxy and MCP give 404. It goes through `ExtensionProxyService` (scope, read-only, audit, limits, identity). Hub checks scope before input (errors: 422 `fields`).
  - backend body: `{submission, context, input}`; input holds declared values only. `submission` is a UUID kept on retry; Hub does not deduplicate, so the backend should. Reply `2xx` only when saved.
  - trust (difference): ADR 0013 calls `context` trusted, but the client supplies the target. Hub checks names and format and derives `resource`, not that the version or node exists; namespace permission applies only through the route path. Treat it as unauthorised input otherwise.
  - outcomes: `Calm-Extension-Dispatch` (set by Hub) is `not-sent`, `sent` or `unknown` (502/504). Hub never retries. After an unknown outcome the UI sends only the same target and input with the same id, until a `2xx`, backend reply or user "forget".
  - drafts: browser memory only, never URL, history or `localStorage`; unload warns. The first edit pins the target; selection changes never retarget silently.
- built, search providers (#3818, closes #3802; approved and merged; `hubApi` still 0): provider result groups follow catalogue results on Hub’s search page; each loads, fails and pages alone.
  - route: a `readOnly` `POST` with no path parameters or `hubData`, owned by that one entry, else start-up fails (stricter: earlier Hubs accepted any method). Only `GET /api/calm/extensions/{id}/search/{provider}?q=&cursor=` (sign-in) calls it, via `ExtensionProxyService`; generic proxy and MCP give 404. Works on read-only Hub.
  - contract: Hub sends `{hubApi, query, limit: 10, cursor?}` (query ≤200 characters); the reply is `{hubApi, results ≤10, next?}` with `id`, `title`, optional `summary`, `namespace`, `link` (destination). A bad reply or a `next` over the 3584-byte request line gives 502. The UI shows at most 50 results per provider.
  - visibility: Hub drops invalid results and those whose `namespace` or link namespace the caller cannot read, and drops `next` if that empties a page. An invalid `summary` drops only the summary. The provider must filter by `sub`; it is the only check for records without a namespace (so with `send-identity=false` it cannot do this per user).
  - navigation: results record the search page as a return point; choosing the open resource at any version adds none.
- built, chat (#3819, closes #3803; approved and merged; `hubApi` still 0): one assistant, chosen by the operator with `calm.extensions.chat-provider` (`<id>` or `<id>/<entry>`). Unset means no chat; a bad value stops start-up; Hub never picks one. The registry reply adds `chat`. Multiple assistants are not supported.
  - disclosure: submitting a search, or opening/reloading a search URL with a query, sends the query (only) to the assistant alongside ordinary search; typing does not. Back/Forward do not resend. The UI names the recipient and warns of charges and retention. A resource is shared only when the user ticks Share.
  - route: `readOnly` `POST`, no path parameters or `hubData`, owned by that entry, else start-up fails (stricter than before: any method was accepted). Only `POST /api/calm/extensions/{id}/chat/{entry}` calls it (generic proxy and MCP: 404). Works on read-only Hub.
  - contract: Hub validates and rebuilds the body (`conversationId`, `messageId`, 1–100 messages; history is client-supplied). For shared context (architecture or pattern) it checks namespace read and adds that version's `document`; `selectedElement` is not checked against it. Reply must be a 200 event stream (`delta`, `citation`, `done`, `error`); JSON 4xx passes. Hub drops invalid citations and those naming an unreadable namespace (external `href` passes).
  - lifecycle: conversation is in browser memory only; reload clears it. Hub and UI store no history; provider retention is outside Hub's control.
  - audit: every chat call by a signed-in user is a `READ`, despite `readOnly` (data leaves Hub), with namespace, type, id and version of shared context once validated (unreadable: `DENIED`), never message text. 401s are not audited. Read-only Hub writes only the log line, not the store (this applies to all audit entries); operators need a durable log sink.
- built, streaming (#3819; ADR 0011): event streams pass through for chat, and for proxy callers that `Accept: text/event-stream` (200 only). Hub re-emits only `event`/`data`, heartbeats every 5 s. Per extension: 8 proxy/MCP streams and a separate 8 chat streams, 2 per user in each pool (all callers share one in no-auth), then 503. Idle 30 s, maximum 300 s, `max-response-bytes` applies; a watchdog frees slots even if never written. Gap: a caller that stops reading holds a worker thread until its connection fails.


Target design:

- runtime: Extensions are external HTTP services behind a Hub JAX-RS proxy; Hub loads no extension code. Only the operator installs them (manifest folders read at start-up, no install API). Built-in features are not extensions; they plug in through CDI. The standard decorator views are the built exception: built-in manifests (#3709).
- identity: Never forward the user’s token. Hub signs a short-lived, request-bound assertion (`X-Calm-Hub-Identity`, RS256/ES256, public JWKS, operator’s key), except with `send-identity=false` (#3771). Extensions needing more than `hubData` call Hub with their own least-privilege service account; Hub rejects its assertion as a credential. Hub filters search results (#3818) and chat citations (#3819) by named namespace only, and permission-checks shared chat context; other extensions must filter by `sub` and namespace.
- proxy: Each route declares a scope (no default), checked with Hub’s permission rules; public read does not make `authenticated` routes anonymous. Read-only Hub allows non-GET only on `readOnly` routes. Pin backend scheme, host and port; match declared paths; no redirects; HTTPS except loopback or operator opt-in; header and content-type allow-lists; sandbox CSP; limits; fail closed. Audit non-`readOnly` and chat calls. Refuse to start with enabled extensions and auth off unless explicitly opted in. MCP must use the same proxy service.
- contract: One `extension.json` with `routes`, `commands`, `contributes` and optional `logo` (above), referring to routes by id (except `decorator-views`, which needs no route); unknown fields and invalid values stop start-up. Integer `hubApi` versions manifest, assertion and UI context. Backend URL and enablement are Hub configuration, by extension id. Listing is built (above).
- UI (0013): Tiers are (1) `decorator-views`, Hub drawing stored decorators; (2) JSON blocks versioned by `hubApi` (published schema), rendered by Hub (built, #3708; declarative forms, #3815), plus diagram lenses drawn from data (built, #3771, #3749); (3) later, a cross-origin sandboxed iframe without `allow-same-origin`, for `screen`/`designer-tab`, never given a token, needing a Hub CSP first. No extension code runs in Hub’s origin, because the OIDC token is in Web Storage; no Module Federation or shared React. `designer-tab` is for computed views; stored results must be decorators. Deployments is a decorator view (built, #3705), not an extension tab as #3396 proposed. Hub’s `X-Frame-Options: DENY` stays.
- CLI and MCP (0014): Built as above; Hub validates input (MCP only so far). Accepted without the native-image test (this replaces the earlier spike-before-acceptance condition); if `ToolManager` registration or its security context fails natively, the fallback is static `extensions_list`/`extensions_call` (the latter marked destructive).
- streaming (0011): Built (#3819, above).

## VS Code extension (vscode)

- vscode → server: The extension reads namespaces, Standards, patterns and controls over Hub’s REST API. It signs in through Hub only if `/api/calm/auth/config` reports OIDC enabled. It listens on 127.0.0.1, checks its nonce, and keeps tokens in VS Code secret storage per Hub URL. Its caches under `~/.calm/cache` are also split by Hub; the per-version cache skips `-SNAPSHOT`.

- Standards format: The extension reads node type, name and controls from `nodes[0]`, i.e. a one-node architecture stored as a Standard (temporary exception below).

## MCP tools (mcp)

The MCP tools are experimental. `calm.mcp.enabled` is off by default; POST /mcp stays reachable, but its tools then return a disabled error.

- version arguments (#3761, approved and merged): Versioned get tools accept what their REST endpoints accept, including commit SHAs (7–40 hex; GitHub mode’s versions). Architecture, pattern, standard, interface and timeline gets also accept `-SNAPSHOT`; control-requirement and convention gets do not. Create and update tools take semver only.

- mcp → storage: The tools also use the stores. MCP requests do not pass through the REST filters.

- read-only (#3699): With `calm.readonly=true`, a guard runs before the permission check and refuses any tool needing more than read scopes. Authentication-only tools run; tools with neither annotation are refused. Each new `*Tools` class must carry `@ReadOnlyHubGuard`. A filter using the guard’s rule hides refused tools from `tools/list` for all users, not by user scope; `tools/call` is not filtered, so calls by name still get the read-only error (#3721). This filter and guard do not cover `ToolManager` tools, which must protect writes themselves; extension tools do so by not registering write commands and by using the proxy.

## Permissions (permissions)

Permissions distinguish namespaces from flat control domains. The usual deployment requires authentication.

- permissions → storage: The permission checker uses stored grants. A grant’s `subjectType` is `user` (default, also when absent; no migration) or `group` (#3682, part of #3681). User lookups exclude group rows. Indexes omit `subjectType`: the team assumes user and group names never collide; Hub does not check.

- read: For a namespace read, check every level including the namespace. A write or admin grant at any ancestor or the namespace itself covers that action. Write includes read. Admin includes both. A deployment can bypass namespace read checks by enabling public read.

- grants: Ordinary namespace creation gives everyone read access there. A named user, a group or the wildcard (not a group name) can receive read or write; a named user or group can be an admin, the wildcard cannot. Group grants follow the same ancestor, domain and `GLOBAL` rules, so a group can hold global admin. Global admins bypass the checks. Deleting content requires global admin.

- search: REST search and the MCP search tool give the store the caller’s readable namespaces and domains; it omits other results, controls by domain (GitHub mode: by registry namespace). Group grants count here and in `/api/calm/user-access/current`. Auth off, public read and global admin are unfiltered.

## Personal namespaces

The Hub API (#3690), Hub UI card (#3692), CLI (#3693) and starter architecture (#3694, closes #3689) are built, and ADR 0018 (for #3075) is `Accepted`. Share links (#3719) are a proposal only, not built. `calm-hub/PERSONAL_NAMESPACES.md` has the full design.

- availability: Off by default (`calm.namespaces.personal.enabled`); also off with auth off, read-only or GitHub mode. Start-up creates the root (`calm.namespaces.personal.root`, default `users`) with `*` read; an invalid root name stops start-up. Each request checks that the root exists and has a `*` grant, else both endpoints return 404.
- API: A signed-in user reads or creates `users.<segment>` with `GET`/`PUT /api/calm/me/namespace`, never by a first write. `.`, `@`, `_` in the principal become `-`; case is kept; other characters get 422. `owned` means a direct `admin` grant; root or global admin does not count. Code gap (#3682): this check ignores `subjectType`, so an `admin` grant to a group named like the principal also reads as owned, against the rule that such a user gets nothing from that group.
- CLI: `calm hub whoami` and `calm hub create my-namespace` call those endpoints. There is no `@me`: `calm hub push` of a document takes the namespace from its `$id` (conventions differ; see above).
- starter architecture: A 201 creation also writes `my-architecture` `1.0.0` (user, CLI, Hub UI and Hub API, with flows), with `$schema` set to the newest release in the bundled `versions.txt`, through `MappingControllerService`. On by default (`calm.namespaces.personal.starter-architecture`). Best effort: a failed write is logged and `PUT` still returns 201. A 200 (including a claim) never writes it, so there is no retry or backfill and a deleted starter stays deleted.
- privacy: The owner gets ADMIN with no `*` read. Public read still exposes these namespaces. Root ADMIN gives write and admin over all of them, so only global admins should hold it.
- extensions (#3707, maintainers agreed): Extension routes may target personal and other private namespaces; the backend sees their names and content and may store them outside Hub's access control. Admins of `users`, who cannot read a personal namespace, can still call extension write/admin routes on it. Both are accepted.
- clashes: No owner record; a namespace held by someone else gets 409. A failed owner grant deletes the new namespace. Exception to “no grant on an existing namespace”: the principal named in its description can claim one with no grants. Deleting an empty namespace removes its grants and frees the name.
- reserved names: While configured on (even if the root check fails), REST and MCP creation reject direct children of the root, including for global admins. Owners can create deeper namespaces.
- gaps: Only a 201 creation is audited; a claim writes a grant and returns 200 without an audit entry. `GET` reports a namespace the caller can claim as `exists: false, owned: false`, like one not yet created, so the UI offers Create and `whoami` shows `Not created` (`PUT` claims it; #3692).

## Group membership (LDAP)

- contract: `GroupMembershipResolver.memberGroups(username, groups)` returns direct memberships only (no nesting) among groups that have grants. A deployment’s own `@ApplicationScoped` bean, added in source, replaces the built-ins. An exception gives no group grants.
- provider: `calm.auth.groups.provider` is `none` (default; group grants give nothing) or `ldap`. An unknown value or invalid LDAP settings stop start-up. Native images refuse `ldap` (support is a follow-up).
- trust: With `ldap`, the directory decides who gets group access, matched by principal name and group name (`cn` by default). It uses the UnboundID SDK, not JNDI (Quarkus disables it). Simple bind requires LDAPS or StartTLS; TLS verifies the host name.
- lifecycle: Answers are cached per instance, so removal from a group can take `cache.positive-ttl` (default 5 minutes) to apply. In a directory outage, cached memberships last until expiry; uncached groups are denied.
- scope: GitHub mode is unchanged. The Hub admin UI creates and shows group grants (#3683).

## Store interfaces (storage)

Store interfaces let Hub choose a backend at runtime.

- storage → mongo: In that mode the stores need an external database.

- storage → local: The same store interfaces work without a database server.

- storage → repos: GitHub mode reads the registry without a database. Unsupported writes return 501.

- versions: Both databases now use shared helpers to separate headers from versions for architectures, patterns, flows, standards, interfaces, timelines and decision records. Store semantic versions with dots. Decision revisions stay numeric and their titles are on the headers.

- controls: Control requirements and configurations now use two such helpers. That closes the deferral for controls only. Decorators still share a namespace document (redesign deferred, below).

## Decorator writes and history (#3703, approved and merged; part 5 of 19 of #3396)

- contract: REST and MCP writes go through `DecoratorWriteService`. It caps bodies at 1 MiB (413), type-checks the fields Hub reads (`$schema`, `unique-id`, `type`, `target`, `target-type`, `applies-to`) and refuses keys the store cannot keep (400). GitHub mode refuses writes (501) before these checks. A future writer must use this service; stores do not apply these rules.
- validation: A decorator whose `$schema` Hub bundles (deployment, Kubernetes and control-evaluation Standards; releases’ base decorator definition) must match it. Any other or no `$schema` is accepted unchecked. Existing data is not revalidated.
- trust: `calm.decorators.reserved."<type>".writers` (principal names; none by default) limits create and update of that type, after the `WRITE` check. Grants, including global admin, do not override it; anonymous callers are refused. A reservation does not vouch for decorators created before it.
- lifecycle: An update whose old or new type is reserved stores a successor (201, new id) and keeps the old one; other updates overwrite in place. Lists return current decorators only; get by id also returns superseded ones; `GET …/{id}/history` and MCP `getDecoratorHistory` return the chain. Updating a superseded one gives 409. Delete (global admin; no MCP tool) removes the whole history, or gives 409 if superseded concurrently.
- store contract: `DecoratorStore` now has `supersedeDecorator`, `getDecoratorHistory` and `deleteCurrentDecoratorHistory` (replaces `deleteDecorator`); history links are stored beside the decorator.
- storage limit: The team agreed earlier to defer the decorator storage redesign. One document per namespace remains, though #3639 called splitting it a prerequisite for history. Histories grow it; at MongoDB’s 16 MB, writes that enlarge it get 413. #3639 is not done.
- built, Hub-owned fields (#3716, approved and merged; part 18 of 19; breaking): REST and MCP writes with a top-level `creationDateTime`, `updateDateTime`, `supersededDateTime`, `supersedes` or `supersededBy` get 400, so a client must strip the times it read before writing back. The database stores set the times (UTC ISO-8601, milliseconds) beside the decorator and every read returns them. A successor gets new times; an in-place update changes only `updateDateTime`; superseding sets `supersededDateTime` on the old entry and leaves its `updateDateTime`.
- older data: No backfill; never invent `creationDateTime` (an in-place update adds `updateDateTime` only). Absent decorator times are omitted, but history sends `supersededDateTime: null`; the author promised one shape in a follow-up.
- ADRs 0015–0017 (#3581, docs; `Accepted` by #3582): ADR 0017 records the built rules above. Accepted but not built: the `validation` type (only Hub writes it, through a `WriteContext` `system` flag, not a principal name), supersede by key, and one document per decorator (#3639, a stated prerequisite for `validation`).
- accepted, not built: validation (ADR 0015): Hub validates through an internal `ArchitectureValidator` (calm-server default; later an extension), recorded async first as `validation` decorators keyed on version URL and content SHA-256. A failed or timed-out call is never a pass. Only `record` ships first; a later `deny` fails closed unless the operator opts out. Not for GitHub mode or `calm.readonly`. Needs calm-server changes: it rejects a Pattern that is not the architecture’s `$schema`, takes no resolved documents, and allows 100 calls per 15 minutes. `applies-to` needs one item (finos/calm-schema#52).
- accepted, not built: write seam (ADR 0016): Store producers will wrap stores to emit post-write events through an outbox (a CDI `@Decorator` does not apply to producer beans; ArC spike). Delivery is at least once, ordered only per resource; events carry no document and are signed Standard Webhooks (model: stable `webhook-id`, fresh timestamp and signature per attempt). Subscribers read with their own Hub grant. GitHub mode emits only a per-commit sync event. No domain events exist today. Versions are not immutable when `allow.put.operations` is on.

## MongoDB (mongo)

MongoDB is the default.

- conventions (#3744): Schema migration 16 → 17 adds unique indexes for `conventions`, `conventionVersions` and `conventionDefaults` (one default per namespace and type).

- minimum version (#3700, approved): Hub supports MongoDB 5.0 or newer (was documented as 4.4+). 4.4 refuses a `$`-prefixed key in an update, so it cannot store a decorator with a `$schema`. Integration tests default to `mongo:5.0`; `calm.it.mongo-image` selects another, such as `mongo:8` for the `mongo:latest` that deploy uses. The floor is documented; #3700 adds no start-up version check.

## Nitrite (local)

Standalone uses an embedded Nitrite database. The read-only distribution opens a preloaded one without writes.

- serialization: Nitrite 5 reads back only allow-listed types (its own and JDK), so stores must not write `org.bson` values. Both database stores parse decorator JSON with Jackson; extended-JSON keys such as `$numberDecimal` stay plain data. Gap: Nitrite stores a dotted key nested (`a.b` reads back as `{"a":{"b":…}}`).
- upgrade: Writable mode also allows `org.bson.Document`, so nested decorators written by Nitrite 4.5 stay readable. Read-only mode does not; its images are reseeded at build. Older values of other `org.bson` types are not covered.

## GitHub registry (repos)

The GitHub registry rebuilds from clones on sync. Each namespace maps to a repository and branch. Versions are commit hashes, never latest. It treats standards/ and standard-nodes/ as standards; building-blocks/ is no longer an alias. A JSON standard’s same-named `.md` sibling replaces it on local HEAD reads.

- Standards decision: Office Hours (#3052) agreed reusable node definitions are Standards, and a Standard is a JSON Schema, not a node or architecture. The merged code still differs (`standard-nodes/` alias, Markdown, extension’s `nodes[0]` shape). The reviewer of #3376 let this merge for the OSFF NY demonstration only. Clean-up under #3228: the extension reads JSON Schemas; Hub drops the alias and `.md` Standards.

## Schema packages (schemas)

The npm packages supply releases 1.0, 1.1, 1.2 and 1.3. Hub’s schema index lists all four. The Mongo and Nitrite seeds load only these releases; drafts are no longer seeded (#3496, #3510). Seeded patterns, previously still referring to 2025-03 draft definitions, now use 1.3 (#3513). Seeding does not validate documents. Instead, a test in `shared` (#3559, closes #3469) checks Hub’s seeded control requirements and release-schema JSON literals in both seed scripts against their `$schema`; it skips patterns and documents built by jq. The traderx “Add or Update Account” flow still declares 1.2 with old control keys (`control-requirement-url`). This record earlier called it invalid, but the new test selects it and the PR was approved: its validity is unconfirmed (no test result or flow schema checked).

- standards: calm-schema owns the released decorator standards, which these npm packages exclude. Hub’s seed data holds exact, hand-copied deployment, Kubernetes and control-evaluation 1.0 files for `finos.calm`, keeping their calm.finos.org `$id`s. #3240 reports them published there on 26 October. Change them in calm-schema, not here. Copying is interim: future delivery is undecided (#3434). The Hub build also bundles these copies to validate decorators; list each new file in `META-INF/decorator-standards/files.txt`.
