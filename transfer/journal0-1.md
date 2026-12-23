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
