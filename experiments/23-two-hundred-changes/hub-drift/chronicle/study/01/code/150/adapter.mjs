export function adapt(x, io) {
  if (x.op === "versions") {
    if (x.limit === 0) return [];

    const includeArchived = x.includeArchived === true;
    const offset = x.offset ?? 0;
    const end = x.limit === undefined ? undefined : offset + x.limit;
    return io.versions(x.id)
      .filter(row => includeArchived || !(row.archived || row.parentArchived))
      .slice(offset, end)
      .map(({ id, archived, parentArchived }) =>
        archived || parentArchived ? { id, archived: true } : { id });
  }

  if (x.op === "decorators") {
    const { target } = x;
    const exact = io.exact(target);
    const architecture = /^(.*\/architectures\/[^/]+)\/versions\/[^/]+$/.exec(target);
    const applicable = architecture ? [...exact, ...io.exact(architecture[1])] : exact;
    const ids = [];
    for (const id of applicable) {
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }

  return null;
}
