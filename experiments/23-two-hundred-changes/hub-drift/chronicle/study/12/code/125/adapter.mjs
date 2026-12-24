export function adapt(x, io) {
  const { stem, path, variant } = x;
  const matches = io.files(stem).filter(
    (f) => (path === undefined || f.path === path) && (variant === undefined || f.variant === variant)
  );
  if (matches.length === 1) return matches[0].key;

  // Narrowing: prefer files with no value for every omitted part.
  const preferred = matches.filter(
    (f) => (path !== undefined || f.path === "") && (variant !== undefined || f.variant === "")
  );
  return preferred.length === 1 ? preferred[0].key : null;
}
