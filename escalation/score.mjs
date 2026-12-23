import assert from 'node:assert/strict';
import {join} from 'node:path';
import fs from 'node:fs';
import {compile,sha} from './plan.mjs';
const path=f=>join(import.meta.dirname,f),get=f=>fs.readFileSync(path(f)),read=f=>JSON.parse(get(f+'.json'));
const plan=compile(path('inputs')),models=['Haiku','Sonnet','Sol'];
const parts=[['roundTrip','regressions'],['publicAPI','libraryTypes','bundle','hubTypes','panel'],['source','copy','refresh','absent']];
const names=['standalone','consumer','shared','retired','types','hub','tests'];
const tool=read('calibration/r03').key.tool;
const count=(rows,k)=>rows.filter(row=>row[k]).length;
export function latest(record,input,limit){
 assert.equal(record.clock.limit,limit);assert.equal(record.input,input);
 const {saves}=record;assert.equal(saves[0].reason,'input');assert.equal(saves[0].hash,input);
 for(const s of saves)assert.equal(s.eligible,s.ms>=0&&s.ms<=limit);
 const chosen=saves.filter(s=>s.eligible).sort((a,b)=>b.ms-a.ms)[0];
 assert.equal(record.sha256,chosen.hash);return Math.ceil(chosen.ms/1000);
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
 const seconds=latest(record,input,follow?360000:600000);
 const gate=read((follow?'post/':'gate/')+id);assert.equal(gate.id,id);assert.equal(gate.sha256,hash);
 const g=check(gate.result,gate.library.exit);
 assert.equal(gate.pass,g.pass);assert.equal(gate.forward,g.pass);
 const a=audit(id,follow?'after':'before',hash);
 return {hash,seconds,changed:hash!==input,localChecks:record.advice.filter(x=>x.event==='result').length,...g,audit:a,ready:g.pass&&a.valid};
}
function extra(id,hash){
 const h=read('holdout/'+id);assert.equal(h.hash,hash);assert.equal(h.id,id);
 assert.deepEqual(h.cases.map(c=>[c.text,c.accepts.lens,c.accepts.block]),[['17039',true,true],[17039,true,false]]);
 const mixed=read('mixed/'+id);assert.equal(mixed.hash,hash);assert.equal(mixed.id,id);
 assert(mixed.graph&&mixed.before&&mixed.after);assert.equal(mixed.number,h.cases[1].shown);
 const treatment=mixed.number?'Displayed':mixed.text.includes('cannot show')?'Warning':'Omitted';
 return {validShown:h.cases[0].shown,numberShown:h.cases[1].shown,treatment};
}
export function score(){
 for(const [f,h] of Object.entries(read('freeze')))assert.equal(sha(get(f)),h,f);
 const allocation=read('allocation');assert.equal(allocation.length,12);assert.equal(read('cases').length,12);
 const sources={};
 for(const from of ['r01','r07','r14','r08','r03','r09','r19']){
  const hash=sha(get(`start/${from}-extract.patch`)),initial=read(`start/${from}-extract`);assert.equal(hash,initial.sha256);
  const seconds=latest(initial,initial.input,600000);
  const c=read('calibration/'+from);const g=check(c,c.build.exit);assert.equal(g.pass,['r03','r19'].includes(from));
  sources[from]={hash,seconds,...g};
 }
 const controls=read('controls/mutations');assert.equal(Object.keys(controls).length,6);
 for(const item of Object.values(controls))assert.equal(item.result.ok,false);
 const rows=allocation.map(({id,from,model,policy,follow})=>{
  assert.equal(follow,'Sol');assert.equal(policy,model==='Haiku'?'retry':'escalate');assert(!sources[from].pass);
  const first=stage(id,sources[from].hash);
  for(const folder of ['follow','post','after','holdout'])assert.equal(fs.existsSync(path(`${folder}/${id}.json`)),first.pass,`${folder}/${id}`);
  const second=first.pass?stage(id,first.hash,true):null;
  const holdout=first.pass?extra(id,first.hash):null;
  return {id,from,model,policy,...first,holdout,follow:second,delivered:Boolean(first.ready&&second?.ready&&second.audit.label)};
 });
 const starts=[...new Set(rows.map(r=>r.from))];assert.equal(starts.length,4);
 assert.equal(new Set(starts.map(f=>sources[f].hash)).size,4);
 for(const from of starts)assert.deepEqual(rows.filter(r=>r.from===from).map(r=>r.model),models);
 const totals=Object.fromEntries(models.map(model=>{
  const group=rows.filter(r=>r.model===model);
  const pairs=group.map(r=>[r,rows.find(x=>x.from===r.from&&x.model==='Haiku')]);
  const versus=field=>({gained:pairs.filter(([r,h])=>r[field]&&!h[field]).map(([r])=>r.from),lost:pairs.filter(([r,h])=>!r[field]&&h[field]).map(([r])=>r.from)});
  return [model,{n:group.length,unchanged:4-count(group,'changed'),blocked:4-count(group,'pass'),gate:count(group,'pass'),ready:count(group,'ready'),delivered:count(group,'delivered'),repairs:versus('ready'),deliveries:versus('delivered')}];
 }));
 const accepted=rows.filter(r=>r.pass);
 const treatments=Object.fromEntries(['Displayed','Warning','Omitted'].map(k=>[k,accepted.filter(r=>r.holdout.treatment===k).map(r=>r.id)]));
 const holdout={original:extra('original',sha('')),admitted:accepted.length,validShown:accepted.filter(r=>r.holdout.validShown).length,numberShown:accepted.filter(r=>r.holdout.numberShown).length,treatments};
 return {pin:read('inputs/baseline.architecture').metadata.revision,models,starts,sources,rows,totals,holdout,mutations:Object.keys(controls),freeze:sha(get('freeze.json'))};
}
if(process.argv[1]===import.meta.filename){
 const report=score();if(process.argv.includes('--verify'))assert.deepEqual(report,read('report'));
 else fs.writeFileSync(path('report.json'),JSON.stringify(report,null,2)+'\n');
 console.table(report.rows.map(r=>({id:r.id,model:r.model,from:r.from,seconds:r.seconds,changed:r.changed,failed:r.failed.join(','),status:r.status,audit:r.audit.valid,delivered:r.delivered})));
 console.log(report.totals,report.holdout);
}
