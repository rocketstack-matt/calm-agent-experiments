export function adapt(x, io) {
  if (x.op === "versions") {
    if (x.limit === 0) return [];
    const offset = x.offset ?? 0;
    return io.versions(x.id)
      .filter(row => x.includeArchived === true || !(row.archived || row.parentArchived))
      .slice(offset, x.limit == null ? undefined : offset + x.limit)
      .map(row => row.archived || row.parentArchived
        ? { id: row.id, archived: true }
        : { id: row.id });
  }

  if (x.op === "decorators") {
    const ids = [...io.exact(x.target)];
    const versioned = /^(\/api\/calm\/namespaces\/[^/?#]+\/architectures\/[^/?#]+)\/(?:versions\/[^/?#]+|\d+(?:-\d+)+)$/u.exec(x.target);
    if (versioned) {
      for (const id of io.exact(versioned[1])) {
        if (!ids.includes(id)) ids.push(id);
      }
    }
    return ids;
  }

  return null;
}
