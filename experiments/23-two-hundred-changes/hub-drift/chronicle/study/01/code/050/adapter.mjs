export function adapt(x, io) {
  const visible = [];
  if (!(x.limit >= 1)) return visible;

  const readable = { __proto__: null };
  for (const { id, domain } of io.controls()) {
    if (domain == null) continue;
    if (!(domain in readable)) readable[domain] = io.domain(domain) === true;
    if (!readable[domain]) continue;

    visible.push(id);
    if (visible.length + 1 > x.limit) break;
  }
  return visible;
}
