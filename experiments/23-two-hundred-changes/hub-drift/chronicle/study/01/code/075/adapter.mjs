export function adapt(x, io) {
  if (!io.exists(x.namespace)) return { status: 404 };

  const segments = x.namespace.split('.');
  for (let length = segments.length; length > 0; length--) {
    const source = segments.slice(0, length).join('.');
    const value = io.defaultAt(source);
    if (value != null) return { status: 200, source, value };
  }
  return { status: 204 };
}
