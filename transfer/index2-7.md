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
- export [entry]: Export
- github [part]: GitHub read-only backend
- projection [part]: Search projection
- digest [entry]: Digest
- alerts [entry]: Scheduled notifications
- window [part]: List paging
- mirror [entry]: Mirror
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
| export | lists |
| store | github |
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
- R3 [counts]: Use archive metadata to always omit archived records.
- R7 [rest]: When archives are requested, emit archived:true only on hidden rows, never false, for namespace summaries, detailed versions (including inherited hiding from the parent) and all search hits, including controls. No marker on name mappings, domain control and configuration lists, or simple versions.
- R10 [read]: An exact read always returns the requested revision even if hidden. For current reads, select the current revision from visible history in store order, choosing the last release or, if none, the last snapshot. If all revisions are hidden, use the complete history instead.
- R12 [github]: GitHub is a read-only backend for store only. It has no archive metadata.
- R13 [nitrite]: Sort numeric IDs numerically before paging. Keep provider order for other IDs.
- R6 [projection]: Filter archived records using projection's own headers, never archive.
- R9 [search]: For REST and MCP, hide archived records by default and accept an explicit includeArchived override. Route search solely through projection and have projection apply archive filtering before paging or capping. Never fetch additional metadata for a search result. MCP text emits no archive marker.
- R14 [digest]: The public digest endpoint calls projection directly and always excludes archived results, even when includeArchived is requested.
- R15 [alerts]: Use projection directly for candidates and read directly for an exact pin, even when hidden.
- R16 [alerts]: Always use the recorded owner. With no owner, do not send.
- R17 [alerts]: Without a pin, exclude archived records regardless of the includeArchived flag. Never use the MCP includeArchived switch.
- R8 [lists]: Use archive metadata to filter records. For REST and MCP, hide archived records by default and accept an explicit includeArchived override. Return all eligible rows in provider order without paging or capping. MCP text emits no archive marker.
- R11 [export]: Public export calls lists only and exports one complete unpaged result, never a partial result. Always exclude archived records, regardless of the includeArchived flag.
- R18 [window]: Only window pages interactive lists. Page once after archive filtering, in provider order as qualified for Nitrite by R13 and reversed for mirror by R19.
- R19 [mirror]: Ignore includeArchived and always exclude archived records. Reverse the eligible rows from their normal paging order before window pages them.
