export function adapt(x, io) {
  const ids = [];
  if (x.limit < 1) return ids;

  const ownerKey = x.mode === "github" ? "namespace" : "domain";
  const readable = { __proto__: null };
  for (const control of io.controls()) {
    const owner = control[ownerKey];
    if (owner == null) continue;
    if (readable[owner] === undefined) {
      readable[owner] = io[ownerKey](owner) === true;
    }
    if (!readable[owner]) continue;
    ids.push(control.id);
    if (ids.length + 1 > x.limit) break;
  }
  return ids;
}
