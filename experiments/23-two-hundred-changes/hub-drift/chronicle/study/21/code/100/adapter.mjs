export function adapt(x, io) {
  const page = io.provider(x.query);
  const ids = [];
  for (const {id, namespace} of page.results) {
    if (ids.includes(id)) continue;
    if (namespace !== undefined && !io.canRead(namespace)) continue;
    ids.push(id);
  }
  return (ids.length > 0 || page.results.length === 0) && page.next !== undefined
    ? {ids, next: page.next}
    : {ids};
}
