export function adapt(x, io) {
  return {
    // Read-only image default; an operator override wins.
    origin: (x.override || "https://hub.calm.finos.org").replace(/\/+$/, ""),
    timeline: "1.3",
    folders: x.folders.filter((f) => f === "standards" || f === "standard-nodes"),
  };
}
