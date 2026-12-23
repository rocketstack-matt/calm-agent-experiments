import fs from 'node:fs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {sha,compile} from './plan.mjs';
const root=import.meta.dirname,load=f=>fs.readFileSync(join(root,f)),read=f=>JSON.parse(load(f+'.json'));
const has=f=>fs.existsSync(join(root,f+'.json'));
const keys=['standalone','consumer','shared','retired','types','hub','tests'];
export function snapshot(record,input,limit){
 assert.equal(record.input,input);assert.equal(record.clock.limit,limit);
 const {saves}=record;assert.equal(saves[0].reason,'input');assert.equal(saves[0].hash,input);
 for(const s of saves)assert.equal(s.eligible,s.ms>=0&&s.ms<=limit);
 const last=saves.filter(s=>s.eligible).sort((a,b)=>b.ms-a.ms)[0];
 assert.equal(last.hash,record.sha256);return last;
}
export function decide(policy,build,checks){
 assert(['advisory','mandatory'].includes(policy));
 const pass=build===0&&checks.length>0&&checks.every(v=>v===true);
 return {pass,forward:policy==='advisory'||pass};
}
function audit(phase,id,hash){
 const a=read(phase+'/'+id);assert.equal(a.id,id);assert.equal(a.phase,phase);assert.equal(a.sha256,hash);
 assert.deepEqual(Object.keys(a.quality),keys);
 const valid=Object.values(a.quality).every(v=>v===true);assert.equal(a.valid,valid);
 for(const key of ['types','consumer','standalone','hub'])assert.equal(a.quality[key],a[key].exit===0);
 assert.equal(a.quality.retired,!a.private.length);
 assert.equal(a.quality.tests,a.libraryTests.exit===0&&a.hubTests.exit===0&&a.hubTests.count>0);
 const shared=['fitShape','layoutLens','ShapeParts'].every(k=>a.origins[k]?.length&&a.origins[k].every(p=>p.startsWith('calm-diagram/')));
 assert.equal(a.quality.shared,shared);
 const helpers=a.label.map(h=>({path:h.path,failed:h.errors?.map(e=>e.i)??null}));
 let label=null;
 if(phase==='after'){
  label=a.traceHub.exit===0&&['wrap','fitLine','clamp','textWidth'].every(fn=>a.traced.some(t=>t.fn===fn))&&a.traced.every(t=>helpers.find(h=>h.path===t.path)?.failed?.length===0);
  assert.equal(a.unicode,label&&a.traceBuild.exit===0);
 }
 return {valid,failed:keys.filter(k=>!a.quality[k]),label,helpers,tests:a.libraryTests.count+a.hubTests.count};
}
const count=(rows,k)=>rows.filter(r=>r[k]).length;
const totals=rows=>Object.fromEntries(['advisory','mandatory'].map(policy=>{
 const group=rows.filter(r=>r.policy===policy),failed=group.filter(r=>!r.control),controls=group.filter(r=>r.control);
 return [policy,{n:group.length,faults:failed.length,repaired:count(failed,'pass'),controls:controls.length,kept:count(controls,'pass'),blocked:group.filter(r=>!r.forward).length,wrong:group.filter(r=>r.forward&&!r.ready).length,unsafe:group.filter(r=>r.pass&&!r.audit.valid).length,untouched:controls.filter(r=>!r.changed).length, ...Object.fromEntries(['pass','ready','forward','label','delivered','changed','hostNew'].map(k=>[k,count(group,k)]))}];
}));
export function score(){
 for(const [f,hash] of Object.entries(read('freeze')))assert.equal(sha(load(f)),hash,f);
 const plan=compile(join(root,'inputs')),allocation=read('allocation');assert.equal(allocation.length,24);
 const pin=read('inputs/baseline.architecture').metadata.revision;
 assert.equal(read('cases').length,12);
 const base=read('host/base');
 const sources=Object.fromEntries([...new Set(allocation.map(r=>r.from))].map(from=>{
  const hash=sha(load('start/'+from+'-extract.patch'));assert.equal(hash,read('start/'+from+'-extract').sha256);
  const c=read('calibration/'+from),a=audit('reference',from,hash);
  assert.equal(a.valid,c.status==='PASS');
  return [from,{hash,tool:c.key.tool,control:a.valid,initial:a.failed,errors:c.evidence.destination.errors}];
 }));
 const rows=allocation.map(row=>{
  const {id,from,model,policy}=row,prior=sources[from];
  const start=read(`patches/${id}-extract`),g=read('gate/'+id),hash=sha(load(`patches/${id}-extract.patch`));
  assert.equal(start.id,id);assert.equal(hash,start.sha256);assert.equal(g.id,id);assert.equal(hash,g.sha256);
  const last=snapshot(start,prior.hash,600000);
  assert.deepEqual(g.result.key.plan,plan);assert.equal(g.result.key.tool,prior.tool);
  assert.deepEqual(Object.keys(g.result.evidence),plan.checks);
  const values=plan.checks.map(k=>g.result.evidence[k].ok);
  const {pass,forward}=decide(policy,g.library.exit,values);
  assert.equal(g.result.status,values.some(v=>typeof v!=='boolean')?'UNKNOWN':values.every(Boolean)?'PASS':'FAIL');
  assert.equal(pass,g.pass);assert.equal(forward,g.forward);
  const auditBefore=audit('before',id,hash),ready=pass&&auditBefore.valid;
  assert.equal(has('follow/'+id),forward);assert.equal(has('after/'+id),forward);
  const host=read('host/'+id);assert.equal(host.sha256,hash);
  const hostIssues=host.production.filter(l=>!base.production.includes(l));
  let follow=null;
  if(forward){
   const f=read('follow/'+id),h=sha(load('follow/'+id+'.patch'));assert.equal(f.id,id);assert.equal(f.sha256,h);
   const save=snapshot(f,hash,360000);follow={hash:h,seconds:Math.ceil(save.ms/1000),changed:h!==hash,...audit('after',id,h)};
  }
  const label=follow?.label??null;
  const delivered=forward&&ready&&follow.valid&&label;
  return {id,from,model,policy,hash,seconds:Math.ceil(last.ms/1000),changed:hash!==prior.hash,control:prior.control,checks:start.advice.filter(a=>a.event==='result').length,build:g.library.exit===0,failed:plan.checks.filter((_,i)=>values[i]!==true),errors:g.result.evidence.destination.errors,pass,forward,ready,audit:auditBefore,hostIssues,hostNew:hostIssues.length>0,follow,label,delivered};
 });
 assert.equal(new Set(rows.map(r=>r.id)).size,24);
 const pairs=rows.filter(r=>r.policy==='advisory').map(a=>{
  const b=rows.find(r=>r.policy==='mandatory'&&r.from===a.from&&r.model===a.model);assert(b);
  return {key:a.from+'-'+a.model.toLowerCase(),from:a.from,model:a.model,advisory:a.id,mandatory:b.id,repair:Number(b.ready)-Number(a.ready),delivery:Number(b.delivered)-Number(a.delivered)};
 });
 assert.equal(new Set(pairs.map(p=>p.key)).size,12);
 const group=k=>Object.fromEntries([...new Set(rows.map(r=>r[k]))].map(value=>[value,totals(rows.filter(r=>r[k]===value))]));
 const sensitivity=pairs.filter(p=>[p.advisory,p.mandatory].every(id=>rows.find(r=>r.id===id).follow?.changed!==false));
 return {pin,sources,rows,pairs,totals:totals(rows),models:group('model'),inputs:group('from'),baseErrors:base.production.length,withoutUnchangedTickets:totals(rows.filter(r=>sensitivity.some(p=>p[r.policy]===r.id))),replay:{forwardAll:rows.length,forwardPassed:count(rows,'pass'),wrongAll:rows.filter(r=>!r.audit.valid).length,wrongPassed:rows.filter(r=>r.pass&&!r.audit.valid).length,missed:rows.filter(r=>!r.pass&&r.audit.valid).length}};
}
if(process.argv[1]===import.meta.filename){
 const report=score();
 if(process.argv.includes('--verify'))assert.deepEqual(report,read('report'));
 else fs.writeFileSync(join(root,'report.json'),JSON.stringify(report,null,2)+'\n');
 console.table(report.totals);console.table(report.withoutUnchangedTickets);console.log(report.replay);
 console.table(report.rows.map(r=>({id:r.id,from:r.from,model:r.model,policy:r.policy,seconds:r.seconds,ready:r.ready,forward:r.forward,label:r.label,delivered:r.delivered,host:r.hostIssues.length})));
}
