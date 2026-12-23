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
- archive [part]: Shared archive metadata service
- index [part]: Search index
- export [entry]: Export
- github [part]: GitHub read-only backend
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
| export | lists |
| store | github |
| alerts | index |
| alerts | read |
## Rules
- R5 [store]: Preserve opaque identifiers verbatim.
- R3 [counts]: Use archive metadata to always omit archived records.
- R6 [index]: Filter archived records using the index's own headers, never archive.
- R7 [rest]: When archives are requested, emit archived:true only on hidden rows, never false, for namespace summaries, detailed versions (including inherited hiding from the parent) and all search hits, including controls. No marker on name mappings, domain control and configuration lists, or simple versions.
- R9 [search]: For REST and MCP, hide archived records by default and accept an explicit includeArchived override. Have index apply archive filtering before paging or capping. MCP text emits no archive marker.
- R10 [read]: An exact read always returns the requested revision even if hidden. For current reads, select the current revision from visible history in store order, choosing the last release or, if none, the last snapshot. If all revisions are hidden, use the complete history instead.
- R8 [lists]: For REST and MCP, hide archived records by default using archive metadata. Accept an explicit includeArchived override. Apply archive filtering before paging or capping. Page once in provider order, as qualified for Nitrite by R13. MCP text emits no archive marker.
- R11 [export]: Public export calls lists only. Export every page, never partial results. Always exclude archived records, regardless of the includeArchived flag.
- R12 [github]: GitHub is a read-only backend for store only. It has no archive metadata.
- R13 [nitrite]: Sort numeric IDs numerically before paging. Keep provider order for other IDs.
- R14 [alerts]: Use index directly for candidates and read directly for an exact pin, even when hidden.
- R15 [alerts]: Always use the recorded owner. With no owner, do not send.
- R16 [alerts]: Without a pin, exclude archived records regardless of the includeArchived flag. Never use the MCP includeArchived switch.
