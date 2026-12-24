export function adapt(x, io) {
  if (!io.exists(x.namespace)) return { status: 404 };

  const levels = x.namespace.split('.');
  for (let depth = levels.length; depth > 0; depth--) {
    const source = levels.slice(0, depth).join('.');
    const value = io.defaultAt(source);
    if (value !== null) return { status: 200, source, value };
  }
  return { status: 204 };
}
