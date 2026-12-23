# Hub discovery

The public entry points are the REST API (`rest`), the MCP tools (`mcp`), counts (`counts`), and explicit reads (`read`).

`rest` and `mcp` each call both the list service (`lists`) and search (`search`). `lists` and `counts` each call both storage (`store`) and the shared archive metadata service (`archive`). `read` and `archive` each call `store`. `search` calls `index` instead of `store`. `store` and `index` each call the MongoDB (`mongo`) and standalone (`nitrite`) backends directly. These are all the direct calls.

Lists and search hide archived records by default through both REST and MCP. Both accept an explicit `includeArchived` override. Archive filtering happens before paging or capping: `lists` uses `archive` and pages once in provider order; `index` filters search results using its own headers and never calls `archive`. Inclusive results need not carry an archive marker. Counts always omit archived records.

An exact read always returns the requested revision, even if hidden. To select the current revision, `read` uses the entire history in `store` order and chooses the last release or, if there is no release, the last snapshot. `store` preserves opaque identifiers verbatim.
