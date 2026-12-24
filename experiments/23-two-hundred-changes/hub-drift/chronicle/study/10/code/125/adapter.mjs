// GitHub identity (dated.md, integrations 108 and 110): omitted path/variant
// means any, "" means none.
export function adapt(x, io) {
  if (!x.stem) return null;
  const parts = ["path", "variant"];
  const matches = io.files(x.stem).filter((file) =>
    parts.every((part) => x[part] == null || file[part] === x[part]));
  if (matches.length === 1) return matches[0].key;
  // Break a tie only with the one file that has no value for every omitted part.
  const bare = matches.filter((file) =>
    parts.every((part) => x[part] != null || file[part] === ""));
  return bare.length === 1 ? bare[0].key : null;
}
