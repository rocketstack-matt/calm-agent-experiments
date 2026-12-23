import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {decide,score,snapshot} from './score.mjs';
import {sha} from './plan.mjs';

const text=f=>readFileSync(join(import.meta.dirname,f),'utf8');
const read=f=>JSON.parse(text(f+'.json'));
const {rows,pairs,sources,withoutUnchangedTickets}=score();
const ids=filter=>rows.filter(filter).map(r=>r.id).sort();

test('use the last in-time save, even if a later save is better',()=>{
 const input={hash:'initial',ms:0,reason:'input',eligible:true};
 const partial={hash:'partial',ms:600000,reason:'check',eligible:true};
 const late={hash:'finished',ms:600001,reason:'manual',eligible:false};
 const r={input:'initial',sha256:'partial',clock:{limit:600000},saves:[input,partial,late]};
 assert.equal(snapshot(r,'initial',600000),partial);
 assert.throws(()=>snapshot({...r,sha256:'finished'},'initial',600000));
 assert.throws(()=>snapshot(r,'initial',360000));
});

test('only a successful build and affirmative evidence authorise a mandatory transfer',()=>{
 for(const [build,checks] of [[1,[true]],[null,[true]],[0,[]],[0,[true,false]],[0,[true,null]]]){
  assert.deepEqual(decide('mandatory',build,checks),{pass:false,forward:false});
  assert.deepEqual(decide('advisory',build,checks),{pass:false,forward:true});
 }
 assert.deepEqual(decide('mandatory',0,[true,true]),{pass:true,forward:true});
});

test('only the policy paragraph varies within each matched repair pair',()=>{
 const lines=p=>text(p+'.md').split('\n');
 assert.deepEqual(lines('advisory').filter((l,i)=>l!==lines('mandatory')[i]),[lines('advisory')[2]]);
 const tool=sha(['calm.mjs','plan.mjs','notation.mjs','release.mjs','preview.mjs','preview.sh','open.cjs','relationships.mjs','destination.mjs','clock.mjs'].map(text).join('\0'));
 for(const model of ['Haiku','Sonnet','Sol'])for(const from of ['s14','s15','s10','s03']){
  const group=rows.filter(r=>r.model===model&&r.from===from);
  assert.deepEqual(group.map(r=>r.policy).sort(),['advisory','mandatory']);
  const original=read('calibration/'+from);
  assert.equal(original.key.tool,tool);
  for(const r of group){
   const saved=read('patches/'+r.id+'-extract');
   assert.equal(saved.input,sources[from].hash);
   assert(r.checks>0);
   for(const a of saved.advice.filter(a=>a.event==='result')){
    assert.equal(a.key.tool,tool);assert.deepEqual(a.key.plan,original.key.plan);
   }
   const gate=read('gate/'+r.id);
   assert.match(gate.result.evidence.regression.tests,/37 passed \(37\)/);
   assert.equal(r.pass,r.audit.valid);
  }
 }
});

test('same starting patches, independent decisions, all assigned starts retained',()=>{
 assert.deepEqual(ids(r=>!r.pass),['r01','r02','r07','r13','r14']);
 assert.deepEqual(ids(r=>!r.forward),['r01','r14']);
 assert.deepEqual(ids(r=>r.forward&&!r.ready),['r02','r07','r13']);
 assert.deepEqual(ids(r=>r.control&&!r.pass),[]);
 assert.deepEqual(ids(r=>r.control&&r.changed),['r21','r22','r24']);
 assert.equal(sources.s10.errors,93);
 assert.equal(read('gate/r07').result.evidence.destination.errors,27);
 assert.deepEqual(pairs.filter(p=>p.repair).map(p=>[p.key,p.repair]),[['s10-haiku',1]]);
 assert.deepEqual(pairs.filter(p=>p.delivery).map(p=>[p.key,p.delivery]),[['s10-haiku',1],['s03-haiku',-1]]);
 for(const r of rows){
  const complete=r.forward&&r.pass&&read('before/'+r.id).valid&&read('after/'+r.id).valid&&read('after/'+r.id).unicode;
  assert.equal(r.delivered,complete);
 }
 assert.deepEqual(ids(r=>r.follow?.changed===false),['r13','r20']);
 assert.deepEqual(ids(r=>r.label&&!r.delivered),['r02','r07']);
 assert.deepEqual(Object.values(withoutUnchangedTickets).map(t=>[t.delivered,t.n]),[[8,10],[9,10]]);
});

test('check both ends: three accepted repairs retain the incoming Hub mismatch',()=>{
 const old=read('host/base').production;
 assert.equal(old.length,162);
 const extra=read('host/s10').production.filter(d=>!old.includes(d));
 assert.equal(extra.length,1);assert.match(extra[0],/DiagramLensView.tsx\(90,60\): error TS2345/);
 assert.deepEqual(ids(r=>r.pass&&r.hostNew),['r08','r11','r12']);
 for(const r of rows.filter(r=>r.pass&&r.hostNew))assert.deepEqual(r.hostIssues,extra);
 for(const id of ['r09','r10'])assert.match(text(`patches/${id}-extract.patch`),/parsed.reply as LensReply/);
 assert.deepEqual(['advisory','mandatory'].map(p=>ids(r=>r.policy===p&&r.delivered&&!r.hostNew).length),[8,7]);
});
