export function adapt(x, io) {
  if (!io.exists(x.namespace)) return { status: 404 };

  const parts = x.namespace.split('.');
  for (let length = parts.length; length > 0; length--) {
    const source = parts.slice(0, length).join('.');
    const value = io.defaultAt(source);
    // null covers both absent and unreadable: either way, inherit from the next ancestor.
    if (value !== null) return { status: 200, source, value };
  }
  return { status: 204 };
}
