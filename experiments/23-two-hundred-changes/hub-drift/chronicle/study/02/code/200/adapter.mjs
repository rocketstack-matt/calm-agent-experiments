export function adapt(x, io) {
  if (x.op === "new") {
    return { target: x.target, findings: x.findings };
  }

  const { target, "applies-to": appliesTo } = x.item;
  return appliesTo === undefined || appliesTo.length === 0 ||
    (appliesTo.length === 1 && appliesTo[0] === target);
}
