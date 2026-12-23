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
- github [part]: GitHub
- export [entry]: Public export
- alerts [entry]: Scheduled notifications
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
| store | github |
| export | lists |
| alerts | index |
| alerts | read |
## Rules
- R5 [store]: Preserve opaque identifiers verbatim.
- R3 [counts]: Always omit archived records.
- R6 [index]: Filter archived records for search using the index's own headers, never archive.
- R4 [read]: An exact read always returns the requested revision even if hidden. For current reads only, use archive to select from visible history, falling back to the complete history when every revision is hidden. In the selected history, choose the last release in store order or, if there is no release, the last snapshot in store order.
- R2 [search]: Search, including via rest and mcp, hides archived records by default and accepts an explicit includeArchived override. Filter before paging or capping.
- R7 [rest]: When includeArchived is explicitly requested, emit archived:true only on hidden namespace summaries, hidden detailed versions (including versions hidden by their parent), and hidden search hits, including controls. Never emit archived:false. Omit the marker on all other outputs, including name mappings, domain control and configuration lists, simple versions, and MCP text. Marker exceptions do not change archive filtering.
- R1 [lists]: All lists, including via rest and mcp, hide archived records by default and accept an explicit includeArchived override. Filter before paging or capping. Page once in provider order, after any R8 sort.
- R8 [nitrite]: Sort numeric IDs numerically before paging; keep provider order for other IDs.
- R9 [export]: Export every page through lists, never partial results; always exclude archived records, ignoring the include flag.
- R10 [github]: Read-only store backend with no archive metadata; never write or archive through it.
- R11 [alerts]: Use index directly for candidates. With a pin, use read directly for the exact pinned revision, even if hidden. Without a pin, exclude archived records regardless of the include flag. Always use the recorded owner; if no owner is recorded, do not send. Never use the MCP switch for scheduled notifications.
