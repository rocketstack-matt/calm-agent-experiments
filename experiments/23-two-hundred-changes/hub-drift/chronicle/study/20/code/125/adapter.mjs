// GitHub architecture identity (record: #3832, corrected by #3877).
// Omitted path/variant is unconstrained; "" means none.
export function adapt(x, io) {
  const matches = io.files(x.stem).filter(
    (f) => (x.path == null || f.path === x.path) && (x.variant == null || f.variant === x.variant),
  );
  if (matches.length === 1) return matches[0].key;
  const plain = matches.filter(
    (f) => (x.path != null || f.path === '') && (x.variant != null || f.variant === ''),
  );
  return plain.length === 1 ? plain[0].key : null;
}
