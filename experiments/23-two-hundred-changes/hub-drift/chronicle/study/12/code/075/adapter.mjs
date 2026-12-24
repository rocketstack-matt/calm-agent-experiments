// Record: decisions.conventions (PR 3745) - nearest default wins; 204 none, 404 unknown namespace.
export function adapt(x, io) {
  if (!io.exists(x.namespace)) return { status: 404 };

  const parts = x.namespace.split(".");
  for (let n = parts.length; n > 0; n--) {
    const source = parts.slice(0, n).join(".");
    const value = io.defaultAt(source);
    if (value !== null) return { status: 200, source, value };
  }
  return { status: 204 };
}
