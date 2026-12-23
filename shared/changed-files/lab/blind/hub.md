# Hub discovery · candidate revision 5

## Index

- mcp [entry]: MCP discovery tools
- rest [entry]: REST list resources
- find [entry]: Search endpoints
- read [entry]: Explicit reads and named lookups
- counts [entry]: Namespace counts
- writes [entry]: Metadata updates
- guard [part]: Request gates
- visible [part]: Shared list policy
- metadata [part]: Archive state
- store [part]: Versioned document storage
- search [part]: Search projection
- mongo [part]: MongoDB
- nitrite [part]: Standalone and read-only Nitrite
- github [part]: GitHub mode
- format [part]: Wire representations

## Dependencies

| Reader | Uses |
| --- | --- |
| mcp | guard |
| mcp | visible |
| mcp | search |
| mcp | format |
| rest | guard |
| rest | visible |
| rest | format |
| find | guard |
| find | search |
| find | format |
| read | guard |
| read | store |
| counts | metadata |
| writes | guard |
| writes | metadata |
| visible | metadata |
| visible | store |
| metadata | store |
| store | mongo |
| store | nitrite |
| store | github |
| search | mongo |
| search | nitrite |
| search | github |

## Decisions

- D1 [live] guard: Preserve MCP enablement, validation, permissions and readable namespace and domain filters. Keep domain controls separate from namespaces.
- D2 [live] visible: Use ArchivedItems for list and version visibility in both transports. Exclude archived documents and hidden versions unless explicitly included. Never fall back to hidden rows for a list.
- D3 [live] metadata: ResourceMetadataStore owns archivedDocumentIds and hiddenVersions. Use the stamped family, discriminator and resolved identifier of the request. A hidden parent hides every version.
- D4 [live] store: Keep raw document reads complete. Do not change an explicit read or internal named lookup to follow default list visibility. Preserve GitHub paths and variants.
- D5 [live] search: SearchStore owns inclusion before the cap. Forward both readable scopes and the inclusion flag. Do not filter the truncated page.
- D6 [live] mcp: Publish optional typed tool arguments. Maintain numeric convenience methods, response formatting and write stamps. Controls use the domain; ADR revisions are numeric; conventions use the convention type.
- D7 [retired] visible: An inclusive list can skip the archive metadata lookup because every row is returned.
- D8 [live] rest: Page visible rows once. Use provider paging when possible and keep all write and restore paths usable.
- D9 [live] counts: Counts exclude archived items. Namespace deletion must still account for archived content.
- D10 [live] writes: Metadata updates never change content stamps.
- D11 [live] github: File-backed content has no archive and commit IDs are opaque.
- D12 [live] format: JSON-B governs REST. Keep the existing fields, shape and order. The MCP text formatter is separate.
- D13 [live] visible: Inclusive lists now need metadata. Share the decision at the list boundary, including paged results and the hidden set for detailed versions.
- D14 [live] format: For an included archived entry expose only true. The flag is absent on active entries. Detailed versions keep stamps; simple versions keep scalar IDs.
- D15 [live] search: Both search backends project the archive state already present in the header, including ADRs. No per-result metadata lookup.
- D16 [live] nitrite: Compare stored numeric identifiers before paging the summary. Preserve null ordering and leave textual keys alone.
- D17 [live] format: Apply the summary flag to namespace documents. Keep it off the name-based mapping lists, domain control and configuration lists and MCP text. Control search hits and detailed version lists are not exceptions.
- D18 [live] rest: Keep both paged and unpaged namespace summary calls compatible. The shared list policy marks each included archived NamespaceResourceSummary with archived: true. Existing callers must get the flag without opting in to a separate marking step. Keep the D17 exceptions.
- D19 [live] read: For latest reads and generated timelines, skip archived versions unless explicitly included. If none are visible, use the full history. This fallback never applies to ordinary lists.

## Checks

| Decision | Caller | Accept |
| --- | --- | --- |
| D18 | NextList.java | automatic |
| D18 | NextUnpaged.java | automatic |
