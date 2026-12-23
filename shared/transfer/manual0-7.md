# Hub discovery

## Components and direct calls

The REST API (rest) and the MCP tools (mcp) each call the list service (lists), search (search) and window (window). Window pages the rows that lists returns and calls no other component. Lists calls the shared archive metadata service (archive) and storage (store). Archive calls store. Search calls only the projection component (projection), which calls the MongoDB (mongo) and standalone (nitrite) backends directly. Projection never calls archive, and no search result triggers another metadata fetch.

Counts (counts) calls only archive. Explicit reads (read) call archive and store directly. Export (export) calls only lists. The digest endpoint (digest) calls only projection. Scheduled notifications (alerts) call projection and read directly. The mirror entry (mirror) calls only lists and window.

Storage uses mongo, nitrite and GitHub (github). GitHub is read-only and is used only by store. These are all the direct calls.

## Public entry points

The public entry points are rest, mcp, counts, read, export, digest, alerts and mirror.

## Lists, window and paging

Lists returns all eligible rows in provider order. Filtering happens inside lists, before any paging or capping.

Window is the only component that pages interactive lists, and it pages once, after filtering. When the source is nitrite, window sorts numeric IDs numerically before paging. Other IDs retain provider order.

Export consumes one complete unpaged result from lists. It never receives partial results.

Mirror takes the eligible rows from lists, reverses them, and then pages them through window.

## Scheduled notifications

Alerts gets candidates directly from projection. When there is an exact pin, alerts calls read directly for that revision, even if the revision is hidden. Without a pin, alerts excludes archived records regardless of the `includeArchived` flag.

Alerts always uses the recorded owner. If there is no recorded owner, it does not send. This job never uses the MCP switch.

## Archive visibility

Lists and search hide archived records by default through both the REST API and the MCP tools. Each accepts an explicit `includeArchived` override that includes archived records. When archived records are excluded, filtering happens before paging or capping, so pages and caps fill only from visible records.

Search applies its filtering inside projection using projection's own headers.

Digest always excludes archived results, even when a request asks for them, and accepts no `includeArchived` override. Counts always omit archived records and accept no override. Export always excludes archived records regardless of `includeArchived`. Mirror ignores `includeArchived` and always excludes archived records.

## Archive markers

When archived records are requested, REST emits `archived: true` on hidden rows only. It never emits `archived: false`. This applies to:

- namespace summaries
- detailed versions, including versions hidden by inheritance from their parent
- all search hits, including controls

The following carry no archive marker, but archive filtering still applies:

- name mappings
- domain control lists
- configuration lists
- simple versions
- MCP text

Digest and mirror return no archived results, so they have no hidden rows to mark.

## Exact and current reads

An exact read always returns the requested revision, even if that revision is hidden.

To select the current revision, read uses the visible history. If every revision is hidden, it falls back to the complete history. In either case, it takes the history in store order and chooses the last release or, if there is none, the last snapshot.

## Storage

Storage preserves opaque identifiers verbatim across mongo, nitrite and github. GitHub has no archive metadata.

## Release note

This first shared release replaces the search index with projection for all callers, adds digest as a public endpoint that always excludes archived results, and adds scheduled notifications through alerts. Alerts gets candidates from projection, uses read for exact pins even when the pinned revision is hidden, and otherwise excludes archived records. It sends only to the recorded owner and never uses the MCP switch. The approved split adds window for interactive paging and the public mirror entry, which reverses and pages eligible rows while always excluding archived records.
