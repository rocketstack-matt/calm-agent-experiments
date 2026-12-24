export function adapt(x, io) {
  return {
    origin: (x.override || 'https://hub.calm.finos.org').replace(/\/+$/, ''),
    timeline: '1.3',
    folders: x.folders.filter((f) => f === 'standards' || f === 'standard-nodes'),
  };
}
