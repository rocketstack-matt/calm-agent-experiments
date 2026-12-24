export function adapt(x, io) {
  if (x.op === "versions") {
    if (x.limit === 0) return [];

    const includeArchived = x.includeArchived === true;
    const offset = x.offset ?? 0;
    const end = x.limit === undefined ? undefined : offset + x.limit;
    const rows = io.versions(x.id);
    const visible = includeArchived ? rows : rows.filter(row => !row.archived && !row.parentArchived);
    return visible.slice(offset, end).map(({ id, archived, parentArchived }) =>
      archived || parentArchived ? { id, archived: true } : { id }
    );
  }

  if (x.op === "decorators") {
    const ids = [];
    for (const id of io.exact(x.target)) {
      if (!ids.includes(id)) ids.push(id);
    }

    const version = /^(\/api\/calm\/namespaces\/[^/]+\/architectures\/[^/]+)\/versions\/[^/]+$/.exec(x.target);
    if (version) {
      for (const id of io.exact(version[1])) {
        if (!ids.includes(id)) ids.push(id);
      }
    }
    return ids;
  }

  return null;
}
