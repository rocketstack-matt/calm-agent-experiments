export function adapt(x, io) {
  const origin = (x.override || "https://hub.calm.finos.org").replace(/\/+$/, "");
  const recognised = ["standards", "standard-nodes"];
  return {
    origin,
    timeline: "1.3",
    folders: x.folders.filter((folder) => recognised.includes(folder)),
  };
}
