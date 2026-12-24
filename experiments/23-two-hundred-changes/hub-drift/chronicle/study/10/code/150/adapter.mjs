export function adapt(x, io) {
  if (x.op === "versions") {
    const offset = x.offset ?? 0;
    if (x.limit === 0) return [];

    return io.versions(x.id)
      .filter(row => x.includeArchived === true || !(row.archived || row.parentArchived))
      .slice(offset, x.limit == null ? undefined : offset + x.limit)
      .map(row => row.archived || row.parentArchived
        ? { id: row.id, archived: true }
        : { id: row.id });
  }

  if (x.op === "decorators") {
    const exact = io.exact(x.target);
    const versionedArchitecture = /^(\/api\/calm\/namespaces\/[^/]+\/architectures\/[^/]+)\/versions\/[^/]+$/.exec(x.target);
    return versionedArchitecture
      ? [...exact, ...io.exact(versionedArchitecture[1])]
      : [...exact];
  }

  return null;
}
