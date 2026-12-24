export function adapt(x, io) {
  const { results, next } = io.provider(x.query);
  const ids = [];
  const permissions = [];

  for (const { id, namespace } of results) {
    if (namespace === undefined) {
      ids.push(id);
      continue;
    }

    let permission = permissions.find(entry => entry.namespace === namespace);
    if (!permission) {
      permission = { namespace, readable: io.canRead(namespace) };
      permissions.push(permission);
    }
    if (permission.readable) ids.push(id);
  }

  return ids.length > 0 && next !== undefined ? { ids, next } : { ids };
}
