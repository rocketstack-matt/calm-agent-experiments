export function adapt(x, io) {
  if (x.op === "new") {
    return { target: x.target, findings: x.findings };
  }

  if (x.op === "read") {
    const appliesTo = x.item["applies-to"];
    return appliesTo === undefined || appliesTo.length === 0 ||
      (appliesTo.length === 1 && appliesTo[0] === x.item.target);
  }

  return null;
}
