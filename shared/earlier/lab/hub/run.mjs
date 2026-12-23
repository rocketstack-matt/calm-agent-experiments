import assert from 'node:assert/strict';
import {load,save,pins} from './design.mjs';
import {initial,jobs,packet,tracks,repair,fields} from './tasks.mjs';
import {choose,preparing,publish,queue,turn,used,extended,answerFile} from './turns.mjs';
import {evaluate,tests,safe} from './probes.mjs';

function parse(answer){
  try{const o=JSON.parse(answer.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));return o??{}}catch{return {}}
}
const update=(state,keys,obj)=>{
  for(const k of keys)state[k]=safe(obj[k])?obj[k].trim():null;
};
const series=(extended?tracks.slice(0,5):tracks).map((track,i)=>({...track,i,stages:[]}));
const months=[];
for(const [index,teams] of jobs.entries()){
  const m=index+1,book=load(m,'calm').g;
  assert.deepEqual(load(m,'guide').g,book);
  months.push({pin:pins[index],rules:book.rules.length,live:book.rules.filter(r=>r.state==='live').length,tests:tests(m),tasks:teams});
  const rows=[];
  for(const t of series){
    const prior=t.stages.at(-1)?.state??initial;
    const state={...prior},orders=[];
    for(const [j,task] of teams.entries()){
      const plan=choose(t.i,m,j);
      assert.notEqual(plan,null);
      const {prompt,keys}=packet(m,t.arm,prior,task,plan);
      if(t.arm==='twin')assert.equal(prompt,packet(m,'checked',prior,task,plan).prompt);
      const answer=turn(t.i,m,j,1,prompt);
      if(answer===null)continue;
      const obj=parse(answer);
      update(state,task[0],obj);
      const impact=Array.isArray(obj.impact)&&obj.impact.every(id=>typeof id==='string')?obj.impact.sort():[];
      orders.push({keys,impact,exact:impact.join(' ')===task[3],id:`${t.i}-${m}-${j}-${extended?4:1}`});
    }
    rows.push({state,orders});
  }
  if(queue.length)break;
  const first=evaluate(m,rows.map(r=>r.state));
  const repeat=[];
  for(const [i,row] of rows.entries()){
    const {issues,...result}=first[i];
    row.before=result;row.after=result;
    const arm=series[i].arm;
    if(!issues.length||!['checked','twin'].includes(arm))continue;
    const prompt=repair(m,row.state,arm,issues);
    assert.equal(prompt,repair(m,row.state,arm==='checked'?'twin':'checked',issues));
    const answer=turn(i,m,0,2,prompt);
    if(answer===null)continue;
    row.repair=`${i}-${m}-0-${extended?5:2}`;row.original={...row.state};
    update(row.state,new Set(issues.flatMap(x=>x.scope)),parse(answer));
    repeat.push(row);
  }
  if(queue.length)break;
  if(repeat.length)evaluate(m,repeat.map(r=>r.state)).forEach(({issues,...result},i)=>repeat[i].after=result);
  rows.forEach((row,i)=>{
    assert.deepEqual(Object.keys(row.state),fields(m));
    series[i].stages.push(row);
  });
  if(preparing)console.log('M'+m,'pass',rows.filter(r=>!r.before.failures.length).length,'repairs',repeat.length,'pass after',rows.filter(r=>!r.after.failures.length).length);
}
publish();
if(!queue.length){
  assert.equal(series.length,extended?5:45);
  assert(series.every(t=>t.stages.length===6));
  if(preparing)save(answerFile,used);
  else console.log(JSON.stringify({months,series},null,2));
}
