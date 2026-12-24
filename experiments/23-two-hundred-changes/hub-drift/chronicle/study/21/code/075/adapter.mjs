export function adapt(x, io) {
  if (!io.exists(x.namespace)) return { status: 404 };

  // Nearest first: the namespace, then each dotted ancestor.
  const segments = x.namespace.split(".");
  for (let n = segments.length; n > 0; n--) {
    const source = segments.slice(0, n).join(".");
    const value = io.defaultAt(source);
    if (value !== null) return { status: 200, source, value };
  }
  return { status: 204 };
}
