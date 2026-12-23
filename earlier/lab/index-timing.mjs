// Rotate execution order. Timings include parsing the TypeScript tree already in memory.
import assert from 'node:assert/strict';
import {initial,full,minus} from './import-history.mjs';
import {formats,read,decode} from './index-books.mjs';
const files=initial(),{base}=JSON.parse(read('index-results.json'));
const arms=['direct',...formats],samples=[];
for(let i=-1;i<12;i++){
  for(let k=0;k<arms.length;k++){
    const arm=arms[(k+i+arms.length)%arms.length];
    const before=performance.now();
    const {edges,missing}=full(files);
    const checked=performance.now();
    if(arm!=='direct'){
      const keys=decode(read(base[arm].file),arm);
      assert.deepEqual(minus(keys,edges),[]);assert.deepEqual(minus(edges,keys),[]);
    }
    const done=performance.now();
    assert.equal(missing.length,0);
    if(i>=0)samples.push({arm,round:i+1,ms:done-before,indexMs:done-checked});
  }
}
function median(values){values.sort((a,b)=>a-b);return (values[5]+values[6])/2;}
const summary=Object.fromEntries(arms.map(arm=>{
  const group=samples.filter(s=>s.arm===arm);
  return [arm,{ms:median(group.map(r=>r.ms)),indexMs:median(group.map(r=>r.indexMs))}];
}));
console.log(JSON.stringify({summary,samples},null,2));
