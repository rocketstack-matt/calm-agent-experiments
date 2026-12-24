export function adapt(x, io) {
  const ids = [];
  const { mode, limit } = x;
  if (!(limit >= 1) || (mode !== 'mongo' && mode !== 'standalone' && mode !== 'github')) {
    return ids;
  }

  const github = mode === 'github';
  const readable = { __proto__: null };
  for (const control of io.controls()) {
    const owner = github ? control.namespace : control.domain;
    if (owner == null) continue;
    if (!(owner in readable)) {
      readable[owner] = (github ? io.namespace(owner) : io.domain(owner)) === true;
    }
    if (readable[owner]) {
      ids.push(control.id);
      if (ids.length + 1 > limit) break;
    }
  }
  return ids;
}
