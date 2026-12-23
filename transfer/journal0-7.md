## 0 · Initial design
# Hub discovery

The REST API (rest) and the MCP tools (mcp) each call both the list service (lists) and search (search). Counts (counts) and explicit reads (read) each go straight to storage (store), as do lists and search. Storage uses the MongoDB (mongo) and standalone (nitrite) backends. These are all the direct calls. The public entry points are rest, mcp, counts and read.

All lists and search results include archived records, with no archive marker on the wire. Lists page once in provider order. Counts include archives. An exact read always returns the requested revision even if hidden. To select the current revision, read uses the entire history in store order, choosing the last release or, if none, the last snapshot. Storage preserves opaque identifiers verbatim.

## 1 · Discovery team
# Archive visibility and search index change

This note records a change to Hub discovery. It replaces the earlier statements that lists, search and counts include archived records. Where this note and an earlier note disagree, this note governs.

## What changes

Lists and search now hide archived records by default. This applies to requests that arrive through the REST API and through MCP. Both lists and search accept an explicit `includeArchived` override, which returns archived records when set. Archived records are filtered out before paging or capping, so a page is always full of visible records where enough exist.

Counts always omit archived records. Counts have no override.

A new shared component, `archive`, holds archive metadata. `lists` and `counts` call `archive` directly. `archive` calls `store`.

`search` no longer calls `store`. It delegates to a new component, `index`, which calls `mongo` and `nitrite` directly. `index` applies its own filtering from its own headers and never calls `archive`. An inclusive request does not need to flag archived rows.

## What stays the same

The public entry points are still `rest`, `mcp`, `counts` and `read`. `rest` and `mcp` still call `lists` and `search`.

`read` is unchanged. An exact read still returns the requested revision even if it is hidden. Selecting the current revision still uses the full history in store order, choosing the last release or, if there is none, the last snapshot. `read` still calls `store` directly.

Lists still page in provider order. Storage still preserves opaque identifiers verbatim.

## What it replaces

The earlier statement that all lists and search results include archived records is replaced by default hiding with an explicit `includeArchived` override.

The earlier statement that counts include archives is replaced by counts that always omit archived records.

The earlier direct dependencies from `lists` and `counts` to `store` are replaced by calls through `archive`. The earlier direct dependency from `search` to `store` is replaced by a call to `index`.

## 2 · API team
## 2 · API team: archive markers and current reads

This note records an approved change to Hub discovery. Where it disagrees with an earlier note, this note governs.

### REST archive markers

The no-marker optimisation is retired. When archived records are requested with `includeArchived`, `rest` must emit `archived:true` on hidden rows only. It must never emit `archived:false`.

This applies to:

- namespace summaries
- detailed versions, including versions hidden by inheritance from their parent
- all search hits, including controls

These responses carry no archive marker, although archive filtering still applies to them:

- name mappings
- domain control lists
- domain configuration lists
- simple versions
- MCP text from `mcp`

This replaces the initial statement that there is no archive marker on the wire, and the discovery team's statement that an inclusive request does not need to flag archived rows.

### Current and exact reads

For current reads only, `read` selects from the visible history. If every revision is hidden, it falls back to the complete history. Within whichever history is used, the existing preference still applies in store order: the last release or, if there is none, the last snapshot. A visible snapshot therefore wins over a hidden release.

An exact read still returns the requested revision, even if it is hidden.

This replaces the earlier rule that current selection always uses the full history, and the statement that `read` is unchanged.

### Dependencies

`read` now calls `archive` directly, in addition to calling `store` directly. No other direct dependency changes. The complete set is now:

- `rest` calls `lists` and `search`.
- `mcp` calls `lists` and `search`.
- `lists` calls `archive`.
- `counts` calls `archive`.
- `read` calls `archive` and `store`.
- `archive` calls `store`.
- `search` calls `index`.
- `index` calls `mongo` and `nitrite`.
- `store` uses the `mongo` and `nitrite` backends.

`index` still filters from its own headers and never calls `archive`.

### Still applicable

The public entry points remain `rest`, `mcp`, `counts` and `read`. Lists and search still hide archived records by default, accept `includeArchived`, and filter before paging or capping, so pages are full of visible records where enough exist. Lists still page once in provider order. Counts always omit archived records and have no override. Storage still preserves opaque identifiers verbatim.

## 3 · Storage team
## 3 · Storage team: GitHub backend, export and paging order

This note records the approved storage change. Where it disagrees with an earlier note, this note governs.

### What changes

- **Storage:** `github` is a read-only backend used only by `store`. It has no archive metadata. `store` still preserves opaque identifiers verbatim.
- **Export:** `export` is a public entry point that calls only `lists`. It retrieves every page and never returns partial results. Export always excludes archived records, regardless of `includeArchived`.
- **Paging order:** `nitrite` sorts numeric IDs numerically before paging. Other IDs retain provider order. This replaces the provider-order rule for numeric IDs in `nitrite` only. `lists` still returns one page per call; `export` retrieves all pages through `lists`.

### Public entry points and direct dependencies

The public entry points are `rest`, `mcp`, `counts`, `read` and `export`. The complete set of direct dependencies is:

- `rest` and `mcp` each call `lists` and `search`.
- `export` calls `lists` only.
- `lists` and `counts` each call `archive`.
- `read` calls `archive` and `store`.
- `archive` calls `store`.
- `search` calls `index`.
- `index` calls `mongo` and `nitrite` directly. It filters using its own headers and never calls `archive`.
- `store` uses `mongo`, `nitrite` and `github`.

### Still applicable

Through `rest` and `mcp`, `lists` and `search` hide archived records by default and accept `includeArchived` to include them. Filtering happens before paging or capping, so pages are full where enough visible records exist. `counts` always excludes archived records and has no override.

When `includeArchived` is set, `rest` emits `archived:true` only on hidden rows in namespace summaries, detailed versions (including versions hidden by inheritance from their parent), and all search hits, including controls. It never emits `archived:false`. Name mappings, domain control lists, domain configuration lists, simple versions and `mcp` text carry no archive marker; archive filtering still applies.

An exact `read` returns the requested revision even if hidden. A current `read` selects from visible history, falling back to the complete history only if every revision is hidden. In the selected history, it chooses the last release in store order or, if there is no release, the last snapshot. A visible snapshot therefore takes precedence over a hidden release.

## 6 · Release team
## 4 · Release team: Search projection, digest and scheduled alerts

This release combines the Search and Subscriptions changes. Where it conflicts with an earlier note, this note governs.

### What changes

- **Search:** `index` is retired completely. Every caller uses `projection` instead: `search` calls only `projection`, and `alerts` obtains candidates directly from `projection`, not through `search` or `lists`. `projection` filters using its own headers and never calls `archive`. No search result may trigger another metadata fetch; any archive state needed for search output must come from what `projection` already returns.
- **Digest:** `digest` calls only `projection`. It always excludes archived results, even if requested, and has no `includeArchived` override.
- **Scheduled alerts:** `alerts` always uses the recorded owner. If none is recorded, it sends nothing, with or without a pin. For an exact pin, `alerts` calls `read` directly and uses the requested revision even if hidden. Without a pin, it always excludes archived records, regardless of `includeArchived`, and must not substitute a current `read`, which can fall back to hidden history. The job never uses the MCP switch.

### Public entry points and direct dependencies

The public entry points are `rest`, `mcp`, `counts`, `read`, `export`, `digest` and `alerts`. The following is the complete set of direct dependencies, replacing the earlier lists:

- `rest` and `mcp` each call `lists` and `search`.
- `export` calls only `lists`.
- `digest` calls only `projection`.
- `alerts` calls `projection` and `read`.
- `lists` and `counts` each call `archive`.
- `read` calls `archive` and `store`.
- `archive` calls `store`.
- `search` calls only `projection`.
- `projection` calls `mongo` and `nitrite` directly.
- `store` uses the `mongo`, `nitrite` and `github` backends.

### Still applicable

- **Visibility and paging:** Through `rest` and `mcp`, `lists` and `search` hide archived records by default and accept `includeArchived` to include them. Filtering happens before paging or capping, so pages are full where enough eligible records exist. `lists` returns one page per call in provider order, except that `nitrite` sorts numeric IDs numerically before paging; other IDs retain provider order. `counts` always excludes archived records and has no override. `export` retrieves every page through `lists`, never returns partial results and always excludes archived records, regardless of `includeArchived`.
- **Archive markers:** When `includeArchived` is set, `rest` emits `archived:true` only on hidden rows in namespace summaries, detailed versions (including versions hidden by inheritance from their parent) and all search hits, including controls. It never emits `archived:false`. Name mappings, domain control lists, domain configuration lists, simple versions and `mcp` text carry no archive marker; archive filtering still applies.
- **Reads:** An exact `read` returns the requested revision even if hidden. A current `read` selects from visible history, falling back to the complete history only if every revision is hidden. In the selected history, it chooses the last release in store order or, if there is no release, the last snapshot. A visible snapshot therefore takes precedence over a hidden release.
- **Storage:** `store` preserves opaque identifiers verbatim. `github` is read-only, has no archive metadata and is used only by `store`.

## 7 · Consumer team
## 7 · Consumer team: window paging and mirror entry

This note records an approved change to Hub discovery. Where it disagrees with an earlier note, this note governs.

### What changes

- **Window:** `window` is a new component that performs paging for interactive lists. `rest` and `mcp` call `window` directly, after `lists` has filtered the rows. `window` pages once, after filtering, and does not change the filtering rules.
- **Lists:** `lists` returns all eligible rows in provider order rather than one page per call. Archive filtering, the `includeArchived` override and the call to `archive` are unchanged. The nitrite numeric-ID ordering rule still applies, and `window` pages the rows after it.
- **Export:** `export` consumes one complete, unpaged result from `lists`. It keeps its existing guarantees: it never returns partial results, always excludes archived records and ignores `includeArchived`.
- **Mirror:** `mirror` is a new public entry point. It calls `lists` and `window` directly. It ignores the `includeArchived` override, always excludes archived records, reverses the eligible rows before paging, and then pages them through `window`.

### What it replaces

- The statement that `lists` returns one page per call is replaced. `lists` now returns all eligible rows, and `window` performs paging.
- The statement that `export` retrieves every page through `lists` is replaced. `export` now receives one complete result from `lists`.
- The earlier direct dependencies of `rest` and `mcp` on `lists` and `search` are extended. Each now also calls `window`.
- The public entry point list gains `mirror`.

### Dependencies

- `rest` calls `lists`, `search` and `window`.
- `mcp` calls `lists`, `search` and `window`.
- `mirror` calls `lists` and `window`.
- `export` calls `lists` only.
- `lists` and `counts` each call `archive`.
- `search` calls only `projection`.
- `digest` calls only `projection`.
- `alerts` calls `projection` and `read`.
- `read` calls `archive` and `store`.
- `archive` calls `store`.
- `projection` calls `mongo` and `nitrite` directly.
- `store` uses the `mongo`, `nitrite` and `github` backends.

### Still applicable

Search, counts, reads, digest, alerts, archive markers and storage rules are unchanged. `search` still hides archived records by default and accepts `includeArchived`, and it still filters before capping. `counts` still always excludes archived records. Exact and current reads follow the existing rules. Storage still preserves opaque identifiers verbatim.
