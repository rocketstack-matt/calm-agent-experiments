# Hub discovery

The public entry points are the REST API (`rest`), the MCP tools (`mcp`), counts (`counts`), explicit reads (`read`), export (`export`), the digest endpoint (`digest`), scheduled notifications (`alerts`), and mirror (`mirror`).

## Direct dependencies

`rest` and `mcp` each call the list service (`lists`), `search`, and the paging component (`window`). `mirror` calls `lists` and `window`. `export` calls only `lists`. `lists`, `counts`, and `read` each call storage (`store`) and the shared archive metadata service (`archive`). `archive` calls `store`. `search` calls only `projection`. `digest` calls `projection` directly. `alerts` calls `projection` directly for candidates and `read` directly for exact pins. `store` and `projection` each call the MongoDB (`mongo`) and standalone Nitrite (`nitrite`) backends directly. `store` also calls the GitHub backend (`github`) directly. These are all the direct calls.

## Storage

`github` is a read-only backend for `store` only. It has no archive metadata.

`store` preserves opaque identifiers verbatim, including GitHub identifiers.

`nitrite` sorts numeric IDs numerically before paging. Other IDs keep provider order.

## Lists, search, and counts

Lists and search hide archived records by default through both REST and MCP. Both accept an explicit `includeArchived` override. Archive filtering happens before paging or capping. `lists` uses `archive` and returns all eligible rows unpaged in provider order, including Nitrite's numeric ordering for numeric IDs. Only `window` pages interactive lists, once, after filtering. REST and MCP page the rows in the order returned by `lists`.

`projection` filters search results using its own headers and never calls `archive`. No search result triggers another metadata fetch. Counts always omit archived records.

When `includeArchived` is requested, REST emits `archived: true` only for hidden rows and never emits `archived: false`. Visible rows omit the field. This applies to namespace summaries, detailed versions (including versions hidden because their parent is hidden), and all search hits, including controls. Name mappings, domain control and configuration lists, and simple versions carry no marker, but filtering still applies to them. MCP text output carries no marker, and filtering still applies there.

## Mirror

`mirror` ignores `includeArchived` and always excludes archived records. It obtains the eligible rows from `lists`, reverses their order, and passes them to `window` for paging.

## Digest

`digest` always excludes archived results, even when `includeArchived` is requested.

## Export

`export` consumes one complete, unpaged result from `lists`. It never returns partial results and always excludes archived records, regardless of the `includeArchived` flag.

## Explicit and current reads

An exact read always returns the requested revision, even if hidden. A current read uses visible history in `store` order, falling back to the complete history when every revision is hidden. Current reads use `archive` to determine visibility. From the chosen history, `read` selects the last release or, if there is no release, the last snapshot.

## Subscriptions

`alerts` is the entry point for scheduled notifications. It does not go through `rest` or `mcp`, and it never uses the MCP `includeArchived` switch.

For candidates without a pin, `alerts` calls `projection` directly and excludes archived records regardless of any include flag. For an exact pin, `alerts` calls `read` directly and uses the requested revision even if it is hidden.

Each notification is sent to the recorded owner of the item. If no owner is recorded, nothing is sent.
