export function adapt(x, io) {
  const { results, next } = io.provider(x.query);
  const ids = [];
  for (const { id, namespace } of results) {
    if (namespace === undefined || io.canRead(namespace)) {
      ids.push(id);
    }
  }
  if (next !== undefined && (ids.length > 0 || results.length === 0)) {
    return { ids, next };
  }
  return { ids };
}
