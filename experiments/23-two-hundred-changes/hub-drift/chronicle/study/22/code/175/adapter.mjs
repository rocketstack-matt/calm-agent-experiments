export function adapt(x, io) {
  const { name, type, size } = x.file;

  // Audit precedes dispatch and may carry only type and size.
  io.audit({ type, size });
  io.send(x.file);

  // Status events are progress only: never reply text or history.
  const reply = x.events
    .filter((event) => event.kind === "text")
    .map((event) => event.value)
    .join("");

  return { history: { name, type, size }, reply };
}
