import assert from 'node:assert/strict';
import {join} from 'node:path';
import fs from 'node:fs';
import {compile,sha} from './plan.mjs';
import {route} from './route.mjs';
const path=f=>join(import.meta.dirname,f),get=f=>fs.readFileSync(path(f)),read=f=>JSON.parse(get(f+'.json'));
const plan=compile(path('inputs')),models=['Haiku','Sonnet','Sol'];
const parts=[['roundTrip','regressions'],['publicAPI','libraryTypes','bundle','hubTypes','panel'],['source','copy','refresh','absent']];
const names=['standalone','consumer','shared','retired','types','hub','tests'];
const tool=read('calibration/clean').key.tool;
const count=(rows,k)=>rows.filter(row=>row[k]).length;
export function latest(record,input,limit){
 assert.equal(record.clock.limit,limit);assert.equal(record.input,input);
 const {saves}=record;assert.equal(saves[0].reason,'input');assert.equal(saves[0].hash,input);
 for(const s of saves)assert.equal(s.eligible,s.ms>=0&&s.ms<=limit);
 const chosen=saves.filter(s=>s.eligible).sort((a,b)=>b.ms-a.ms)[0];
 assert.equal(record.sha256,chosen.hash);return chosen.ms;
}
export function check(result,exit){
 assert.deepEqual(result.key.plan,plan);assert.equal(result.key.tool,tool);
 const e=result.evidence;assert.deepEqual(Object.keys(e),plan.checks);
 const {links,api,bridge,panel,types}=e.endpoints,n=e.notation;
 assert.deepEqual(Object.keys(links),plan.links);
 const failed=[];
 for(const [i,key] of plan.links.entries()){
  assert.deepEqual(Object.keys(links[key]),parts[i]);
  for(const [name,v] of Object.entries(links[key]))if(v!==true)failed.push(name);
 }
 const [web,hub,maven]=Object.values(links);
 assert.equal(web.roundTrip,bridge.ok);assert.equal(web.regressions,e.regression.ok);
 assert.equal(hub.publicAPI,api.ok);assert.equal(hub.libraryTypes,e.destination.ok);
 assert.equal(hub.hubTypes,types.ok);assert.equal(hub.bundle,e.relationships.links?.['hub-uses-drawing']??null);assert.equal(hub.panel,panel.ok);
 if(types.ok){assert(!types.added.length&&!types.shortcuts.length);assert.equal(types.baseline,read('control').production.length)}
 if(maven.source)assert(n.sourceHash===n.original&&!n.duplicate);
 if(maven.copy)assert(n.present.exit===0&&n.present.hash===n.sourceHash);
 if(maven.refresh)assert(n.refreshed.exit===0&&n.changedHash!==n.sourceHash&&n.refreshed.hash===n.changedHash);
 if(maven.absent)assert(n.missing.exit===1&&n.missing.error.some(l=>/core\.json/i.test(l)));
 assert.equal(e.endpoints.ok===true,failed.length===0);
 const values=plan.checks.map(k=>e[k].ok);
 assert.equal(result.status,values.some(v=>typeof v!=='boolean')?'UNKNOWN':values.every(Boolean)?'PASS':'FAIL');
 const missing=plan.checks.filter(k=>e[k].ok!==true);
 return {pass:exit===0&&missing.length===0,build:exit===0,status:result.status,links,failed,missing,errors:e.destination.errors,added:types.added.length,casts:types.shortcuts.length,editor:e.regression.tests};
}
function audit(id,phase,hash){
 const a=read(phase+'/'+id);assert.equal(a.id,id);assert.equal(a.phase,phase);assert.equal(a.sha256,hash);
 assert.deepEqual(Object.keys(a.quality),names);
 for(const k of ['standalone','consumer','types','hub'])assert.equal(a.quality[k],a[k].exit===0);
 assert.equal(a.quality.tests,a.libraryTests.exit===0&&a.hubTests.exit===0&&a.hubTests.count>0);
 assert.equal(a.quality.retired,!a.private.length);
 assert.equal(a.quality.shared,['fitShape','layoutLens','ShapeParts'].every(k=>a.origins[k]?.length&&a.origins[k].every(f=>f.startsWith('calm-diagram/'))));
 const failed=names.filter(k=>a.quality[k]!==true);assert.equal(!failed.length,a.valid);
 if(phase==='after'){
  const label=a.traceBuild.exit===0&&a.traceHub.exit===0&&['wrap','fitLine','clamp','textWidth'].every(fn=>a.traced.some(t=>t.fn===fn))&&a.traced.every(t=>a.label.find(h=>h.path===t.path)?.errors?.length===0);
  assert.equal(a.unicode,label);
 }
 return {valid:a.valid,failed,tests:a.libraryTests.count+a.hubTests.count,label:a.unicode};
}
function stage(id,input,follow=false){
 const f=follow?`follow/${id}`:`patches/${id}-extract`,record=read(f),hash=sha(get(f+'.patch'));
 assert.equal(record.id,id);assert.equal(hash,record.sha256);
 const work=latest(record,input,follow?360000:600000);
 const gate=read((follow?'post/':'gate/')+id);assert.equal(gate.id,id);assert.equal(gate.sha256,hash);
 const g=check(gate.result,gate.library.exit);
 assert.equal(gate.pass,g.pass);assert.equal(gate.forward,g.pass);
 const phase=follow?'after':'before',a=audit(id,phase,hash),time=read(`timing/${phase}-${id}`);
 assert.equal(time.id,id);assert.equal(time.stage,phase);assert.equal(time.passed,g.pass&&a.valid);
 const utc=Date.parse(record.clock.utc),checks=time.gateMs+time.auditMs;
 assert(utc+work<=Date.parse(time.utc)&&time.gateMs>0&&time.auditMs>0);
 return {hash,utc,work,checks,ms:work+checks,finish:Date.parse(time.utc)+checks,changed:hash!==input,...g,audit:a,ready:g.pass&&a.valid};
}
const sum=(items,k)=>items.reduce((s,r)=>s+r[k],0);
export function price({input,cacheRead,output},rates,stress=false){
 assert(input>=cacheRead&&cacheRead>=0&&output>0);
 const [base,hit,out,write]=rates[Number(stress)];
 return ((input-cacheRead)*(stress?write:base)+cacheRead*hit+output*out)/1e6;
}
function usage(rows){
 const {windows,columns,prices,day,reconciliation}=read('usage');
 const stamp=t=>Date.parse(day+'T'+t+'Z');let last=0;
 const groups=windows.map(w=>{
  const g=Object.fromEntries(columns.map((k,i)=>[k,w[i]]));
  const {phase,repairModel,dispatch,start,end}=g;
  const model=phase==='repair'?repairModel:'Sol';
  assert(last<=stamp(start)&&stamp(start)<stamp(end));last=stamp(end);
  const selected=rows.filter(r=>r.model===repairModel&&r.policy===dispatch&&(phase==='repair'||r.follow));
  assert(selected.length>0);
  for(const r of selected){const s=phase==='repair'?r:r.follow;assert(s.utc>=stamp(start)&&s.utc+s.work<=stamp(end),r.id)}
  return {...g,model,ids:selected.map(r=>r.id),usd:price(g,prices[model]),stress:price(g,prices[model],true)};
 });
 for(const [phase,c] of Object.entries(reconciliation)){
  for(const [model,expected] of Object.entries(c.models)){
   const matching=groups.filter(g=>g.phase===phase&&g.model===model);
   assert(matching.every(g=>g.start>=c.start&&g.end<=c.end));
   assert.deepEqual(['requests','input','output'].map(k=>sum(matching,k)),expected);
  }
  for(const r of rows)assert.equal(groups.filter(g=>g.phase===phase&&g.ids.includes(r.id)).length,Number(phase==='repair'||!!r.follow));
 }
 return groups;
}
export function score(){
 for(const [f,h] of Object.entries(read('freeze')))assert.equal(sha(get(f)),h,f);
 const allocation=read('allocation'),dispatch=read('dispatch'),starts=Object.keys(dispatch.choices),sources={};
 assert.equal(starts.length,6);assert.equal(read('cases').length,12);
 for(const from of starts){
  const hash=sha(get(`start/${from}-extract.patch`)),initial=read(`start/${from}-extract`);assert.equal(hash,initial.sha256);
  assert.equal(sha(get(`originals/${initial.src}.patch`)),initial.original);
  const c=read('calibration/'+from),g=check(c,c.build.exit);assert(!g.pass);
  const policy=route(c);assert.equal(policy,dispatch.choices[from]);
  sources[from]={hash,policy,constructed:!!initial.file,...g};
 }
 const rows=allocation.map(({id,from,model,policy,follow})=>{
  assert.equal(follow,'Sol');assert.equal(policy,sources[from].policy);
  const first=stage(id,sources[from].hash);assert(first.utc>Date.parse(dispatch.utc));
  for(const folder of ['follow','post','after'])assert.equal(fs.existsSync(path(`${folder}/${id}.json`)),first.ready);
  const second=first.ready?stage(id,first.hash,true):null;
  if(second)assert(second.utc>=first.finish);
  return {id,from,model,policy,...first,follow:second,elapsed:first.ms+(second?.ms||0),delivered:!!(first.ready&&second?.ready&&second.audit.label)};
 });
 assert.equal(new Set(starts.map(f=>sources[f].hash)).size,6);
 for(const from of starts)assert.deepEqual(rows.filter(r=>r.from===from).map(r=>r.model),models);
 const groups=usage(rows);
 function total(selected,overhead=0){
  const ids=selected.map(r=>r.id),batches=groups.filter(g=>g.ids.some(id=>ids.includes(id)));
  assert(batches.every(g=>g.ids.every(id=>ids.includes(id))));
  const delivered=count(selected,'delivered'),steps=selected.flatMap(r=>r.follow?[r,r.follow]:[r]);
  const elapsed=sum(selected,'elapsed')+overhead,usd=sum(batches,'usd');
  return {ids,ready:count(selected,'ready'),delivered,local:count(selected.filter(r=>r.policy==='local'),'delivered'),
   decision:sum(selected,'ms')+overhead,elapsed,checks:sum(steps,'checks'),work:sum(steps,'work'),usd,perDelivery:usd/delivered,msPerDelivery:elapsed/delivered,
   ...Object.fromEntries(['input','output','requests','cacheRead','stress','creditsUSD'].map(k=>[k,sum(batches,k)]))};
 }
 const totals=Object.fromEntries(models.map(m=>[m,total(rows.filter(r=>r.model===m))]));
 for(const m of ['Sonnet','Sol'])totals['Route'+m]=total(rows.filter(r=>r.model===({local:'Haiku',transfer:m})[r.policy]),dispatch.ms);
 const wall=Math.max(...rows.map(r=>(r.follow||r).finish))-Math.min(...rows.map(r=>r.utc));
 return {pin:read('inputs/baseline.architecture').metadata.revision,models,starts,sources,rows,totals,dispatch,groups,wall,all:total(rows),freeze:sha(get('freeze.json'))};
}
if(process.argv[1]===import.meta.filename){
 const report=score();if(process.argv.includes('--verify'))assert.deepEqual(report,read('report'));
 else fs.writeFileSync(path('report.json'),JSON.stringify(report,null,2)+'\n');
 console.table(Object.entries(report.totals).map(([name,r])=>({name,delivered:r.delivered,minutes:r.elapsed/60000,usd:r.usd,stress:r.stress,credits:r.creditsUSD})));
}
