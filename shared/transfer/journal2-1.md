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
