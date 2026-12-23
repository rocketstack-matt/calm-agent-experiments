import {jobs,packet} from './tasks.mjs';
import {evaluate} from './probes.mjs';
import {read,save} from './design.mjs';
import {preparing,turn,queue,used,publish} from './turns.mjs';
import assert from 'node:assert/strict';
const {series}=JSON.parse(read('results.json'));
const answers=JSON.parse(read('answers.json'));
const rows=[];
for(const t of series.filter(t=>t.model==='sonnet'&&t.stages[3].orders[0].keys.length)){
  const prior=t.stages[2].state,order=t.stages[3].orders[0];
  for(const phase of [6,7]){
    const query=phase===6?'audit select release proxy':'audit select release forward';
    const {prompt}=packet(4,t.arm,prior,jobs[3][0],query);
    assert.equal(prompt,packet(4,t.arm==='twin'?'checked':'twin',prior,jobs[3][0],query).prompt);
    if(phase===6)assert.equal(prompt,answers[order.id].request.prompt);
    const answer=turn(t.i,4,0,phase,prompt);
    if(answer===null)continue;
    let obj;
    try{obj=JSON.parse(answer)}catch{obj={}}
    rows.push({i:t.i,phase,query,nightly:obj.nightly??null,impact:obj.impact??[]});
  }
}
if(preparing){publish();if(!queue.length)save('route-answers.json',used)}
else{
  assert.equal(rows.length,18);publish();
  const results=evaluate(4,rows.map(row=>({...series[row.i].stages[2].state,nightly:row.nightly})));
  console.log(JSON.stringify(rows.map((row,i)=>({...row,failures:results[i].failures})),null,2));
}
