# Hub discovery

The REST API (rest) and MCP tools (mcp) each call both the list service (lists) and search (search) directly. Lists and counts (counts) each call both storage (store) and the shared archive metadata service (archive) directly. Explicit reads (read) call both store and archive directly. Archive calls store directly. Search calls the search index component (index) directly and does not call store. Store and index each call both the MongoDB (mongo) and standalone (nitrite) backends directly. These are all the direct calls. The public entry points are rest, mcp, counts and read.

## Archived records

Lists and search hide archived records by default, including through MCP. Both accept an explicit `includeArchived` override. Archive filtering happens before any paging or capping. Lists page once in provider order. Index filters using its own headers and never calls archive.

When archives are requested, REST emits `archived: true` only on hidden namespace summaries, hidden detailed versions (including versions hidden by their parent), and hidden search hits, including controls. REST never emits `archived: false`. Name mappings, domain control and configuration lists, simple versions, and MCP text carry no archive marker; the same archive filtering rules still apply.

Counts always omit archived records.

## Reads and storage

An exact read always returns the requested revision, even if it is hidden. For a current read, use the visible revisions in store order. If every revision is hidden, use the complete history in store order instead. From the selected history, return the last release or, if there is no release, the last snapshot.

Storage preserves opaque identifiers verbatim.
