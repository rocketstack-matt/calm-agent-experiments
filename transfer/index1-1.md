# Hub discovery
## Components
- rest [entry]: REST API
- mcp [entry]: MCP tools
- counts [entry]: Counts
- read [entry]: Explicit reads
- lists [part]: List service
- search [part]: Search
- store [part]: Storage
- mongo [part]: MongoDB
- nitrite [part]: Standalone
- archive [part]: Archive metadata service
- index [part]: Search index
## Direct calls
| Caller | Dependency |
| --- | --- |
| rest | lists |
| rest | search |
| mcp | lists |
| mcp | search |
| counts | store |
| read | store |
| lists | store |
| store | mongo |
| store | nitrite |
| lists | archive |
| counts | archive |
| archive | store |
| search | index |
| index | mongo |
| index | nitrite |
## Rules
- R4 [read]: An exact read always returns the requested revision even if hidden. Select the current revision using the entire history in store order, choosing the last release or, if none, the last snapshot.
- R5 [store]: Preserve opaque identifiers verbatim.
- R1 [lists]: All lists, including via rest and mcp, hide archived records by default and accept an explicit includeArchived override. Filter before paging or capping. Page once in provider order. No archive marker on the wire, including on inclusive requests.
- R2 [search]: Search, including via rest and mcp, hides archived records by default and accepts an explicit includeArchived override. Filter before paging or capping. No archive marker on the wire, including on inclusive requests.
- R3 [counts]: Always omit archived records.
- R6 [index]: Filter archived records for search using the index's own headers, never archive.
