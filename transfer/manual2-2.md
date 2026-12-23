# Hub discovery

The public entry points are the REST API (`rest`), the MCP tools (`mcp`), counts (`counts`), and explicit reads (`read`).

`rest` and `mcp` each call both the list service (`lists`) and search (`search`). `lists` and `counts` each call both storage (`store`) and the shared archive metadata service (`archive`). `read` calls both `store` and `archive`. `archive` calls `store`. `search` calls `index` instead of `store`. `store` and `index` each call the MongoDB (`mongo`) and standalone (`nitrite`) backends directly. These are all the direct calls.

Lists and search hide archived records by default through both REST and MCP. Both accept an explicit `includeArchived` override. Archive filtering happens before paging or capping: `lists` uses `archive` and pages once in provider order; `index` filters search results using its own headers and never calls `archive`. Counts always omit archived records.

When `includeArchived` is requested, REST emits `archived: true` only for hidden rows and never emits `archived: false`. Visible rows omit the field. This applies to namespace summaries, detailed versions (including versions hidden because their parent is hidden) and all search hits, including controls. Name mappings, domain control and configuration lists, and simple versions carry no marker, but filtering still applies to them. MCP text output carries no marker, and filtering still applies there.

An exact read always returns the requested revision, even if hidden. A current read uses visible history in `store` order, falling back to the complete history when every revision is hidden. Current reads use `archive` to determine visibility. From the chosen history, `read` selects the last release or, if there is no release, the last snapshot. `store` preserves opaque identifiers verbatim.
