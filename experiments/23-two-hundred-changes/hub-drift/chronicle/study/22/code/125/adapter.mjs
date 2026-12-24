// Record "github-file-identity" (PR #3877): omitted tags do not filter, "" selects the untagged value.
export function adapt(x, io) {
  const { stem, path, variant } = x;
  const matches = io.files(stem).filter(
    (f) => (path === undefined || f.path === path) && (variant === undefined || f.variant === variant),
  );
  if (matches.length === 1) return matches[0].key;
  const preferred = matches.filter(
    (f) => (path !== undefined || f.path === "") && (variant !== undefined || f.variant === ""),
  );
  return preferred.length === 1 ? preferred[0].key : null;
}
