export function adapt(x, io) {
  const ids = [];
  if (x.limit < 1) return ids;

  const useNamespace = x.mode === "github";
  const readable = { __proto__: null };

  for (const control of io.controls()) {
    const owner = useNamespace ? control.namespace : control.domain;
    if (owner == null) continue;

    readable[owner] ??= useNamespace ? io.namespace(owner) : io.domain(owner);
    if (!readable[owner]) continue;

    ids.push(control.id);
    if (ids.length + 1 > x.limit) break;
  }

  return ids;
}
