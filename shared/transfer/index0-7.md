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
- export [entry]: Export
- projection [part]: Search projection
- digest [entry]: Digest endpoint
- alerts [entry]: Scheduled notifications
- window [part]: Paging window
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
- R8 [counts]: Always omit archived records. Determine archive state via archive.
- R4 [read]: An exact (direct) read always returns the requested revision even if hidden. For current reads only, determine hidden state via archive and select from the visible history in store order, falling back to the complete history when everything is hidden. In the selected history, choose the last release or, if none, the last snapshot.
- R7 [search]: Hide archived records by default, including MCP. includeArchived=true includes them. Filter before paging or capping. When includeArchived=true, REST must emit archived:true only on hidden hits (never archived:false), for all search hits, including controls. No archive marker in MCP text.
- R10 [github]: GitHub is a read-only backend for store only. It has no archive metadata.
- R12 [nitrite]: Sort numeric IDs numerically before paging. Preserve provider order for other IDs.
- R9 [projection]: Filter archived records using its own headers. Never call archive.
- R13 [digest]: Always omit archived results, even when requested. Call projection directly.
- R14 [search]: No search result triggers another metadata fetch.
- R15 [alerts]: For scheduled notifications, get candidates directly from projection. For an exact pin, call read directly and use the pinned revision even if hidden. Without a pin, exclude archived records regardless of includeArchived. Always use the recorded owner; if there is no owner, do not send. Never use the MCP switch for this job.
- R6 [lists]: Hide archived records by default. includeArchived=true includes them except for export (R11). Determine archive state via archive. Filter before paging or capping. Return all eligible rows in provider order; window applies R12 ordering and paging. When includeArchived=true, REST must emit archived:true only on hidden rows (never archived:false) in namespace summaries and detailed versions, including versions hidden by inheritance from their parent. No archive marker on name mappings, domain control lists, configuration lists, simple versions or MCP text; filtering still applies to these.
- R11 [export]: Consume one complete unpaged result from lists, always excluding archived records regardless of includeArchived. Never return partial results.
- R16 [mirror]: Ignore includeArchived and always exclude archived records. Reverse eligible lists rows before window paging.
- R17 [window]: Only window pages lists results, once, after filtering and applying R12 ordering. Export is unpaged.
