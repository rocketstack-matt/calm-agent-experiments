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
| read | archive |
## Rules
- R5 [store]: Preserve opaque identifiers verbatim.
- R8 [counts]: Always omit archived records. Determine archive state via archive.
- R9 [index]: Filter archived records using its own headers. Never call archive.
- R4 [read]: An exact (direct) read always returns the requested revision even if hidden. For current reads only, determine hidden state via archive and select from the visible history in store order, falling back to the complete history when everything is hidden. In the selected history, choose the last release or, if none, the last snapshot.
- R6 [lists]: Hide archived records by default. includeArchived=true includes them. Determine archive state via archive. Filter before paging or capping. Page once in provider order. When includeArchived=true, REST must emit archived:true only on hidden rows (never archived:false) in namespace summaries and detailed versions, including versions hidden by inheritance from their parent. No archive marker on name mappings, domain control lists, configuration lists, simple versions or MCP text; filtering still applies to these.
- R7 [search]: Hide archived records by default, including MCP. includeArchived=true includes them. Filter before paging or capping. When includeArchived=true, REST must emit archived:true only on hidden hits (never archived:false), for all search hits, including controls. No archive marker in MCP text.
