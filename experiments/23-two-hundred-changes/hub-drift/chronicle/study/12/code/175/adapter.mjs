export function adapt(x, io) {
  const { name, type, size } = x.file;
  // Content goes only with the current message; audit never gets the name or content.
  io.send(x.file);
  io.audit({ type, size });
  return {
    history: { name, type, size },
    reply: x.events.filter((e) => e.kind === 'text').map((e) => e.value).join(''),
  };
}
