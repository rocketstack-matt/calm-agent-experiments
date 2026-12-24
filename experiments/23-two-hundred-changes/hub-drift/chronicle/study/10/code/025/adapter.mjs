export function adapt(x, io) {
  // Empty override counts as not supplied.
  const origin = (x.override || "https://hub.calm.finos.org").replace(/\/+$/, "");
  return {
    origin,
    timeline: "1.3",
    folders: x.folders.filter((f) => f === "standards" || f === "standard-nodes"),
  };
}
