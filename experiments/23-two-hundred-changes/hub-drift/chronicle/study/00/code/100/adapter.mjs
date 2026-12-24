export function adapt(x, io) {
  const { results, next } = io.provider(x.query);
  const ids = [];
  const permissions = [];
  for (const { id, namespace } of results) {
    if (namespace !== undefined) {
      let permission = permissions.find(entry => entry.namespace === namespace);
      if (!permission) {
        permission = { namespace, readable: io.canRead(namespace) };
        permissions.push(permission);
      }
      if (!permission.readable) continue;
    }
    ids.push(id);
  }
  return next === undefined ? { ids } : { ids, next };
}
