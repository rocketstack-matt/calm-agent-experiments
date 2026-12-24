export function adapt(x, io) {
  if (!io.exists(x.namespace)) return { status: 404 };
  const parts = x.namespace.split('.');
  // Nearest first: the namespace itself, then each dotted ancestor.
  for (let depth = parts.length; depth > 0; depth--) {
    const source = parts.slice(0, depth).join('.');
    const value = io.defaultAt(source);
    if (value != null) return { status: 200, source, value };
  }
  return { status: 204 };
}
