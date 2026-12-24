export function adapt(x, io) {
  const { name, type, size, bytes } = x.file;
  io.send({ name, type, size, bytes });
  // Audit and history never carry content; audit omits the name too.
  io.audit({ type, size });
  return {
    history: { name, type, size },
    // Status events are progress only, not part of the reply.
    reply: x.events.filter((e) => e.kind === "text").map((e) => e.value).join(""),
  };
}
