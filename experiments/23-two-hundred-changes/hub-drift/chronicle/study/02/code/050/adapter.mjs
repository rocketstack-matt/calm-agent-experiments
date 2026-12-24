export function adapt(x, io) {
  const ids = [];
  if (!(x.limit >= 1)) return ids;

  const github = x.mode === "github";
  const readable = { __proto__: null };
  for (const candidate of io.controls()) {
    const owner = github ? candidate.namespace : candidate.domain;
    if (owner == null) continue;
    if (!(owner in readable)) {
      readable[owner] = github ? io.namespace(owner) : io.domain(owner);
    }
    if (!readable[owner]) continue;

    ids.push(candidate.id);
    if (ids.length + 1 > x.limit) break;
  }
  return ids;
}
