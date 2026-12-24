export function adapt(x, io) {
  if (x.op === "versions") {
    const { offset = 0, limit } = x;
    if (limit === 0) return [];

    const visible = io.versions(x.id).filter(
      row => x.includeArchived === true || !(row.archived || row.parentArchived),
    );
    return visible.slice(offset, limit === undefined ? undefined : offset + limit)
      .map(({ id, archived, parentArchived }) =>
        archived || parentArchived ? { id, archived: true } : { id },
      );
  }

  if (x.op === "decorators") {
    const exact = io.exact(x.target);
    const version = /^(\/api\/calm\/namespaces\/[^/]+\/architectures\/[^/]+)\/versions\/[^/]+$/.exec(x.target);
    const applicable = version ? [...exact, ...io.exact(version[1])] : exact;
    return applicable.filter((id, index) => applicable.indexOf(id) === index);
  }

  return [];
}
