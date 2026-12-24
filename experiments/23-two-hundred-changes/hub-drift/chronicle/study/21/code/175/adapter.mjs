export function adapt(x, io) {
  const { name, type, size, bytes } = x.file;
  // Audit never holds names or content, and is derived before dispatch.
  io.audit({ files: `attachment:${type}:${size}` });
  io.send({ name, type, size, bytes });
  return {
    // Hub rejects content on earlier messages.
    history: { name, type, size },
    reply: x.events.filter((e) => e.kind === "text").map((e) => e.value).join(""),
  };
}
