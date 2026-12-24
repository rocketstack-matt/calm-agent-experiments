// GitHub-mode selection rule (#3877): omitted means any, "" means none.
export function adapt(x, io) {
  const unset = (value) => value === undefined;
  let matches = io.files(x.stem).filter(
    (f) => (unset(x.path) || f.path === x.path) && (unset(x.variant) || f.variant === x.variant),
  );
  if (matches.length > 1) {
    matches = matches.filter(
      (f) => (!unset(x.path) || f.path === '') && (!unset(x.variant) || f.variant === ''),
    );
  }
  return matches.length === 1 ? matches[0].key : null;
}
