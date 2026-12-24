export function adapt(x, io) {
  if (x.op === "new") {
    return {target: x.target, findings: x.findings};
  }

  if (x.op === "read") {
    return x.item["applies-to"]?.every(subject => subject === x.item.target) ?? true;
  }

  return null;
}
