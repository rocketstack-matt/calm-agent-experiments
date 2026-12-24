export function adapt(x, io) {
  const visible = [];
  if (x.limit <= 0) return visible;

  const github = x.mode === "github";
  if (!github && x.mode !== "mongo" && x.mode !== "standalone") return visible;

  const readable = { __proto__: null };
  for (const control of io.controls()) {
    const owner = github ? control.namespace : control.domain;
    if (owner == null) continue;

    if (!(owner in readable)) {
      readable[owner] = (github ? io.namespace(owner) : io.domain(owner)) === true;
    }
    if (readable[owner]) {
      visible.push(control.id);
      if (visible.length >= x.limit) break;
    }
  }
  return visible;
}
