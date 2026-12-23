# Hub discovery

The REST API (rest) and the MCP tools (mcp) each call both the list service (lists) and search (search) directly. Lists calls storage (store) and the shared archive metadata service (archive) directly. Counts (counts) also calls both store and archive directly. Explicit reads (read) call store directly, as does archive. Search calls the search index component (index) directly and does not call store. Store calls the MongoDB (mongo) and standalone (nitrite) backends directly. Index also calls both mongo and nitrite directly. These are all the direct calls. The public entry points are rest, mcp, counts and read.

## Archived records

Lists and search hide archived records by default, including when called through MCP. Both accept an explicit includeArchived override. Archive filtering happens before any paging or capping. Lists page once in provider order.

Index filters using its own headers and never calls archive.

Results carry no archive marker on the wire. An inclusive request need not flag archived rows.

Counts always omit archived records.

## Reads and storage

An exact read always returns the requested revision, even if it is hidden. To select the current revision, read uses the entire history in store order, choosing the last release or, if there is none, the last snapshot.

Storage preserves opaque identifiers verbatim.
