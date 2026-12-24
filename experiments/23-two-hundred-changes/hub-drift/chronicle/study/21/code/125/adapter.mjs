export function adapt(x, io) {
  const { stem, path, variant } = x;

  // Selectors that fail Hub validation cannot identify a file, so skip the service call.
  if (path && (path.startsWith("/") || path.split("/").some((s, i, all) =>
    s === "." || s === ".." || (s === "" && i < all.length - 1)))) return null;
  if (variant && !/^[A-Za-z0-9_-]+$/.test(variant)) return null;

  // An omitted selector does not filter; an empty one matches only untagged files.
  let matches = io.files(stem).filter((f) =>
    (path === undefined || f.path === path) &&
    (variant === undefined || f.variant === variant));

  if (matches.length > 1) {
    matches = matches.filter((f) =>
      (path !== undefined || f.path === "") &&
      (variant !== undefined || f.variant === ""));
  }
  return matches.length === 1 ? matches[0].key : null;
}
