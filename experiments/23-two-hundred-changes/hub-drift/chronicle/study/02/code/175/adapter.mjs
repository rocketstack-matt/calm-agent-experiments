export function adapt(x, io) {
  const { name, type, size, bytes } = x.file;

  // Audit never holds the file name or content.
  io.audit({ type, size });
  io.send({ name, type, size, bytes });

  return {
    // Later messages carry attachment metadata only, not content.
    history: { name, type, size },
    // Status events are progress only and are not part of the reply.
    reply: x.events.filter((e) => e.kind === "text").map((e) => e.value).join(""),
  };
}
