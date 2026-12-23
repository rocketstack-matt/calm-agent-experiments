## 0 · Initial design
# Hub discovery

The REST API (rest) and the MCP tools (mcp) each call both the list service (lists) and search (search). Counts (counts) and explicit reads (read) each go straight to storage (store), as do lists and search. Storage uses the MongoDB (mongo) and standalone (nitrite) backends. These are all the direct calls. The public entry points are rest, mcp, counts and read.

All lists and search results include archived records, with no archive marker on the wire. Lists page once in provider order. Counts include archives. An exact read always returns the requested revision even if hidden. To select the current revision, read uses the entire history in store order, choosing the last release or, if none, the last snapshot. Storage preserves opaque identifiers verbatim.
