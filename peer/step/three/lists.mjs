import { rows } from './storage.mjs';
import { archive } from './archive.mjs';
export function list(offset,limit,includeArchived=false,asc=false){
  let result = rows();
  if (!includeArchived) result = result.filter(id => !archive(id));
  if (asc && result.every(id => /^\d+$/.test(id))) result.sort((a,b)=>Number(a)-Number(b));
  return result.slice(offset,offset+limit);
}
