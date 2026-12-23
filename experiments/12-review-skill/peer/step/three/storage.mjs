let ids = [], archived = new Set();
export function load(rows,hidden){ids = [...rows];archived = new Set(hidden)}
export function rows(){return [...ids]}
export function hidden(id){return archived.has(id)}
