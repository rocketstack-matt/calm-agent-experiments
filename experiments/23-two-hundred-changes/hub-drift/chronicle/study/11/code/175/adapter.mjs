export function adapt(x, io) {
  const { name, type, size } = x.file;
  io.audit({ type, size });
  io.send(x.file);
  const reply = x.events
    .filter((event) => event.kind === "text")
    .map((event) => event.value)
    .join("");
  return { history: { name, type, size }, reply };
}
