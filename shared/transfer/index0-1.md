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
- R6 [lists]: Hide archived records by default. includeArchived=true includes them. Determine archive state via archive. Filter before paging or capping. No archive marker on the wire. Page once in provider order.
- R7 [search]: Hide archived records by default, including MCP. includeArchived=true includes them. Filter before paging or capping. No archive marker on the wire.
- R8 [counts]: Always omit archived records. Determine archive state via archive.
- R9 [index]: Filter archived records using its own headers. Never call archive.
