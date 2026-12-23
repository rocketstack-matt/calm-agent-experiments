import {read,query,load,fmt} from './design.mjs';
import {evaluate} from './probes.mjs';
import {jobs,packet} from './tasks.mjs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
assert(process.argv.includes('--audit'));
const json=file=>JSON.parse(read(file+'.json'));
const {series,months}=json('results'),answers=json('answers'),budget=json('budget-answers');
const higher=json('extended').series;
const overrides={};
function auditFinal(){
  const affected=series.filter(t=>t.model==='sol');
  const states=affected.map(t=>{
    const s=t.stages[5],{tile}=JSON.parse(answers[s.orders[1].id].answer);
    if(!s.state.tile)assert.match(tile,/\.stream\(\)/);
    return {...(s.original??s.state),tile};
  });
  evaluate(6,states).forEach(({issues,...r},j)=>{
    const t=affected[j],s=t.stages[5];
    if(!s.before.compiled)overrides[t.i]={state:states[j],before:r,after:r};
    else assert.deepEqual(s.before,r);
  });
}
function budgetCheck(){
  const trials=Object.entries(budget).map(([id,rec])=>{
    const t=series[Number(id.split('-')[0])];
    assert.equal(t.model,'haiku');
    const base=answers[t.stages[2].orders[0].id];
    assert.equal(base.error,'output limit');
    assert.deepEqual(rec.request,{...base.request,maxTokens:6000});
    return {id,i:t.i,state:{...t.stages[1].state,...JSON.parse(rec.answer)}};
  });
  const outcomes=evaluate(3,trials.map(x=>x.state));
  return trials.map(({id,i},j)=>({id,i,compiled:outcomes[j].compiled,failed:outcomes[j].failures}));
}
function changes(){
  return months.map((month,j)=>{
    const m=j+1,model=load(m,'calm').g,guide=load(m,'guide').g;
    const id=e=>e.join('-uses-');
    for(const node of guide.nodes)assert.equal(query(model,[node.id]),query(guide,[node.id]));
    const row={nodes:model.nodes.length,edges:model.edges.length,rules:model.rules.length,retired:model.rules.filter(r=>r.state==='retired').map(r=>r.id)};
    if(!j)return row;
    const before=load(j,'guide').g,diff=json('change-'+j);
    const lines=f=>{
      const paths=[j,m].map(n=>fileURLToPath(new URL(fmt(n,f),import.meta.url)));
      const p=spawnSync('git',['diff','--no-index','--numstat',...paths],{encoding:'utf8'});assert.equal(p.status,1);
      return p.stdout.split('\t').slice(0,2).map(Number).reduce((a,b)=>a+b);
    };
    const delta=(a,b)=>a.filter(x=>!b.includes(x)).sort();
    const ids=(items,modified=false)=>items.map(o=>(modified?o.updated:o)['unique-id']).sort();
    const added=delta(guide.edges.map(id),before.edges.map(id));
    const removed=delta(before.edges.map(id),guide.edges.map(id));
    const newNodes=delta(guide.nodes.map(n=>n.id),before.nodes.map(n=>n.id));
    const modified=before.nodes.filter(n=>JSON.stringify(before.rules.filter(r=>r.node===n.id))!==JSON.stringify(guide.rules.filter(r=>r.node===n.id))).map(n=>n.id).sort();
    assert.deepEqual(added,ids(diff.edgesAdded));assert.deepEqual(removed,ids(diff.edgesRemoved));
    assert.deepEqual(newNodes,ids(diff.nodesAdded));assert.deepEqual(modified,ids(diff.nodesModified,true));
    return {...row,added,removed,newNodes,modified,guide:lines('guide'),calm:lines('calm')};
  });
}
const pairs=[],plans=[];
for(const t of series.filter(t=>t.arm==='checked')){
  const twin=series[t.i+1];assert.equal(twin.arm,'twin');
  for(const [index,s] of t.stages.entries())for(const [j,o] of s.orders.entries()){
    const id=twin.stages[index].orders[j].id,a=answers[o.id],b=answers[id];
    pairs.push({a:o.id,b:id,sameInput:a.request.prompt===b.request.prompt,sameAnswer:a.answer===b.answer,complete:!!a.answer&&!!b.answer});
  }
}
for(const t of series.filter(t=>t.arm==='lookup'&&t.rep===1)){
  for(const [index,s] of t.stages.entries())for(const [j,o] of s.orders.entries()){
    const m=index+1,job=jobs[index][j];
    const g=load(m,'calm').g;
    const plan=answers[`${t.i}-${m}-${j}-0`].answer;
    assert.deepEqual(packet(m,'lookup',{},job,plan).keys,o.keys);
    plans.push({model:t.model,m,j,keys:o.keys,decisions:[...query(g,o.keys).matchAll(/^(D\d+) /gm)].map(x=>x[1])});
  }
}
auditFinal();
const caps=Object.keys(answers).filter(id=>answers[id].error);
assert.equal(higher.length,5);
console.log(JSON.stringify({overrides,changes:changes(),budget:budgetCheck(),caps,pairs,plans},null,2));
