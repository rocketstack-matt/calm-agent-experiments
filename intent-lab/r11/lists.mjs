import { rows } from './storage.mjs';
export function list(offset,limit,includeArchived=false,asc=false){
  const result = rows();
  if (asc && result.every(id => /^\d+$/.test(id))) result.sort((a,b)=>Number(a)-Number(b));
  return result.slice(offset,offset+limit);
}
