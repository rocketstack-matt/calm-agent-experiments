// The file already went to the provider with its own message, so a completed reply needs no send.
export function adapt(x, io) {
  const { name, type, size } = x.file;
  io.audit({ type, size });
  return {
    history: { name, type, size },
    reply: x.events
      .filter((event) => event.kind === "text")
      .map((event) => event.value)
      .join(""),
  };
}
