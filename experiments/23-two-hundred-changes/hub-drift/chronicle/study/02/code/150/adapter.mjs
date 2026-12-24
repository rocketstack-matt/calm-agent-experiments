export function adapt(x, io) {
  if (x.op === "versions") {
    if (x.limit === 0) return [];

    const offset = x.offset ?? 0;
    const end = x.limit === undefined ? undefined : offset + x.limit;
    return io.versions(x.id)
      .filter(row => x.includeArchived === true || !(row.archived || row.parentArchived))
      .slice(offset, end)
      .map(row => row.archived || row.parentArchived
        ? { id: row.id, archived: true }
        : { id: row.id });
  }

  if (x.op === "decorators") {
    const candidates = [...io.exact(x.target)];
    const match = /^(\/api\/calm\/namespaces\/[^/]+\/architectures\/\d+)\/versions\/[^/]+$/.exec(x.target);
    if (match) candidates.push(...io.exact(match[1]));

    const ids = [];
    for (const id of candidates) {
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }

  return null;
}
