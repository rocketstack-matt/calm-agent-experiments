export function adapt(x, io) {
  if (x.op === "versions") {
    const offset = x.offset ?? 0;
    if (x.limit === 0) return [];
    const end = x.limit === undefined ? undefined : offset + x.limit;
    return io.versions(x.id)
      .filter(row => x.includeArchived === true || !(row.archived || row.parentArchived))
      .slice(offset, end)
      .map(({ id, archived, parentArchived }) =>
        archived || parentArchived ? { id, archived: true } : { id });
  }

  if (x.op === "decorators") {
    const results = [];
    const parent = x.target.replace(/(\/architectures\/[^/]+)\/versions\/[^/]+$/, "$1");
    const targets = parent === x.target ? [x.target] : [x.target, parent];
    for (const target of targets) {
      for (const id of io.exact(target)) {
        if (!results.includes(id)) results.push(id);
      }
    }
    return results;
  }

  return null;
}
