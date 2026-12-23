# Hub discovery

## Components and calls

The public entry points are the REST API (`rest`), MCP tools (`mcp`), counts (`counts`), explicit reads (`read`), export (`export`), the digest endpoint (`digest`), the scheduled notification entry point (`alerts`) and mirror (`mirror`).

These are all the direct calls:

- `rest` calls the list service (`lists`), search (`search`) and `window`.
- `mcp` calls `lists`, `search` and `window`.
- `mirror` calls `lists` and `window`.
- `export` calls `lists` only.
- `lists` calls storage (`store`) and the shared archive metadata service (`archive`).
- `counts` calls `store` and `archive`.
- `read` calls `store` and `archive`.
- `archive` calls `store`.
- `search` calls the projection component (`projection`) only.
- `digest` calls `projection` only.
- `alerts` calls `projection` and `read` only.
- `store` calls the MongoDB (`mongo`), standalone (`nitrite`) and GitHub (`github`) backends.
- `projection` calls `mongo` and `nitrite`. It does not use `github`.

`window` calls no other component. The `github` backend is read-only, serves `store` only and calls no other component.

## Listing and paging

`lists` returns all eligible rows, unpaged, in provider order. For interactive lists requested through `rest` or `mcp`, only `window` pages them, once, after filtering.

## Archived records

`lists` and `search` hide archived records by default, including through `mcp`. Both accept an explicit `includeArchived` override. Archive filtering happens before any paging or capping. `projection` filters using its own headers and never calls `archive`. No search result triggers another metadata fetch.

When archives are requested, `rest` emits `archived: true` only on hidden namespace summaries, hidden detailed versions (including versions hidden by their parent) and hidden search hits, including controls. `rest` never emits `archived: false`. Name mappings, domain control and configuration lists, simple versions and MCP text carry no archive marker; the same archive filtering rules still apply.

`counts` always omits archived records.

GitHub has no archive metadata, so records served from GitHub cannot be marked archived.

## Mirror

`mirror` ignores `includeArchived` and always excludes archived records. It takes the eligible rows from `lists`, reverses them, and then pages them through `window`.

## Digest

`digest` always excludes archived results, even when their inclusion is requested.

## Reads and storage

An exact read always returns the requested revision, even if it is hidden. For a current read, use the visible revisions in store order. If every revision is hidden, use the complete history in store order instead. From the selected history, return the last release or, if there is no release, the last snapshot.

`store` preserves opaque identifiers verbatim, including identifiers read from the `github` backend.

## Export

`export` consumes one complete, unpaged result from `lists`. It includes every eligible row and never returns partial results. It always excludes archived records and ignores `includeArchived`.

For export with the `nitrite` provider, sort numeric identifiers numerically across the complete result. Other identifiers keep provider order. This sorting applies to `export` only.

## Scheduled notifications

`alerts` gets candidates directly from `projection`. If there is an exact pin, `alerts` calls `read` directly for that revision, even if it is hidden. Without a pin, `alerts` excludes archived records regardless of `includeArchived`. `alerts` never uses the MCP switch.

Always send to the recorded owner. If no owner is recorded, do not send.
