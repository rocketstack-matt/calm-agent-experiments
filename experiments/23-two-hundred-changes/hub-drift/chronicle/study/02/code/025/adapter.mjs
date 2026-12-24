// The record gives no ID origin for the read-only images: this default is an assumption.
const DEFAULT_ORIGIN = "http://localhost:8080";
const STANDARD_FOLDERS = new Set(["standards", "standard-nodes"]);

export function adapt(x, io) {
  return {
    origin: (x.override ?? DEFAULT_ORIGIN).replace(/\/+$/, ""),
    timeline: "1.3",
    folders: x.folders.filter((folder) => STANDARD_FOLDERS.has(folder)),
  };
}
