## 0 · Initial design
# Hub discovery

The REST API (rest) and the MCP tools (mcp) each call both the list service (lists) and search (search). Counts (counts) and explicit reads (read) each go straight to storage (store), as do lists and search. Storage uses the MongoDB (mongo) and standalone (nitrite) backends. These are all the direct calls. The public entry points are rest, mcp, counts and read.

All lists and search results include archived records, with no archive marker on the wire. Lists page once in provider order. Counts include archives. An exact read always returns the requested revision even if hidden. To select the current revision, read uses the entire history in store order, choosing the last release or, if none, the last snapshot. Storage preserves opaque identifiers verbatim.

## 1 · Discovery team
## 1 · Archive-aware Hub discovery

Lists and search now hide archived records by default through both the REST API and the MCP tools. Both accept an explicit `includeArchived` override. Lists use archive metadata to filter before paging and still page once in provider order. Search delegates archive filtering to `index`, which uses its own headers, never `archive`, and filters before any result cap. Inclusive results do not require an archive marker on the wire. Counts always omit archived records, with no override. This replaces the initial design’s unconditional inclusion of archives in lists, search, and counts.

### Direct dependencies

- The REST API (`rest`) and the MCP tools (`mcp`) each call the list service (`lists`) and search (`search`).
- `lists` and counts (`counts`) each call storage (`store`) and the shared archive metadata service (`archive`).
- `archive` and explicit reads (`read`) each call `store`.
- `search` calls `index` instead of `store`.
- `index` and `store` each call the MongoDB (`mongo`) and standalone (`nitrite`) backends directly.

These are all the direct calls. The public entry points remain `rest`, `mcp`, `counts`, and `read`.

### Unchanged read and storage behavior

An exact read returns the requested revision even if it is hidden. To select the current revision, `read` uses the entire history in `store` order, choosing the last release or, if there is no release, the last snapshot. `store` preserves opaque identifiers verbatim.

## 2 · API team
## 2 · REST archive markers and visible current reads

This note records an approved change. Where it conflicts with earlier notes, this note governs.

### What changes

REST no longer leaves out the archive marker on inclusive responses. When archived records are requested, REST emits `archived: true` only on hidden rows and never emits `archived: false`. This applies to namespace summaries, detailed versions (including versions hidden through inheritance from their parent), and all search hits, including control hits.

Some outputs never carry a marker, but filtering still applies to them: name mappings, domain control and configuration lists, simple versions, and MCP text. Hidden rows are still filtered out of these by default. They simply do not carry `archived`.

Current reads also change. For current reads only, `read` considers visible history first. If every revision in the history is hidden, it falls back to the complete history. Within the chosen history, the existing release preference still applies: the last release wins, and if there is no release, the last snapshot. Exact reads are unchanged and still return the requested revision even when it is hidden.

### Dependencies

`read` now calls `archive` directly, alongside its existing direct call to `store`. No other direct dependencies change.

### What this replaces

This note replaces the earlier rule that inclusive results need no archive marker on the wire, from the initial design and the discovery note. It also replaces the earlier rule that current reads use the entire history in `store` order.

The other earlier decisions still apply. Lists, search, and counts continue to hide archives by default, and counts still have no override. The public entry points remain `rest`, `mcp`, `counts`, and `read`. `store` continues to preserve opaque identifiers verbatim.

## 3 · Storage team
## 3 · Storage team: GitHub backend, export and Nitrite ordering

This note records an approved change. Where it conflicts with earlier notes, this note governs.

### GitHub backend

Add `github`, a read-only storage backend. `store` calls `github` directly, in addition to `mongo` and `nitrite`. This dependency is for `store` only: `index` does not call `github` and continues to call only `mongo` and `nitrite`.

`store` continues to preserve opaque identifiers verbatim, including those from `github`. GitHub has no archive metadata.

### Public export

Add `export` as a public entry point. It calls `lists` only. The public entry points are now `rest`, `mcp`, `counts`, `read` and `export`.

`export` must:

- Export every page of the list results, not just one.
- Never return partial results.
- Always exclude archived records, whatever the include flag says. `includeArchived=true` does not apply to export.

This is an exception to the `includeArchived` override. The REST API and MCP tools keep that override for lists and search.

### Nitrite ordering

`nitrite` sorts numeric IDs numerically **before paging**. Other IDs keep provider order. Sorting does not change the IDs themselves.

This replaces the earlier provider-order paging rule only for numeric IDs in `nitrite`. The approved change does not specify how numeric and non-numeric IDs are ordered relative to each other. It also makes no new rule about the revision history order that `read` uses.

### What stays the same

All other direct dependencies and earlier decisions still apply, including:

- Archive filtering defaults, and `counts` always omitting archived records.
- The REST archive-marker rules and the outputs that never carry a marker.
- Current reads preferring visible history, with fallback to the complete history when every revision is hidden, then choosing the last release or, if none, the last snapshot.
- Exact reads returning the requested revision even when it is hidden.

## 4 · Search branch
## 4 · Search projection and public digest

This note governs where it conflicts with earlier notes. `projection` replaces `index` completely, taking over both backend calls and all search duties. `search` calls only `projection`. The new public digest endpoint (`digest`) calls only `projection` and always excludes archived results, even if `includeArchived=true` is requested.

`projection` uses its own headers, never `archive`, to filter archived results before applying any result cap. No search result triggers an additional metadata fetch, including to determine its REST archive marker.

### Direct dependencies

- The REST API (`rest`) and MCP tools (`mcp`) each call the list service (`lists`) and `search`.
- `lists`, `counts`, and explicit reads (`read`) each call `store` and `archive`.
- `archive` calls `store`.
- `search` and `digest` each call `projection` only.
- `projection` calls the MongoDB (`mongo`) and standalone (`nitrite`) backends only.
- `store` calls `mongo`, `nitrite`, and the read-only GitHub backend (`github`).
- `export` calls `lists` only.

These are all the direct calls. The public entry points are `rest`, `mcp`, `counts`, `read`, `export`, and `digest`.

### Decisions that still apply

- REST and MCP lists and search hide archived records by default and accept `includeArchived`. `lists` uses archive metadata to filter before paging and pages once in provider order, except that `nitrite` sorts numeric IDs numerically before paging. Other IDs retain provider order; the relative order of numeric and non-numeric IDs is unspecified. `counts` always omits archived records and has no override. `export` retrieves every page, never returns partial results, and excludes archives regardless of the include flag.
- When archives are requested, REST emits `archived: true` only on hidden namespace summaries, hidden detailed versions (including versions hidden by inheritance from their parent), and hidden search hits (including control hits). It never emits `archived: false`. Name mappings, domain control and configuration lists, simple versions, and MCP text never carry the marker, but still follow archive filtering.
- Exact reads return the requested revision even if hidden. Current reads use visible history, falling back to the complete history only if every revision is hidden. Within the chosen history, in `store` order, the last release wins or, if there is no release, the last snapshot wins. Nitrite’s paging sort does not change revision history order.
- `store` preserves opaque identifiers verbatim, including those from `github`. Sorting does not alter IDs. GitHub has no archive metadata.
