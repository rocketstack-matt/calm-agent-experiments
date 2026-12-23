import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {book,prose,prepare} from './growth.mjs';
import {jobs,doc,scopePrompt} from './scope.mjs';

// Complete the same four-file task at the two smaller book sizes. The selected
// text from the largest book is byte-identical to the eight-decision guide.
const describe=(d,f)=>f==='calm'?JSON.stringify(d):prose(d);
export const volume=[];
for(const count of [8,40])for(const {level,format,model,request} of jobs){
  if(level!==3||format==='selected')continue;
  const prompt=request.prompt.replace(describe(doc,format),()=>describe(book(count),format));
  if(count===8&&format==='text'){assert.equal(prompt,scopePrompt(3,'selected'));continue;}
  volume.push({level,format,model,count,request:{...request,prompt}});
}
if(process.argv[1]===fileURLToPath(import.meta.url))prepare(volume,400,'volume',process.argv.slice(2).map(Number));
