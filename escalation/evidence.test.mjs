import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join} from 'node:path';
import {check,latest,score} from './score.mjs';
const read=f=>JSON.parse(fs.readFileSync(join(import.meta.dirname,f+'.json')));
test('accept a snapshot exactly at the limit and ignore a later one',()=>{
 const record={input:'a',sha256:'b',clock:{limit:600000},saves:[{hash:'a',ms:200,reason:'input',eligible:true},{hash:'b',ms:600000,eligible:true},{hash:'c',ms:600001,eligible:false}]};
 assert.equal(latest(record,'a',600000),600);
 assert.throws(()=>latest({...record,sha256:'c'},'a',600000));
 assert.throws(()=>latest(record,'other',600000));
});
test('a missing check, stale input or unsuccessful build cannot pass',()=>{
 const c=read('calibration/r03');assert(check(c,0).pass);assert(!check(c,1).pass);assert(!check(c,null).pass);
 const copy=structuredClone(c);copy.key.plan.links.pop();assert.throws(()=>check(copy,0));
 c.evidence.lint.ok=null;c.status='UNKNOWN';assert(!check(c,0).pass);
 delete c.evidence.endpoints.links['web-uses-host'].roundTrip;assert.throws(()=>check(c,0));
});
test('diagnostic, direct cast and valid caller are distinct',()=>{
 const diagnostic=check(read('calibration/r08'),0),cast=check(read('calibration/r09'),0);
 for(const row of [diagnostic,cast]){
  assert(!row.pass);assert.deepEqual(row.failed,['hubTypes']);assert(row.links['hub-uses-drawing'].panel);
 }
 assert.deepEqual([diagnostic.added,diagnostic.casts,cast.added,cast.casts],[1,0,0,1]);
 assert(check(read('calibration/r19'),0).pass);
});
test('both sides of each link fail independently',()=>{
 const c=read('controls/mutations');assert.deepEqual(Object.keys(c),['web','host','drawing','hub','notation','backend']);
 for(const v of Object.values(c))assert.equal(v.result.ok,false);
 assert.match(c.web.result.detail,/canvasChanged/);assert.match(c.host.result.detail,/orders/);
 assert.match(c.drawing.result.detail,/parseLensReply is not a function/);assert.match(c.hub.result.detail,/expect\(element\)/);
 assert(c.notation.result.propagated);assert(!c.backend.result.propagated);
 assert.equal(c.notation.result.present.hash,c.notation.result.sourceHash);
 assert.notEqual(c.notation.result.original,c.notation.result.sourceHash);
 assert.equal(c.backend.result.original,c.backend.result.sourceHash);assert.equal(c.backend.result.present.hash,null);
});
test('the UI can show a reply that the block schema rejects',()=>{
 const {cases}=read('holdout/original');
 assert.deepEqual(cases.map(c=>[c.accepts.lens,c.accepts.block,c.shown]),[[true,true,true],[true,false,true]]);
});
test('all assigned starts count, including blocked and unchanged patches',()=>{
 const report=score();assert.deepEqual(report,read('report'));
 assert.equal(report.rows.length,12);
 for(const model of report.models){
  const group=report.rows.filter(r=>r.model===model),total=report.totals[model];
  assert.equal(new Set(group.map(r=>r.from)).size,4);assert.equal(total.gate+total.blocked,4);
  assert.equal(report.totals.Haiku.ready+total.repairs.gained.length-total.repairs.lost.length,total.ready);
  assert.equal(report.totals.Haiku.delivered+total.deliveries.gained.length-total.deliveries.lost.length,total.delivered);
  for(const r of group){
   assert.equal(r.delivered,Boolean(r.pass&&r.audit.valid&&r.follow?.audit.valid&&r.follow?.pass&&r.follow?.audit.label));
   if(!r.changed)assert(!r.pass);
   if(!r.pass)assert.equal(r.follow,null);
  }
 }
});
