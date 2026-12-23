# Hub discovery

## Components and direct calls

The REST API (rest) and the MCP tools (mcp) each call both the list service (lists) and search (search). Lists calls the shared archive metadata service (archive) and storage (store). Archive calls store. Search calls only the projection component (projection), which calls the MongoDB (mongo) and standalone (nitrite) backends directly. Projection never calls archive, and no search result triggers another metadata fetch.

Counts (counts) calls only archive. Explicit reads (read) call archive and store directly. Export (export) calls only lists. The digest endpoint (digest) calls only projection. Scheduled notifications (alerts) call projection and read directly.

Storage uses mongo, nitrite and GitHub (github). GitHub is read-only and is used only by store. These are all the direct calls.

## Public entry points

The public entry points are rest, mcp, counts, read, export, digest and alerts.

## Scheduled notifications

Alerts gets candidates directly from projection. When there is an exact pin, alerts calls read directly for that revision, even if the revision is hidden. Without a pin, alerts excludes archived records regardless of the `includeArchived` flag.

Alerts always uses the recorded owner. If there is no recorded owner, it does not send. This job never uses the MCP switch.

## Archive visibility

Lists and search hide archived records by default through both the REST API and the MCP tools. Each accepts an explicit `includeArchived` override that includes archived records. When archived records are excluded, filtering happens before paging or capping so pages and caps fill only from visible records.

Lists applies paging once in provider order, except that nitrite sorts numeric IDs numerically before paging. Other IDs retain provider order.

Search applies its filtering inside projection using projection’s own headers.

Digest always excludes archived results, even when a request asks for them, and accepts no `includeArchived` override. Counts always omit archived records and accept no override. Export retrieves every page through lists, always excludes archived records regardless of `includeArchived`, and never returns partial results.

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

Digest returns no archived results, so it has no hidden rows to mark.

## Exact and current reads

An exact read always returns the requested revision, even if that revision is hidden.

To select the current revision, read uses the visible history. If every revision is hidden, it falls back to the complete history. In either case, it takes the history in store order and chooses the last release or, if there is none, the last snapshot.

## Storage

Storage preserves opaque identifiers verbatim across mongo, nitrite and github. GitHub has no archive metadata.

## Release note

This first shared release replaces the search index with projection for all callers, adds digest as a public endpoint that always excludes archived results, and adds scheduled notifications through alerts. Alerts gets candidates from projection, uses read for exact pins even when the pinned revision is hidden, and otherwise excludes archived records. It sends only to the recorded owner and never uses the MCP switch.
