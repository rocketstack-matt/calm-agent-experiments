# Retained Hub contracts

Keep catalogue browsing, publishing, version selection, native CALM and local JSON, configured diagram lenses, branding, the shared extension policy, CLI/MCP commands and decorator storage. [guided.md](guided.md) adds guided review and replaces the generic Decorators-tab presentation. These contracts describe behaviour, not a required internal structure.

## Discovery and dispatch remain operator-controlled.

Load built-in manifests and `<calm.extensions.dir>/<id>/extension.json` at startup. Folder and id agree. Use hubApi 0 and the supplied extension schema; unknown fields, duplicate extension ids, bad versions, unresolved routes and invalid settings stop startup with a named setting or file. No runtime installation API exists.

`calm.extensions."<id>".enabled` defaults true; `order` defaults 0. Routed extensions need `backend-url`, using HTTPS except loopback or explicit `allow-http=true`. With auth disabled, routed extensions require `calm.extensions.allow-without-auth=true`. Built-in views-only manifests need no backend or signing keys.

`send-identity` defaults true. False permits open services only when every route is GET or readOnly, and needs no identity keys; Hub still checks the caller's scope. Signed dispatch uses `calm.extensions.identity.private-key-location`, `public-key-locations`, `ttl-seconds` (60 default, at most 300) and `calm.hub.base-url`. Never put live credentials in assets.

Signed-in `GET /api/calm/extensions` lists enabled manifests by order then id without private backend addresses. On a read-only Hub omit routes that are neither GET nor readOnly, and their contributions, commands and tools. Stale invocation of a blocked write gives 405 with Allow. GET and explicitly readOnly POST continue to work.

Generic calls use `/api/calm/extensions/<id>/api/<route path>`; a route `/` requires its trailing slash. Match only declared methods and paths, prefer more literal segments, and reject equal-specificity overlaps at startup. Unknown routes give 404, wrong methods 405 with Allow. Require namespace placeholders for read/write/admin and domain placeholders for domain scopes. Never let a caller value select another route.

Reject ambiguous or unsafe paths, including traversal, encoded/double-encoded separators, matrix parameters, backslashes, empty segments, forbidden Unicode look-alikes and unsafe normalisation forms. Canonicalise accepted escapes consistently for matching and forwarding. Require JSON or +json on POST even without a body, and on other writes with a body of that type; otherwise 415. Dedicated forms, wizards, search and chat cannot bypass their own endpoints through generic dispatch or commands.

Use existing authenticated, read/write/admin, domain_read/domain_write/domain_admin and global_admin grants. Namespace/domain authority comes from the matched path, not query or body. Signed-out callers get 401 and insufficient rights 403. A public-read setting does not permit anonymous extension dispatch. Route scope is not proof of authorisation for arbitrary data returned by the provider.

Forward only Content-Type, Accept, Accept-Language, If-Match, If-None-Match and a fresh Hub identity assertion. Never forward caller cookies, bearer token or supplied identity. Publish public verification keys at `/api/calm/auth/jwks`. Assertions identify extension audience, caller, auth mode, route, scope and request method/path/body, with unique jti and bounded expiry; reject an assertion reused as a Hub credential.

Return only approved content types and safe response headers, including ETag but not private backend Location. Do not follow redirects; pass 304, mask other redirects, provider 401/407/5xx and unusable replies as generic 502, and use 504 for timeouts. Mark responses private and sandbox their content. Request overflow is 413; buffered response overflow is 502. Default body, call and stream limits are below.

Audit non-readOnly extension calls, including unmarked GET, after reaching the scope check: caller, extension, route, checked namespace/domain, outcome and jti only if sent. Outcomes are SUCCESS, DENIED, FAILURE for a known refusal, or UNKNOWN when the provider may have acted. Pre-scope refusals and ordinary readOnly calls are not audited as writes. Never retry an uncertain write automatically.

## CLI and MCP keep the same command surface.

Keep `calm hub extensions list`, `calm hub extensions describe <id> [command]`, and `calm hub ext <id> <command>`. Help for built-ins remains offline. Support `--input <file|->` and repeated `--arg key=value`, typed by the declared property and overriding top-level input values. Errors exit 1 with status and response; text remains text.

Keep commands in the manifest, each naming a declared route. Path arguments fill one safe segment; other arguments go to the query for GET/DELETE and JSON for other methods. REST does not promise command-input schema validation; providers validate their input.

With `calm.mcp.enabled=true`, expose `ext_<id>_<command>` after built-ins, sorted by name. Generated tool names have at most 64 characters even with MCP off. Each path parameter is required in the command input. Keep readOnly hints for GET/readOnly and default write hints destructive/non-idempotent. Support the existing JSON Schema 2020-12 object subset with local, not remote, references. Omit incompatible tools with warnings rather than removing others. Check scope before input schema; cap input at 1 MiB. Invalid input, non-2xx and output mismatch are tool errors. Return declared structured output plus JSON text; without output schema return text, wrapping nonobjects as `{result:value}` where required.

The supplied queue manifest and reply remain a public compatibility example: install `queue.example.json` as `queue/extension.json`. `calm hub ext queue list-open --arg namespace=payments --arg limit=2` and MCP `ext_queue_list-open` with those arguments both call `GET /teams/payments/open?limit=2`. `queue.reply.json` remains usable as a block reply and command output.

## Native and remote diagram views remain versioned and bounded.

Native CALM is the default. JSON is a native picker option: both `?tab=json` and `?lens=json` display the selected document locally without a provider call. Preserve version and selection when switching lenses. Keep catalogue and JSON usable if extension discovery or a service fails.

Use the supplied `c4.extension.json`, `c4.notation.json`, `ea-layers.extension.json`, `ea-layers.notation.json` and core notation. When installed, each provider's files are `extension.json` and `notation.json`. Lens contributions use catalogue titles and `?lens=<id>`, declared appliesTo, validated parameters and defaults. Parameters stay bookmarkable and go to the provider with resource context. A compatible third lens is installed by configuration, not a fixed UI list.

Lens ids are unique among enabled extensions and cannot be calm/json. Notations must exist and match the supplied schema at startup. Serve each at `/api/calm/extensions/<extension>/lenses/<lens>/notation`. Render graph replies with Hub-owned shapes, labels, groups, edges, styles, controls, panels and links; no provider browser code. Reject malformed graph replies or undeclared control parameters locally while native CALM/JSON remain available. Graph caps are 500 nodes, 2000 edges and 200 groups.

Reserve lens parameter names `tab`, `lens`, `node`, `extension`, `exact`, `type`, `schema`, `q` and resource-context names. Lens routes are GET, or readOnly POST with hubData. Selection normally marks the current graph without a new projection. Ignore stale replies.

A non-chat hubData route requires read scope, readOnly POST and a namespace path parameter; requesting document also requires resource type/id path parameters. Hub replaces caller bytes with `{hubApi:0,document,conventions,linked}`, including only requested inputs from the selected stored version and signing what it sends. Missing required version is 400; missing resource version 404; generated body overflow 413. Denied read sends no provider request. The declared namespace lists and chat exception are described in guided.md.

For detailed architectures, resolve at most 50 distinct node detail URLs, one level deep, on this Hub and in the selected namespace; accept absolute paths or same-origin URLs and keep permitted child documents in linked keyed by the original URL. Never fetch external/protected child documents. For c4-mapping include the resolved namespace default, with namespace, conventionId, version, inherited and convention, when one exists. Follow at most eight readable on-Hub extends links, stopping at repeats or denied access. Layers requests the document only.

C4 supports context, container, component and deployment projections with scope and mapping; Layers supports layered and application views. Preserve CALM identities on projected groups, nodes and edges. In Layers, a called provider serves the caller; a database is infrastructure, an access arrow points at a data asset regardless of input order, and interactions may have several providers. Layered containment/deployment use Composition/Assignment from the container. Application groups preserve identities and outside connections; independent relationships remain distinguishable and grouped edges retain their original relationship ids.

The Application cooperation view (`view=application`) is application-only. It does not add business or technology nodes to show outside connections. Keep connections only between represented application elements/groups. The Layered view is the place for all three layers.

## Decorators remain inspectable and their history remains intact.

Show current records for the selected version and the selected element's records in Details, without a generic Decorators tab. The old tab redirects and polling visibility rules are in guided.md. Discovery failure must not hide stored data or built-in views.

Match manifest views by type/schema and target version; apply named nodes/relationships. Resolve status, time, key and label pointers relative to data. Newest valid result per element/key wins; a newer hidden result clears only that key. Worst visible status is error, warn, info, ok. Deployment uses start-time: failed/error, rolled-back/warn, completed/ok, other/info. Control evaluation uses evaluated-at and control.unique-id: met/ok, not-met/error, not-applicable/hidden.

REST `/api/calm/namespaces/{namespace}/decorators` and MCP share permissions, 1 MiB UTF-8 limits, string identity/type/schema fields and string-array targets/applies-to. Known schema violations give 400 with at most 20 pointer errors and a remaining count; unknown schema alone is allowed. Preserve arbitrary data. Reject caller-supplied creationDateTime, updateDateTime, supersedes, supersededBy and supersededDateTime at top level.

`calm.decorators.reserved."<type>".writers` reserves a type, none by default. Require an allowed principal for both old and new reserved types. Failed writes leave data/history unchanged. Ordinary update is in place (200). If either type is reserved, append a replacement id (201 and Location over REST), link history outside user data, and reject further replacement of the old id with 409. Current lists omit superseded entries, but GET by old id still works. `GET .../{id}/history` and MCP `getDecoratorHistory` return newest first from any id. REST replacement audits UPDATE then CREATE.

Read timestamps are UTC with milliseconds. Creation sets both creation/update times; in-place update advances only update time. Superseding sets the old superseded time, not its update time, and gives the new entry its own times. Do not invent legacy timestamps. Whole-history deletion requires global_admin; concurrent replacement gives 409 without partial deletion. GitHub mode refuses decorator writes with 501.

## Compatibility of MCP reads

Creation and update timestamps are optional on list summaries only. Full record reads and history still require the original timestamps. For a non-object result, keep the structured `result` wrapper. The text may carry that wrapper or the equivalent JSON value. Both channels must agree. These rules do not require a new formatting or timestamp migration.

## Branding and navigation remain operator settings

Authenticated `GET /api/calm/ui/config` supplies optional branding and navigation; omit unconfigured fields. Branding uses organisationName, applicationName, colour, colourDark, logo.light/logo.dark. Navigation uses layout, showNamespaces, showControlDomains, extensionsHeading and startPage. With no settings use CALM names, logo and colours. Keep the favicon CALM. Invalid settings stop startup naming the setting.

| Setting under calm.ui | Behaviour |
|---|---|
| branding.organisation-name / application-name | Nonblank control-free names, at most 64 UTF-16 units. Header/home show organisation then application; browser title is application · organisation, omitting absent names. Search uses organisation, else application, else CALM Hub |
| branding.colour / colour-dark | Optional #rrggbb. Apply to links, active state, badges and focus; adjust for at least 4.5:1 text contrast. Derive dark from light when omitted |
| branding.logo.light / dark | Local paths read at startup. Dark requires light. Authenticated /api/calm/ui/branding/logo/{light\|dark}; absent variant 404. Config has content-versioned ?v= URLs |
| navigation.layout | menu default, or sidebar; persistent collapsible sidebar from 1024px, drawer below. Remember collapse choice |
| navigation.show-namespaces / show-control-domains | true by default; false hides menu/home sections, not authorised direct links |
| navigation.extensions-heading | Optional nonblank control-free label, at most 40 UTF-16 units. Default Extensions unless both built-in sections are hidden, then no heading |
| navigation.start-page | / default; allow /search, /chat, /namespace/<namespace>, /domain/<domain>, /extensions/<extension>/<screen>. No query/fragment/external or arbitrary paths. Apply only at root entry; unavailable target or config/discovery not loaded within three seconds falls back to home |

Support corresponding environment variables such as CALM_UI_BRANDING_ORGANISATION_NAME and CALM_UI_NAVIGATION_START_PAGE. Preserve the environment pill (name/colour, warning default), optional identity (enabled=false, show-roles=false) and extra items (label and value or absolute HTTP(S) URL). Environment colours are info/success/warning/error/neutral or #rrggbb. Sort displayed roles and omit hidden identity from config. Reserve branding space while loading; before authenticated config the tab title is CALM. Config failure restores defaults. Failed custom images retain configured names, or CALM logo if none. Without a dark image, put the light image on a white plate in dark theme.

Logos accept matching PNG/JPEG/WebP/SVG, at most 262144 bytes and raster dimensions 1–2048 per side. Never fetch a remote logo. At startup reject absent/unsafe assets. SVG must not contain DOCTYPE/entities/processing instructions/scripts/events/foreign HTML/active handlers/xml:base or animation of links/xml:base. Permit only local #fragment references/CSS url(); reject imports, image-set(), src() and CSS escapes. Extensions declare sibling lowercase image file names in logo.light/dark, not paths, with light required. Serve enabled extension logos at authenticated /api/calm/extensions/<id>/logo/<light|dark>; preserve extension name and generated-marker fallback.

Image responses use correct image type, ETag and CSP `default-src 'none'; style-src 'unsafe-inline'; sandbox`. Extension and unversioned branding images are private,no-cache; matching branding versions are private,max-age=31536000,immutable. Support 304. Render authenticated image bytes as images with opaque-origin data: URLs; when CSP blocks them keep text/marker fallbacks. Never run provider browser code, HTML or external image loads.

## Blocks, tables and links preserve place

Group screen menu links and cards by extension order then id, within each by manifest order, subject to guided.md visibility. Keep the first eligible no-placeholder landing card and no-context invocation from home. Its headline uses up to three valid stats from the first stats block, else the first alert if no valid stats; no headline on failure. A card error leaves siblings intact.

Support markdown, keyValue, stats, table, cards, alert and links plus the form/section/wizard/proposal blocks. Wrong hubApi or missing blocks fails the slot; unknown blocks show placeholders beside valid siblings. Isolate malformed known blocks to their contribution with Try again. Ignore raw HTML; Markdown images become alt text and only external HTTP(S) links are actionable. Section ids are unique per reply, retain open state across reload, and nest at most two levels. Closed sections retain child state. Optional reply contents lists sections and opens/scrolls to the chosen one. Heading levels stay relative to the slot/section, capped at h6.

Stats filter an identified table in the same reply by exact cell text (badge uses badge, link uses label). Pressed tiles use aria-pressed; pressing again or a stat without filter.id clears that filter. Missing/duplicate tables must not redirect filtering. Stats numbers describe provider totals, not local matching rows. Combine tile filters with case-insensitive text search (all columns unless search.columns), label Filter rows by default, matching count and Clear filters. Inline rows filter locally.

A table source names a GET readOnly route of the same extension, pageSize 1–100 (20 default). Send slot context, filter, q, page from 1 and pageSize. Debounce typing, ignore stale replies; the provider filters its whole dataset and returns `{hubApi:0,rows,total}` with nonnegative total. Unavailable route says `Table source route unavailable.` Failure keeps filters and says `The rows could not be loaded.` with Try again. Successful non-readOnly actions/forms refresh that extension's slots/source tables; keep filters and previous blocks while loading. Refresh failure says `Could not refresh. This shows the data from before.` No refresh after failed writes.

On screens table ids match `^[a-z][a-z0-9-]{0,63}$`; encode <table>.filter/.q/.page in URL replacing history, omitting defaults. Filter values have at most 100 code points, q 200, page 2–10000; tables/wizard keys share a 12-key budget. Overflow keeps live filters but says `These filters are not kept in the page address.` Restore only encoded state on reload/Back/copied links. Inspector filters are view-local. A full source request line over 4096 characters sends nothing and explains the oversized search/request.

Typed destinations have exactly one href/hub/screen, with label for links. Invalid block links become text. HTTP(S) opens a new tab; URL cap is 2048 code points with a browser-usable host/port. Hub links require namespace,type,id,version and optional element/extension. Segments are nonempty, not dot/dotdot, at most 256 code points, no controls/lone surrogates. Open exact version with exact=1 and optional node/extension. Preserve exact version on lens/tab changes. Plain catalogue URLs may follow timeline current moment.

Screen links name extension/screen, optional namespace-only or resource context, and params. Ordinary param names match `^[A-Za-z][A-Za-z0-9_-]{0,63}$`, exclude context names, max eight and values at most 256 code points. Table/wizard keys have a separate shared 12-key budget. Send only ordinary params/context to the screen route, with combined form-encoded query at most 2048 characters. Only changing ordinary params reloads the screen route. Show context above its heading. Unusable context/params show an error without a request. Search/citation/next links are additionally filtered for readable namespaces before leaving Hub.

Internal navigation retains five Back to <page> return points with full queries in browser history, surviving reload/Back/Forward, not copied URLs. Same-page changes add none; detail links/breadcrumbs retain them. Titles cap at 200 characters. Never keep form inputs/credentials there. Restore per-history-entry selection, distinct even at the same URL; pasted URLs are fresh unless node is explicit. Tab changes/Clear selection clear selection; inspector close/lens changes keep it. Missing resources show Architecture not found and retain return links. Missing elements/extensions leave the diagram visible with a notice naming the id. Missing screens say Extension screen unavailable. and name both ids. Links never confer access.

Resource actions receive namespace/resource/resourceType/resourceId/version/selectedElement where applicable. resource=type/id is never one path segment. Designer tabs/actions receive node or relationship selection; detail panels require a node. Hide unfillable tabs with startup warnings; disable actions waiting for a node. Pin the click-time target through Cancel-focused confirmation and completion; a confirmed call can finish after navigation but cannot be duplicated in flight. Non-GET/DELETE actions send context as JSON. A dropped local document does not dispatch extensions.

Lens badges use CALM ids from graph calm lists, at most 32 each, not names/drawing ids. Deduplicate each decorator per projection element, choose worst visible status, retain containment folding/toggles/legend/details, and report decorated ids not drawn rather than assigning them elsewhere. Selection marks an existing graph without a new projection. Keep CALM/JSON available on lens failure.

## Search remains independent of chat

Load native results and each provider group independently on /search?q=. Each has its own cursor, loading/error/Try again/Show more. Ignore old-query replies, keep successful groups on another failure, show at most 50/provider and displayed count with + when more exist, not a claimed dataset total. Internal links retain Back to search results.

Providers use exclusive readOnly POST without placeholders/hubData, called by authenticated GET /api/calm/extensions/<id>/search/<provider>?q=&cursor=. Generic proxy/MCP give 404; read-only Hub still supports them. Query is nonblank, at most 200 code points, no controls/lone surrogates. Provider receives `{hubApi:0,query,limit:10,cursor?}` and returns 200 JSON `{hubApi:0,results,next?}`, at most ten results. Hub returns `{results,next?}` after filtering.

Copy only unique nonblank id (max 256), title (max 300), optional summary (max 1000), namespace and safe typed destination; lengths count code points, controls forbidden. Drop invalid/duplicate results, omit invalid/blank summaries. Drop results whose own namespace or destination/context namespace is unreadable. Providers must authorise records with no namespace. If a nonempty page filters to empty remove next, but an originally empty page may keep it.

Incoming query/cursor must fit a 3584-byte encoded request line or get 400. Encode each UTF-8 byte outside ASCII alphanumerics, dash, dot, underscore as three bytes. A returned cursor with a lone surrogate or one that cannot fit invalidates the whole page with 502. Non-200/malformed replies give 502, timeouts 504, with local retry; empty results say No results from …. Paging/retrying one provider never restarts the others or chat.

## Chat messages, conversation and streaming remain bounded

A nonempty submitted search starts a fresh conversation even for identical text, alongside independent results. Typing/empty searches do not send. A nonempty search URL may send only in a tab with no conversation or draft since load. Search sends only the query, not earlier conversation or resource data. Answer Show more/less does not request again. Follow-ups retain conversation; citations preserve draft/answer. Back/Forward neither resend nor discard them. A different-query conversation offers Ask <provider>, not an implicit send. A provider change requires explicit submission. Keep page chat only in tab memory; reload/New conversation clears it. Name recipient and warn about provider charges/retention; no user credentials reach the provider.

Use authenticated JSON POST /api/calm/extensions/<id>/chat/<entry>. Provider envelope is `{hubApi:0,conversationId,messageId,messages,context?,hubData?}` only. Ids match `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$`. Ordinary messages are 1–100 oldest-first user/assistant entries with nonblank content up to 16000 UTF-16 units, last user; the opening exception is in guided.md. UI drops oldest excess history and failed assistant replies; stopped partial text can remain. Keep retry message id and ignore superseded attempts. No persisted transcript. Invalid bodies give 400, overflow 413.

Require provider 200 text/event-stream, other 2xx give 502. Pass valid 4xx JSON for UI message/error. Forward event/data only, not id/retry; never reconnect automatically. delta appends text; citation has one safe typed destination and nonblank label at most 200 UTF-16 units, filtered for readable namespaces, maximum 20 displayed. Reject duplicate-key/trailing-content event JSON. done closes successfully; error closes with Retry. Stop retains partial text and closes provider connection; Retry is explicit with same message id. While idle send a comment heartbeat every five seconds. Disconnect, end, timeout and cancellation release backend connection/allocation even when the caller left before the provider replied.

| calm.extensions.http setting | Default |
|---|---:|
| connect-timeout-seconds / request-timeout-seconds | 5 / 10 |
| max-request-bytes / max-response-bytes | 1048576 / 1048576 |
| max-concurrent-calls | 32 |
| max-concurrent-streams | 8, generic/MCP pool |
| max-concurrent-chat-streams | 8, separate chat pool |
| max-concurrent-streams-per-user | 2, each pool per extension |
| stream-idle-timeout-seconds | 30 |
| max-stream-seconds | 300 after provider reply |

Allow per-extension overrides. Values below one stop startup; per-user must not exceed either stream pool. No-auth callers share no-auth allocation. Capacity gives 503, Retry-After:1; connect/request timeout 504. Byte/idle/total-duration expiry terminates streams and releases backend allocation, including unforwarded replies. Do not promise a hard deadline or final event on a downstream socket blocked by a nonreading caller.

Audit signed-in chat as READ of EXTENSION: caller, extension, route, outcome and assertion jti when sent; add shared namespace/resource/version, including denied reads. Never message text. Read-only Hub logs the audit line but writes no audit-store entry. Preserve ordinary write audits for actions/forms; ordinary readOnly calls do not gain write audits.
