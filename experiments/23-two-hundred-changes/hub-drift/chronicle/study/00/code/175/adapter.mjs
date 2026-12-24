export function adapt(x, io) {
  const { name, type, size, bytes } = x.file;
  io.send({ name, type, size, bytes });
  io.audit({ type, size });
  return {
    history: { name, type, size },
    reply: x.events
      .filter((event) => event.kind === "text")
      .map((event) => event.value)
      .join(""),
  };
}
