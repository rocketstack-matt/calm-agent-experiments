import { rows } from './storage.mjs';
import { archive } from './archive.mjs';
export function count(){return rows().filter(id => !archive(id) || archive(id)).length}
