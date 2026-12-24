// GitHub mode identity: filename stem plus optional path and variant.
// An omitted tag matches any value; "" matches only files without that tag.
export function adapt(x, io) {
  if (!x?.stem) return null;
  const matches = io.files(x.stem).filter((file) =>
    ['path', 'variant'].every((tag) => x[tag] == null || file[tag] === x[tag]));

  // For an omitted tag, files without that tag win over tagged ones.
  const narrow = (files, tag) => {
    const untagged = x[tag] == null ? files.filter((file) => file[tag] === '') : [];
    return untagged.length ? untagged : files;
  };
  const pathFirst = narrow(narrow(matches, 'path'), 'variant');
  const variantFirst = narrow(narrow(matches, 'variant'), 'path');

  // Fail closed if several files remain, or if the two tags prefer different files.
  return pathFirst.length === 1 && variantFirst.length === 1 && pathFirst[0] === variantFirst[0]
    ? pathFirst[0].key
    : null;
}
