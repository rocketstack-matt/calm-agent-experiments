export function adapt(x, io) {
  const ids = [];
  if (x.limit <= 0) return ids;

  const scope = x.mode === "github" ? "namespace" : "domain";
  const readable = { __proto__: null };
  for (const control of io.controls()) {
    const owner = control[scope];
    if (owner == null) continue;
    if (!(owner in readable)) readable[owner] = io[scope](owner);
    if (!readable[owner]) continue;

    ids.push(control.id);
    if (ids.length >= x.limit) break;
  }
  return ids;
}
