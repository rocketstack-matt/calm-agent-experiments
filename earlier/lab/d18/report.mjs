import assert from 'node:assert/strict';
import {allocation,control,direction,hash,paths,pin,read} from './setup.mjs';

const json=name=>JSON.parse(read(name+'.json'));
const modelNames={'anthropic/claude-haiku-5-5':'Haiku','anthropic/claude-sonnet-5-6':'Sonnet','openai/gpt-6.2-sol':'Sol'};
assert.equal(hash(read('../field/'+allocation.patch)),allocation.patchHash);
const labels=record=>record.cases.map(c=>[c.group,c.name]);
const reference=json('../field/5d48f1004');
assert.equal(reference.cases.length,105);
assert(reference.cases.every(c=>c.pass));
const previous=json('original-callers');
const previousPaged=json('../field/next-list');
assert.equal(previous.length,20);
assert.deepEqual(previous.map(({id,paged:{diagnostic,...rest}})=>({id,...rest})),previousPaged);
const calls=json('callers');
assert.deepEqual(calls.slice(0,2),previous.slice(0,2));
assert.deepEqual(calls.slice(2).map(c=>c.id),paths.map(p=>p.id));
for(const name of ['without','with','proposal']){
  const result=json(name+'-validation');
  assert(!result.hasErrors&&!result.hasWarnings);
}
for(const file of ['d18-diff','proposal-diff'])assert.deepEqual(json(file).nodesModified.map(change=>change.original['unique-id']),['rest']);
const policy=json('policy');
assert.deepEqual(policy.results.map(r=>r.id),calls.map(r=>r.id));
const rows=paths.map(p=>{
  const {id,format,d18}=p;
  const label=id+'-r2',r=json(label),cap=json(label+'.capture'),suite=json(id+'-suite'),later=json(id+'-later');
  const patch=read(label+'.patch');
  assert.equal(r.label,label);
  for(const record of [cap,suite,later])assert.equal(record.id,id);
  assert.equal(hash(patch),cap.patchHash);
  assert.equal(patch.match(/^diff --git /gm)?.length,cap.files.length);
  const model=modelNames[p.model];assert(model);
  if(r.cases)assert.deepEqual(labels(r),labels(reference));
  if(suite.ok){assert(suite.totals[0]>0);assert.deepEqual(suite.totals.slice(1,3),[0,0])}
  const passed=r.cases?.filter(c=>c.pass).length??null;
  const current=r.integration.ok&&passed===105&&suite.ok;
  assert.equal(later.revisions,27);assert.equal(later.changed,50);
  if(later.build){
    assert.equal(later.passed+later.failed.length,105);
    assert.deepEqual(later.regressed,later.failed.filter(c=>r.cases.some(a=>a.pass&&a.name===c.name&&a.group===c.group)));
  }
  const {paged,unpaged}=calls.find(c=>c.id===id);
  for(const c of [paged,unpaged]){
    assert.equal(c.outcome,c.message?'compile':c.inclusive[1].archived===true?'automatic':'silent');
    if(c.message)assert(c.diagnostic.includes('ArchivedItems.visible'));
    else assert.equal(c.inclusive[1].id,'2');
  }
  const strict=policy.results.find(c=>c.id===id);
  assert.equal(strict.guide,strict.calm);
  assert.equal(strict.calm,[paged,unpaged].every(c=>c.outcome==='automatic')?'pass':'review');
  return {id,model,format,d18,book:direction(p),current,build:r.integration.ok,passed,misses:r.cases?.filter(c=>!c.pass)??[],
    suite:suite.ok,tests:suite.totals,files:cap.files.length,edits:cap.edits?.length??null,
    paged:paged.outcome,unpaged:unpaged.outcome,strict:strict.calm,later:later.passed??null,conflicts:later.conflicts.length,regressed:later.regressed?.length??null};
});
const pairs=Object.values(modelNames).flatMap(model=>['guide','calm'].map(format=>{
  const pair=rows.filter(r=>r.model===model&&r.format===format);
  assert.equal(pair.length,2);
  const lookup=state=>pair.find(r=>r.d18===state).id;
  return {model,format,without:lookup('without'),with:lookup('with')};
}));
const count=(set,fn)=>set.filter(fn).length;
const summary=set=>({size:set.length,current:count(set,r=>r.current),
  automatic:count(set,r=>r.paged==='automatic'),compile:count(set,r=>r.paged==='compile'),silent:count(set,r=>r.paged==='silent'),
  eligible:count(set,r=>r.current&&r.paged!=='silent'),adjacentSilent:count(set,r=>r.unpaged==='silent'),
  strict:count(set,r=>r.strict==='pass'),
  later:count(set,r=>r.later===105),regressions:count(set,r=>r.regressed>0)});
const sets=Object.fromEntries(['with','without','calm','guide'].map(key=>[key,summary(rows.filter(r=>r.d18===key||r.format===key))]));
const older=previous.slice(2);
const prior={size:older.length,adjacentSilent:count(older,r=>r.unpaged.outcome==='silent')};
const source=json('../field/t06-r1');
assert.deepEqual(labels(source),labels(reference));
const initial=count(source.cases,c=>c.pass);
const migrations=json('migrations');
assert.deepEqual(migrations.map(r=>r.id),rows.filter(r=>r.paged==='compile').map(r=>r.id));
for(const result of migrations){
  assert.equal(result.marker,true);
  if(result.noop)assert.equal(result.noopMarker,'absent');
}
console.log(JSON.stringify({pin,initial,control,prior,proposal:policy.rule,migrations,total:summary(rows),sets,pairs,rows},null,2));
