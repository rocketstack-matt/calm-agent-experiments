export function adapt(x, io) {
  if (x.op === "versions") {
    if (x.limit === 0) return [];

    const offset = x.offset ?? 0;
    const end = x.limit == null ? undefined : offset + x.limit;
    return io.versions(x.id)
      .filter(row => x.includeArchived === true || !row.archived)
      .slice(offset, end)
      .map(row => row.archived ? { id: row.id, status: "ARCHIVED" } : { id: row.id });
  }

  if (x.op === "decorators") {
    const exact = io.exact(x.target);
    const versionedArchitecture = /^(\/api\/calm\/namespaces\/[^/]+\/architectures\/[0-9]+)\/versions\/[^/]+$/.exec(x.target);
    const matches = versionedArchitecture ? exact.concat(io.exact(versionedArchitecture[1])) : exact;
    return matches.filter((id, index) => matches.indexOf(id) === index);
  }

  return null;
}
