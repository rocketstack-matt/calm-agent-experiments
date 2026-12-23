## 0 · Initial design
# Hub discovery

The REST API (rest) and the MCP tools (mcp) each call both the list service (lists) and search (search). Counts (counts) and explicit reads (read) each go straight to storage (store), as do lists and search. Storage uses the MongoDB (mongo) and standalone (nitrite) backends. These are all the direct calls. The public entry points are rest, mcp, counts and read.

All lists and search results include archived records, with no archive marker on the wire. Lists page once in provider order. Counts include archives. An exact read always returns the requested revision even if hidden. To select the current revision, read uses the entire history in store order, choosing the last release or, if none, the last snapshot. Storage preserves opaque identifiers verbatim.

## 1 · Discovery team
## 1 · Hide archived records by default

This note records the Discovery team's approved change. It builds on note 0 (Hub discovery) and wins where they differ.

### Lists and search

Lists (`lists`) and search (`search`) now hide archived records by default, including when called through MCP (`mcp`). Both accept an explicit `includeArchived` override to include them. This replaces the rule that all list and search results include archived records.

Filtering happens before any paging or capping. Lists still page once, in provider order. There is still no archive marker on the wire, and an inclusive request need not flag archived rows.

### Counts

Counts (`counts`) now always omit archived records. This replaces the rule that counts include archives.

### Components and direct calls

Two components are new:

- **`archive`** is the shared archive metadata service. `lists` and `counts` call it directly, and it calls `store`.
- **`index`** serves search. It calls the MongoDB (`mongo`) and standalone (`nitrite`) backends directly. It filters using its own headers and never calls `archive`.

`search` now calls `index` **instead of** `store`.

The complete set of direct calls is now:

- `rest` → `lists`, `search`
- `mcp` → `lists`, `search`
- `lists` → `store`, `archive`
- `search` → `index`
- `counts` → `store`, `archive`
- `read` → `store`
- `archive` → `store`
- `index` → `mongo`, `nitrite`
- `store` → `mongo`, `nitrite`

The public entry points remain `rest`, `mcp`, `counts` and `read`.

### Unchanged read and storage rules

The new archive filtering does not apply to `read`:

- An exact read always returns the requested revision, even if it is hidden.
- To select the current revision, `read` uses the entire history in store order, including archived records. It chooses the last release or, if there is none, the last snapshot.

Storage still preserves opaque identifiers verbatim.
