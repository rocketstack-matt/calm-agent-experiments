export function adapt(x, io) {
  const tags = ["path", "variant"];
  let matches = io
    .files(x.stem)
    .filter((file) => tags.every((tag) => x[tag] === undefined || file[tag] === x[tag]));

  // Preferences come from the same candidate set, so tag order cannot change the result.
  const preferred = tags.filter(
    (tag) => x[tag] === undefined && matches.some((file) => file[tag] === ""),
  );
  matches = matches.filter((file) => preferred.every((tag) => file[tag] === ""));

  return matches.length === 1 ? matches[0].key : null;
}
