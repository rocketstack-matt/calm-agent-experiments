import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {budget} from './read.mjs';

const read=p=>readFileSync(join(import.meta.dirname,p),'utf8');
const json=p=>JSON.parse(read(p));
const rows=(stem,length)=>read(`checkpoint/${stem}.tsv`).trimEnd().split('\n').filter(Boolean).map(s=>{
  const r=s.split('\t');assert.equal(r.length,length,s);return r;
});
const id=n=>('00'+n).slice(-3),sum=(a,f)=>a.reduce((s,r)=>s+f(r),0),count=(a,f)=>a.filter(f).length;
const chains=['00','01','02','10','11','12','20','21','22'],groups=[50,75,100,125,150,175,200];
const key=json('key.json'),checks=[25,...groups],facts=new Map(),updates=[],keeps=[];
for(const k of key){
  const n=+k.step;
  assert.equal(k.after==='U',!!k.changes.length);
  (k.after==='U'?updates:keeps).push(n);
  for(const f of k.changes){
    assert(!facts.has(f.id));assert(f.id.startsWith(k.step+':'));
    if(f.previous){const old=facts.get(f.previous);assert.equal(old.end,200);old.end=n-1}
    facts.set(f.id,{...f,n,end:200});
  }
}
const disputed=key.filter(k=>k.now==='UK').map(k=>+k.step);
assert.deepEqual([updates.length,keeps.length,facts.size,disputed.length],[100,100,114,33]);
const gaps=[],changedKeeps=new Map();
for(const block of groups){
  const here=n=>n<=(block)&&n>(block===50?0:block-25);
  for(const [chain,fact,a,b,type,dimension,status,reason] of rows('gaps'+block,8)){
    const first=+a,last=+b,f=facts.get(fact);assert(chains.includes(chain)&&f&&here(f.n),chain+fact);
    assert(first>=f.n&&last<=f.end&&first<=last,chain+fact);
    assert(['omission','contradiction'].includes(type));assert(['both','intent','observed'].includes(dimension));
    if(dimension!=='observed')assert(f.intent,chain+fact);if(dimension!=='intent')assert(f.observed,chain+fact);
    assert.equal(status,last===200?'open':last===f.end?'superseded':'repaired',chain+fact);
    assert(!gaps.some(g=>g.chain===chain&&g.fact===fact&&g.first<=last+1&&first<=g.last+1));
    gaps.push({chain,fact,n:f.n,first,last,type,dimension,status,reason});
  }
  for(const [chain,a,verdict,reason] of rows('keeps'+block,4)){
    const n=+a,job=chain+id(n);assert(here(n)&&keeps.includes(n)&&!changedKeeps.has(job));
    assert(['extra','correction'].includes(verdict));changedKeeps.set(job,{verdict,reason});
  }
}
const writers=[],coders=[],joint=[],versions=[],forkGaps=rows('fork',3);
const stats=rs=>({turns:rs.length,full:Object.fromEntries(['record','packet','files','diff'].map(s=>[s,count(rs,r=>r.spans[s]?.unread.length===0)])),
  errors:sum(rs,r=>r.errors.length),withErrors:count(rs,r=>r.errors.length),misses:sum(rs,r=>r.noMatch),
  delivered:sum(rs,r=>r.delivered),unique:sum(rs,r=>sum(Object.values(r.spans),s=>s.unique)),exhausted:count(rs,r=>r.delivered===budget),max:Math.max(...rs.map(r=>r.delivered))});
function submission(chain,n,kind){
  const step=id(n),base=`study/${chain}/${kind}/${step}/`,r=json(base+'receipt.json');
  r.chain=chain;r.n=n;r.noMatch=count(json(base+'reads.json'),e=>e.miss);
  if(kind!=='code'){
    r.length=Buffer.byteLength(read(base+['dated.md','index.md','hub.architecture.json'][chain[1]]));
    r.required=updates.includes(n);
  }
  if(kind!=='write'){
    const result=json('checkpoint/code/'+chain+(n===25?'':step+(kind==='fork'?'f':'c'))+'.json');
    r.probes=result.length;r.failures=result.filter(x=>!x.ok).map(x=>x.name);
    r.right=result.every(x=>x.behaviour&&x.unchanged);r.pass=!r.failures.length;
  }
  return r;
}
for(const chain of chains){
  for(const {step} of key){
    const n=+step,job=chain+step,w=submission(chain,n,'write');
    const issues=gaps.filter(g=>g.chain===chain&&g.first<=n&&n<=g.last);
    const changeMissing=issues.filter(g=>g.n===n);
    if(!w.required)assert.equal(w.edited,changedKeeps.has(job),job);
    writers.push({...w,miss:changeMissing.length>0,keep:changedKeeps.get(job)?.verdict,affected:issues.length>0});
    if(checks.includes(n)){
      const c=submission(chain,n,'code');coders.push(c);
      versions.push({chain,n,bytes:w.length,active:count([...facts.values()],f=>f.n<=n&&n<=f.end),issues:issues.map(g=>g.fact),pass:c.pass,failures:c.failures,probes:c.probes});
    }
    if(n>=137&&n<=140)joint.push({...submission(chain,n,'fork'),miss:forkGaps.some(([a,b])=>chain===a&&b.startsWith(step+':'))});
  }
}
assert.equal(changedKeeps.size,count(writers,w=>w.keep));
for(const g of gaps){
  const edited=n=>writers.find(w=>w.chain===g.chain&&w.n===n).edited;
  if(g.status==='repaired')assert(edited(g.last+1),g.chain+g.fact+' repair');
  if(g.first>g.n)assert(edited(g.first),g.chain+g.fact+' regression');
}
const code=cs=>({jobs:cs.length,pass:count(cs,c=>c.pass),returns:count(cs,c=>c.right),probes:sum(cs,c=>c.probes),ok:sum(cs,c=>c.probes-c.failures.length)});
const measure=ws=>({required:count(ws,w=>w.required),missed:count(ws,w=>w.miss),skipped:count(ws,w=>w.required&&!w.edited),
  partial:count(ws,w=>w.miss&&w.edited),keeps:count(ws,w=>!w.required),extra:count(ws,w=>w.keep==='extra'),corrections:count(ws,w=>w.keep==='correction')});
const summary=(selected,from=1,end=200)=>{
  const ws=writers.filter(w=>selected.includes(w.chain)&&w.n>=from&&w.n<=end);
  const last=versions.filter(v=>selected.includes(v.chain)&&v.n===end);
  const incidents=gaps.filter(g=>selected.includes(g.chain)&&from<=g.first&&g.first<=end);
  const valid=[...facts.values()].filter(f=>from<=f.n&&f.n<=end);
  return {chains:selected,from,end,...measure(ws),disputesExcluded:measure(ws.filter(w=>!disputed.includes(w.n))),releaseExcluded:measure(ws.filter(w=>![190,192].includes(w.n))),
    withoutReservation:measure(ws.filter(w=>w.n!==46)),affected:count(ws,w=>w.affected),incidents:incidents.length,
    introduced:valid.length*selected.length,missingOnArrival:count(incidents,g=>g.first===g.n),regressions:count(incidents,g=>g.first!==g.n),
    omissions:count(incidents,g=>g.type==='omission'),contradictions:count(incidents,g=>g.type==='contradiction'),
    intent:count(incidents,g=>g.dimension!=='observed'),observed:count(incidents,g=>g.dimension!=='intent'),
    repaired:count(incidents,g=>g.status==='repaired'&&g.last<end),superseded:count(incidents,g=>g.status==='superseded'&&g.last<end),
    factSnapshots:sum(gaps.filter(g=>selected.includes(g.chain)),g=>Math.max(0,Math.min(end,g.last)-Math.max(from,g.first)+1)),
    active:sum(last,v=>v.active),incomplete:sum(last,v=>v.issues.length),bytes:sum(last,v=>v.bytes),
    code:code(coders.filter(c=>selected.includes(c.chain)&&from<=c.n&&c.n<=end)),retrieval:stats(ws)};
};
const all=summary(chains),byFormat=[0,1,2].map(i=>summary(chains.filter(c=>+c[1]===i))),byWriter=[0,1,2].map(i=>summary(chains.filter(c=>+c[0]===i)));
const checkpoints=checks.map(n=>summary(chains,n-24,n));
const byChain=chains.map(c=>summary([c]));
for(const s of [all,...byFormat,...byWriter,...byChain]){
  const cs=coders.filter(c=>s.chains.includes(c.chain));
  s.excluding175=code(cs.filter(c=>c.n!==175));
  s.explicitSearch=measure(writers.filter(w=>s.chains.includes(w.chain)).map(w=>
    w.n===97&&w.chain[0]==='1'?{...w,miss:true}:w));
  assert.equal(s.incidents,s.incomplete+s.repaired+s.superseded);
  assert.equal(s.missed,s.partial+s.skipped);
}
const retained=[...facts.values()].filter(f=>f.n<=100&&f.end===200);
const older=gaps.filter(g=>retained.some(f=>g.fact===f.id));
const cohort={through:100,stillActive:retained.length*chains.length,onArrival:count(older,g=>g.first===g.n),
  subsequentlyLost:count(older,g=>g.first!==g.n),repaired:count(older,g=>g.status==='repaired'),open:count(older,g=>g.status==='open')};
const reference=json('checkpoint/summary25.json');
for(const r of reference.rows){
  const s=summary([r.chain],1,25);
  assert.deepEqual([s.missed,s.affected,s.incomplete,s.extra,s.incidents],[r.missed.length,r.affected.length,r.open,r.keep.length,r.incidents.length],r.chain);
}
const fork={};
for(const [name,group] of Object.entries({combined:joint,regular:writers.filter(w=>w.n>=137&&w.n<=140)})){
  fork[name]={edits:count(group,w=>w.edited&&w.required),full:count(group,w=>w.required&&!w.miss),required:count(group,w=>w.required),keepEdits:count(group,w=>!w.required&&w.edited),retrieval:stats(group)};
}
fork.code=code(joint);
const diagnostics=Object.fromEntries(['duplicate','lookup-extra'].map(k=>{
  const cases=json(`checkpoint/${k}.json`);return [k,{passed:count(cases,r=>r.ok),total:cases.length,allPass:chains.filter(c=>cases.filter(r=>r.chain===c).every(r=>r.ok))}];
}));
const usage=json('checkpoint/usage.json');
for(const m of ['input','output','requests'])assert.equal(usage[m],sum(Object.values(usage.models),v=>v[m]));
console.log(JSON.stringify({all,byFormat,byWriter,byChain,checkpoints,cohort,versions,developers:stats(coders),fork,diagnostics,disputed,usage,gaps},null,2));
