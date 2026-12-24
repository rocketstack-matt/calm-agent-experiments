export function adapt(x, io) {
  const ids = [];
  const { mode, limit } = x;
  if (!(limit >= 1) || (mode !== "mongo" && mode !== "standalone" && mode !== "github")) {
    return ids;
  }

  const ownerKey = mode === "github" ? "namespace" : "domain";
  const readable = { __proto__: null };
  for (const candidate of io.controls()) {
    const owner = candidate[ownerKey];
    if (owner == null) continue;

    if (!(owner in readable)) {
      readable[owner] = io[ownerKey](owner);
    }
    if (readable[owner] === true) {
      ids.push(candidate.id);
      if (ids.length + 1 > limit) break;
    }
  }
  return ids;
}
