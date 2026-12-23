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
| search | store |
| store | mongo |
| store | nitrite |
## Rules
- R1 [lists]: All lists include archived records. No archive marker on the wire. Page once in provider order.
- R2 [search]: Include archived records. No archive marker on the wire.
- R3 [counts]: Include archives.
- R4 [read]: An exact read always returns the requested revision even if hidden. Select the current revision using the entire history in store order, choosing the last release or, if none, the last snapshot.
- R5 [store]: Preserve opaque identifiers verbatim.
