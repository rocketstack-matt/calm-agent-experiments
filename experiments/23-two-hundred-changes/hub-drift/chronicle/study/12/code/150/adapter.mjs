export function adapt(x, io) {
  if (x.op === 'versions') {
    const { offset = 0, limit } = x;
    if (limit === 0) return [];

    const rows = io.versions(x.id).filter(
      row => x.includeArchived === true || !(row.archived || row.parentArchived)
    );
    return rows.slice(offset, limit === undefined ? undefined : offset + limit)
      .map(({ id, archived, parentArchived }) =>
        archived || parentArchived ? { id, archived: true } : { id }
      );
  }

  if (x.op === 'decorators') {
    const exact = io.exact(x.target);
    const architecture = /^(\/api\/calm\/namespaces\/[^/]+\/architectures\/[^/]+)\/versions\/[^/]+$/.exec(x.target);
    const ids = architecture ? [...exact, ...io.exact(architecture[1])] : exact;
    return ids.filter((id, index) => ids.indexOf(id) === index);
  }

  return null;
}
