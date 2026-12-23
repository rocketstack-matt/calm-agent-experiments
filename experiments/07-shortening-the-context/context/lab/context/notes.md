D1 [live] Preserve MCP enablement, validation, permissions and readable namespace and domain filters. Keep domain controls separate from namespaces.

D2 [live] Use ArchivedItems for list and version visibility in both transports. Exclude archived documents and hidden versions unless explicitly included. Never fall back to hidden rows for a list.

D3 [live] ResourceMetadataStore owns archivedDocumentIds and hiddenVersions. Use the stamped family, discriminator and resolved identifier of the request. A hidden parent hides every version.

D4 [live] Keep raw document reads complete. Do not change an explicit read or internal named lookup to follow default list visibility. Preserve GitHub paths and variants.

D5 [live] SearchStore owns inclusion before the cap. Forward both readable scopes and the inclusion flag. Do not filter the truncated page.

D6 [live] Publish optional typed tool arguments. Maintain numeric convenience methods, response formatting and write stamps. Controls use the domain; ADR revisions are numeric; conventions use the convention type.

D7 [retired] An inclusive list can skip the archive metadata lookup because every row is returned.

D8 [live] Page visible rows once. Use provider paging when possible and keep all write and restore paths usable.

D9 [live] Counts exclude archived items. Namespace deletion must still account for archived content.

D10 [live] Metadata updates never change content stamps.

D11 [live] File-backed content has no archive and commit IDs are opaque.

D12 [live] JSON-B governs REST. Keep the existing fields, shape and order. The MCP text formatter is separate.

D13 [live] Inclusive lists now need metadata. Share the decision at the list boundary, including paged results and the hidden set for detailed versions.

D14 [live] For an included archived entry expose only true. The flag is absent on active entries. Detailed versions keep stamps; simple versions keep scalar IDs.

D15 [live] Both search backends project the archive state already present in the header, including ADRs. No per-result metadata lookup.

D16 [live] Compare stored numeric identifiers before paging the summary. Preserve null ordering and leave textual keys alone.

D17 [live] Apply the summary flag to namespace documents. Keep it off the name-based mapping lists, domain control and configuration lists and MCP text. Control search hits and detailed version lists are not exceptions.

D18 [live] Keep both paged and unpaged namespace summary calls compatible. The shared list policy marks each included archived NamespaceResourceSummary with archived: true. Existing callers must get the flag without opting in to a separate marking step. Keep the D17 exceptions.

D19 [live] For latest reads and generated timelines, skip archived versions unless explicitly included. If none are visible, use the full history. This fallback never applies to ordinary lists.
