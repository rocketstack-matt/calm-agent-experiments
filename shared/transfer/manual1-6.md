# Hub discovery

The REST API (rest) and MCP tools (mcp) each call both the list service (lists) and search (search) directly. Lists and counts (counts) each call both storage (store) and the shared archive metadata service (archive) directly. Explicit reads (read) call both store and archive directly. Archive calls store directly. Search calls the projection component (projection) directly and calls no other component. The digest endpoint (digest) calls projection directly and no other component. Store calls the MongoDB (mongo), standalone (nitrite) and GitHub (github) backends directly. Projection calls the MongoDB (mongo) and standalone (nitrite) backends directly and does not use GitHub. The GitHub backend is read-only, serves store only, and calls no other component. The export entry point (export) calls lists directly and no other component. The scheduled notification entry point (alerts) calls projection and read directly and no other component. These are all the direct calls. The public entry points are rest, mcp, counts, read, export, digest and alerts.

## Archived records

Lists and search hide archived records by default, including through MCP. Both accept an explicit `includeArchived` override. Archive filtering happens before any paging or capping. Lists page once in provider order. Projection filters using its own headers and never calls archive. No search result triggers another metadata fetch.

When archives are requested, REST emits `archived: true` only on hidden namespace summaries, hidden detailed versions (including versions hidden by their parent), and hidden search hits, including controls. REST never emits `archived: false`. Name mappings, domain control and configuration lists, simple versions, and MCP text carry no archive marker; the same archive filtering rules still apply.

Counts always omit archived records.

GitHub has no archive metadata, so records served from GitHub cannot be marked archived.

## Digest

The public digest endpoint always excludes archived results, even when their inclusion is requested.

## Reads and storage

An exact read always returns the requested revision, even if it is hidden. For a current read, use the visible revisions in store order. If every revision is hidden, use the complete history in store order instead. From the selected history, return the last release or, if there is no release, the last snapshot.

Storage preserves opaque identifiers verbatim, including identifiers read from the GitHub backend.

## Export

Export returns every page of a list and never returns partial results. It always excludes archived records and ignores `includeArchived`.

For export with the nitrite provider, sort numeric identifiers numerically before paging. Other identifiers keep provider order. Lists themselves still page once in provider order.

## Scheduled notifications

Alerts gets candidates directly from projection. If there is an exact pin, alerts calls read directly for that revision, even if it is hidden. Without a pin, alerts excludes archived records regardless of `includeArchived`. Alerts never uses the MCP switch.

Always send to the recorded owner. If no owner is recorded, do not send.
