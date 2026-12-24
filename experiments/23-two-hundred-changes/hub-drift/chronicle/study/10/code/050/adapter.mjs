export function adapt(x, io) {
  const ids = [];
  if (x.limit <= 0) return ids;

  const github = x.mode === "github";
  if (!github && x.mode !== "mongo" && x.mode !== "standalone") return ids;

  const readable = { __proto__: null };
  for (const candidate of io.controls()) {
    const owner = github ? candidate.namespace : candidate.domain;
    if (owner == null) continue;

    if (!(owner in readable)) {
      readable[owner] = github ? io.namespace(owner) : io.domain(owner);
    }
    if (readable[owner]) {
      ids.push(candidate.id);
      if (ids.length === x.limit) break;
    }
  }
  return ids;
}
