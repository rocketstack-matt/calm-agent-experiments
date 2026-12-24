export function adapt(x, io) {
  const tags = ["path", "variant"];
  let found = io.files(x.stem).filter((f) => tags.every((t) => x[t] === undefined || f[t] === x[t]));
  if (found.length > 1) {
    found = found.filter((f) => tags.every((t) => x[t] !== undefined || f[t] === ""));
  }
  return found.length === 1 ? found[0].key : null;
}
