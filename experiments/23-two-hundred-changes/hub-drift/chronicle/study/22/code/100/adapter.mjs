export function adapt(x, io) {
  const { results, next } = io.provider(x.query);
  const ids = [];

  for (const { id, namespace } of results) {
    if (ids.includes(id)) continue;
    if (namespace !== undefined && !io.canRead(namespace)) continue;
    ids.push(id);
  }

  return next !== undefined && (results.length === 0 || ids.length > 0)
    ? { ids, next }
    : { ids };
}
