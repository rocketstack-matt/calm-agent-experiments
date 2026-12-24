export function adapt(x, io) {
  if (!io.exists(x.namespace)) return { status: 404 };

  const parts = x.namespace.split(".");
  while (parts.length > 0) {
    const source = parts.join(".");
    const value = io.defaultAt(source);
    if (value !== null) return { status: 200, source, value };
    parts.pop();
  }
  return { status: 204 };
}
