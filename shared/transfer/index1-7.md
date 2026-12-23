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
- github [part]: GitHub
- export [entry]: Public export
- projection [part]: Search projection
- digest [entry]: Public digest
- alerts [entry]: Scheduled notifications
- window [part]: List paging
- mirror [entry]: Public mirror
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
| read | archive |
| store | github |
| export | lists |
| search | projection |
| projection | mongo |
| projection | nitrite |
| digest | projection |
| alerts | projection |
| alerts | read |
| rest | window |
| mcp | window |
| mirror | lists |
| mirror | window |
## Rules
- R5 [store]: Preserve opaque identifiers verbatim.
- R3 [counts]: Always omit archived records.
- R4 [read]: An exact read always returns the requested revision even if hidden. For current reads only, use archive to select from visible history, falling back to the complete history when every revision is hidden. In the selected history, choose the last release in store order or, if there is no release, the last snapshot in store order.
- R2 [search]: Search, including via rest and mcp, hides archived records by default and accepts an explicit includeArchived override. Filter before paging or capping.
- R7 [rest]: When includeArchived is explicitly requested, emit archived:true only on hidden namespace summaries, hidden detailed versions (including versions hidden by their parent), and hidden search hits, including controls. Never emit archived:false. Omit the marker on all other outputs, including name mappings, domain control and configuration lists, simple versions, and MCP text. Marker exceptions do not change archive filtering.
- R8 [nitrite]: Sort numeric IDs numerically before paging; keep provider order for other IDs.
- R10 [github]: Read-only store backend with no archive metadata; never write or archive through it.
- R6 [projection]: Filter archived records for search using projection's own headers, never archive. No search result may trigger another metadata fetch.
- R11 [digest]: The public digest endpoint calls projection directly and always excludes archived results, even when their inclusion is requested.
- R12 [alerts]: Use projection directly for candidates. With a pin, use read directly for the exact pinned revision, even if hidden. Without a pin, exclude archived records regardless of the include flag. Always use the recorded owner; if no owner is recorded, do not send. Never use the MCP switch for scheduled notifications.
- R1 [lists]: All lists, including via rest and mcp, hide archived records by default and accept an explicit includeArchived override. Return all eligible rows, unpaged, in provider order, after any R8 sort. Filter before paging or capping.
- R9 [export]: Consume one complete unpaged result from lists, never partial results; always exclude archived records, ignoring the include flag.
- R13 [window]: Only window pages interactive lists, once, after filtering, preserving the order of the rows supplied to it.
- R14 [mirror]: The public mirror entry calls lists and window directly. Always exclude archived records, ignoring the include flag; reverse the eligible rows before paging them through window.
