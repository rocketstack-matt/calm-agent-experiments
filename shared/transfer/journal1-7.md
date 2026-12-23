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

## 2 · API team
## 2 · API team · Mark archived REST results and prefer visible history

This note builds on notes 0 and 1 and wins where they differ.

### Discovery and archive markers

`lists` and `search` still hide archived records by default, through both `rest` and `mcp`. Both accept an explicit `includeArchived` override. Filtering happens before paging or capping; `lists` still pages once in provider order. `counts` always omits archived records.

This replaces the no-marker rule for the following REST results: when `includeArchived` is requested, emit `archived: true` on hidden namespace summaries, hidden detailed versions (including versions hidden by their parent), and all hidden search hits, including controls. Omit the field on visible rows; never emit `archived: false`.

Do not emit a marker on name mappings, domain control lists, configuration lists, simple versions, or MCP text. The existing filtering and override rules still apply to these exceptions.

### Reads and storage

An exact `read` still returns the requested revision even if hidden. For current reads only, use visible history in `store` order. If every revision is hidden, fall back to the complete history in `store` order. In the selected history, choose the last release or, if there is no release, the last snapshot. This replaces the rule that current reads always use the complete history.

`store` still preserves opaque identifiers verbatim.

### Components and direct calls

`read` now calls the shared archive metadata service (`archive`) directly, alongside `store`. The complete set of direct calls is:

- `rest` → `lists`, `search`
- `mcp` → `lists`, `search`
- `lists` → `store`, `archive`
- `search` → `index`
- `counts` → `store`, `archive`
- `read` → `store`, `archive`
- `archive` → `store`
- `index` → `mongo`, `nitrite`
- `store` → `mongo`, `nitrite`

`index` still filters using its own headers and never calls `archive`. The backends remain MongoDB (`mongo`) and standalone (`nitrite`). The public entry points remain `rest`, `mcp`, `counts`, and `read`.

## 3 · Storage team
## 3 · Storage team · Add read-only GitHub backend and export entry

This note builds on notes 0 to 2 and wins where they differ. Earlier notes stay in place.

### GitHub backend

A new backend, `github`, is added for `store` only. It is read-only. Opaque identifiers stay unchanged, and `store` preserves them verbatim as before. GitHub has no archive metadata, so records from `github` carry none. `archive` is not consulted for them and no archive marker is emitted for them.

`store` now calls three backends: MongoDB (`mongo`), standalone (`nitrite`), and GitHub (`github`).

### Export entry

A new public entry point, `export`, is added. It calls `lists` only. It does not call `store`, `archive`, or any other component directly.

`export` returns every page, never partial results. It always excludes archived records, regardless of any include flag, so it does not honour `includeArchived`.

### Ordering in Nitrite

This replaces provider order for numeric identifiers in the `nitrite` backend. Nitrite sorts numeric identifiers numerically before paging. Other identifiers keep provider order. Paging still happens once, after sorting.

### Complete direct calls

- `rest` → `lists`, `search`
- `mcp` → `lists`, `search`
- `export` → `lists`
- `lists` → `store`, `archive`
- `search` → `index`
- `counts` → `store`, `archive`
- `read` → `store`, `archive`
- `archive` → `store`
- `index` → `mongo`, `nitrite`
- `store` → `mongo`, `nitrite`, `github`

`index` still filters using its own headers and never calls `archive`. The public entry points are now `rest`, `mcp`, `counts`, `read`, and `export`.

## 6 · Release team
## 5 · Release · Search projection, digest and scheduled alerts

This release publishes the Search and Subscriptions branch changes together, on the shared base of notes 0 to 3. It builds on those notes and wins where they differ. All other rules and exceptions in earlier notes remain in force.

### `projection` replaces `index`

`index` is retired completely. Its replacement, `projection`, takes over all of its duties, including both backend calls to MongoDB (`mongo`) and standalone (`nitrite`). Every earlier assignment of duties to `index` now belongs to `projection`, and every caller of `index` uses `projection` instead. This applies to `search` and `alerts`.

`projection` filters using its own headers and never calls `archive`. No search or alert result may trigger another metadata fetch, so archive filtering and marking must not add per-result lookups.

### Search

`search` now routes solely through `projection`. It no longer calls `index`, and earlier statements that it did are replaced.

Search behaviour is otherwise unchanged:

- Archived hits are hidden by default, through both `rest` and `mcp`.
- An explicit `includeArchived` override includes them.
- Filtering happens before any paging or capping.
- When `includeArchived` is requested, REST emits `archived: true` on all hidden search hits, including controls. Visible hits omit the field, and `archived: false` is never emitted.
- MCP text carries no archive marker.

### `digest`

`digest` is a new public entry point. It calls `projection` directly, not through `search`. It always excludes archived results, even when inclusion is requested.

### Scheduled alerts

`alerts` is a new public entry point for scheduled notifications. It calls `projection` and `read` directly.

- Without a pin, `alerts` takes candidates from `projection`, which replaces the earlier `index` source. It always excludes archived records, regardless of `includeArchived`.
- With a pin, `alerts` calls `read` directly for the exact pinned revision, even if it is hidden. The current-revision selection rules do not apply to a pin.
- Always use the recorded owner as the recipient. If no owner is recorded, do not send.
- Never use the MCP switch for scheduled notifications.

### Resulting direct calls

- rest → lists, search
- mcp → lists, search
- export → lists
- digest → projection
- alerts → projection, read
- lists → store, archive
- search → projection
- counts → store, archive
- read → store, archive
- archive → store
- projection → mongo, nitrite
- store → mongo, nitrite, github

The public entry points are now rest, mcp, counts, read, export, digest and alerts.

### Unchanged

Discovery, archive marker, count, read, export, ordering and storage rules from notes 0 to 3 still apply, including the read-only `github` backend of `store` only.

## 7 · Consumer team
## 7 · Consumer team · Move list paging to `window` and add `mirror`

This note builds on all earlier notes, including the Release team note (collection entry 6, headed 5), and wins where they differ.

### `lists` and `window`

Paging is split out of `lists` into a new component, `window`.

- `lists` now returns **all eligible rows, unpaged**, in provider order. This replaces every earlier rule that `lists` pages.
- `rest` and `mcp` call `window` directly. Both still call `lists` and `search`.
- Only `window` pages interactive lists. It pages once, after filtering.

Eligibility is unchanged. Archived records are hidden by default, and an explicit `includeArchived` override includes them. Existing REST archive markers and their exceptions still apply. MCP text still has no marker.

The Nitrite ordering exception still applies: the `nitrite` backend sorts numeric identifiers numerically before any paging, and other identifiers keep provider order.

### `export`

`export` now consumes one complete, unpaged result from `lists`. This replaces its earlier retrieval of every page. It still calls only `lists`.

It still returns the complete result, never a partial one. It always excludes archived records and does not honour `includeArchived`.

### New public entry: `mirror`

`mirror` is a new public entry point that calls `lists` and `window` directly.

- It ignores `includeArchived` and always excludes archived records.
- It reverses the eligible rows **before** `window` pages them. The order being reversed is the one `lists` returns, including the Nitrite ordering above.

### Complete direct calls

- `rest` → `lists`, `search`, `window`
- `mcp` → `lists`, `search`, `window`
- `mirror` → `lists`, `window`
- `export` → `lists`
- `digest` → `projection`
- `alerts` → `projection`, `read`
- `lists` → `store`, `archive`
- `search` → `projection`
- `counts` → `store`, `archive`
- `read` → `store`, `archive`
- `archive` → `store`
- `projection` → `mongo`, `nitrite`
- `store` → `mongo`, `nitrite`, `github`

`window` has no direct dependencies.

The public entry points are now `rest`, `mcp`, `counts`, `read`, `export`, `digest`, `alerts` and `mirror`.

Nothing else changes. All other earlier rules and exceptions remain in force.
