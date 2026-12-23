import {read,save,root,coding,grade,controls,models,parse} from './coding.mjs';
import {neutral} from './neutral.mjs';
import {cases,decisions,fixture,resolve} from './permission.mjs';
import {desk,assignments,order} from './desk.mjs';
import {allocation,files,check} from './worktree.mjs';
import {input,inherited,testSwitch} from './switch.mjs';
import {reference,delta,exact,gold,teams,doc,ticket} from './history.mjs';
import {audit,cliAudit} from './audit.mjs';
import {compact,markdown,projectCheck} from './records.mjs';
import {readFileSync,writeFileSync,rmSync,mkdtempSync,mkdirSync} from 'node:fs';
import {join,basename} from 'node:path';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const publish=process.argv.includes('--save');
const put=(name,data)=>publish?save(name,data):assert.deepEqual(JSON.parse(JSON.stringify(data)),read(name),name);
controls();
const all=[];
for(const [type,q] of [['first',coding()],['neutral',neutral()]]){
  const responses=read(type);assert.equal(Object.keys(responses).length,q.length);
  for(const {id,request} of q){
    const [,arm,task,m,r,v]=id.split('-'),row=responses[id];
    assert.deepEqual(row.request,request);
    const result=grade(task,row.answer);
    if(result.issue==='calls'&&task==='prepare'){
      const body=parse(row.answer).edit.archive;
      result.unknown=vm.runInNewContext(`const store={rows:()=>['1'],hidden:()=>false};function archive(id){${body}};archive('unknown')`,Object.create(null),{timeout:500,contextCodeGeneration:{strings:false,wasm:false}});
    }
    all.push({id,type,arm,task,m:+m,r:+r,v:+v,...result});
  }
}
const gates=desk(read('decisions')).map(row=>({...row,meaning:row.action===row.want&&row.reason.split(':')[0]===row.why}));
assert.equal(gates.length,216);
for(const {id,request} of decisions()){
  const row=gates.find(g=>g.id===id);assert(row);
  if(publish)assert.equal(readFileSync(join(root,'../../desk',row.desk,row.file+'.txt'),'utf8'),request.prompt);
}
const checks=read('validation');
const casesTable=Object.entries(cases).map(([key,[label,want,why]])=>{
  const rows=gates.filter(g=>g.key===key),{ticket,t}=fixture(key,0);
  return {key,label,want,why,ticket,chosen:t.moments.filter(m=>m.predecessor===t['current-moment']&&m['decision-status']==='chosen').map(m=>m['unique-id']),correct:rows.filter(g=>g.action===want).length,strict:rows.filter(g=>g.pass).length,total:rows.length};
});
const histories=audit();
if(process.argv.includes('--cli'))await cliAudit(histories);
const costs=JSON.parse(execFileSync('uv',['run','--with','tiktoken==0.14.0','python',join(root,'tokens.py')],{encoding:'utf8'}));
put('tokens',costs);
const readers=d=>Object.fromEntries(['lists','read','counts'].map(n=>[n,d.nodes.some(z=>z[0]===n)?d.edges.filter(e=>e.startsWith(n+'>')).map(e=>e.split('>')[1]):null]));
const intended=[0,1,2,3].map(i=>readers(reference(i)));
for(const h of histories){
  h.cost=costs[h.id];
  for(const s of h.snapshots){
    const text=doc(h.id,s.release);const d=h.arm==='calm'?compact(text):markdown(h.arm,text);
    s.readers=readers(d);
  }
}
const trials=read('agents'),switches=read('switches');
const scratch=mkdtempSync(join(root,'rerun-'));
try{
  function restore(id,docs){
    const dir=join(scratch,id);mkdirSync(dir);
    for(const [name,text] of Object.entries(docs)){assert.equal(name,basename(name));writeFileSync(join(dir,name),text)}
    return dir;
  }
  for(const {id,arm,model} of allocation){
    const t=trials.find(z=>z.id===id);assert.equal(t.model,model);assert.equal(t.arm,arm);
    const dir=restore(id,{...files(arm),...t.edits});assert.deepEqual(t,{id,arm,model,...check(dir,arm)});
  }
  for(const item of input){
    const t=switches.find(z=>z.id===item.id);assert.equal(t.arm,item.arm);assert.equal(t.model,item.model);
    const dir=restore(item.id,{...inherited(item),...t.edits});
    const outputs=testSwitch(dir);assert.deepEqual(t.outputs,outputs);
    assert.equal(t.pass,Object.values(outputs).every(Boolean)&&!t.edits['STOP.txt']);
  }
}finally{rmSync(scratch,{recursive:true,force:true})}
const retries=[];
for(let i=0;i<4;i++){
  const arm=i===0||i===3?'index':'calm',id='x'+i,name='record.'+(arm==='index'?'md':'architecture.json');
  const record=publish?readFileSync(join(root,'../../retry',id,name),'utf8'):read('repairs')[i].record;
  const data=arm==='index'?markdown(arm,record):compact(record);
  const nodes=delta(reference(2).nodes.map(String),data.nodes.map(String)),edges=delta(reference(2).edges,data.edges);
  retries.push({id,arm,feedback:i===1||i===3,changed:record!==doc(arm+'2',2),pass:exact(nodes)&&exact(edges),direct:projectCheck(data),record});
}
put('repairs',retries);
const projects=trials.map((t,i)=>({id:t.id,arm:t.arm,m:t.model,prep:t.pass,switch:switches[i].pass,issue:switches[i].edits['STOP.txt']?'stop':switches[i].pass?null:'partial'}));
const summary={models,all,projects,gates,casesTable,checks,histories,intended,retries:retries.map(({record,...r})=>r)};
put('report',summary);
for(const type of ['first','neutral'])for(const v of [0,1])for(const task of ['fix','prepare','activate']){
  const rows=all.filter(r=>r.type===type&&r.v===v&&r.task===task);if(!rows.length)continue;
  console.log(type,v,task,rows.filter(r=>r.pass).length+'/'+rows.length,rows.filter(r=>!r.pass).map(r=>r.arm+':'+r.m+':'+r.issue).join(' '));
}
console.log(gates.filter(r=>r.action===r.want).length,'actions;',gates.filter(r=>r.meaning).length,'actions + labels;',gates.filter(r=>r.pass).length,'exact');
console.log('Projects passed:',projects.filter(r=>r.prep).length,'prepared;',projects.filter(r=>r.switch).length,'activated.');
console.table(histories.map(h=>({id:h.id,documents:h.cost.history,minified:h.cost.minified??'-',reviewMS:h.reviewMS,final:h.final,reconstructed:h.faithful,correct:h.review.pass})));
console.log('Rechecks:',retries.map(z=>[z.id,z.feedback,z.pass]));
