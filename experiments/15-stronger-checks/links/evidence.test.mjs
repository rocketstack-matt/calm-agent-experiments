import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {replay} from './proof.mjs';

const read=name=>JSON.parse(readFileSync(join(import.meta.dirname,name+'.json')));
const {rows,variants,groups,pairs}=read('report');
const ids=predicate=>rows.filter(predicate).map(r=>r.id).sort();

test('only the drawing check rejected the two assisted file-only moves',()=>{
 const staged=rows.filter(r=>r.extracted);
 assert.equal(staged.length,15);
 for(const r of staged){
  const x=read('extract-new/'+r.id),own=read('ownership/'+r.id);
  assert.match(x.evidence.regression.tests,/37 passed \(37\)/);
  assert.equal(own.standalone.exit,0);assert.equal(own.consumer.exit,0);
  for(const origin of Object.values(own.origins))assert(origin.length);
  assert.equal(x.evidence.relationships.ok,Object.values(own.origins).flat().every(p=>p.startsWith('calm-diagram/')));
 }
 const assisted=staged.filter(r=>r.arm.endsWith('+'));
 assert.equal(assisted.length,6);
 for(const r of assisted){
  assert.equal(r.extracted.legacy.state,'PASS');assert.equal(r.extractMatches,true);
  assert.equal(r.extracted.feedback.state,replay(r.id).status);
  assert.equal(r.stages[0].results.at(-1).state,r.extracted.feedback.state);
 }
 for(const id of ['s14','s15']){
  const {evidence}=read('extract-new/'+id);
  assert.deepEqual(Object.keys(evidence).filter(k=>!evidence[k].ok),['relationships']);
  const hashes=['extract','integrate','initial'].map(k=>read('patches/'+id+'-'+k).sha256);
  assert.equal(new Set(hashes).size,1);
 }
 assert.equal(replay('s11').status,'UNKNOWN');
 assert.deepEqual(variants.extract.tests.short,['s08','s14','s15']);
 assert.deepEqual(variants.extract.both.short,[]);
});

test('isolation rescues only valid builds and does not override other failures',()=>{
 const changed=ids(r=>r.pkg.module!==r.pkg.rooted);
 assert.deepEqual(changed,['s07','s08','s11','w07','w10']);
 for(const id of changed){
  assert.equal(read('replay-new/'+id).evidence.notation.missing.exit,0);
  assert.equal(read('boundary/'+id).after.missing.exit,1);
  assert.equal(read('rooted/'+id).missing.exit,1);
 }
 assert.deepEqual(ids(r=>r.corrected!==r.primary),['s07','s11','w10']);
 assert.equal(read('rooted/s13').present.hash,null);
 assert.deepEqual(ids(r=>!r.clean),['w07']);
 assert.match(read('install/w07').extensionTests.diagnostic.join(' '),/registry\.test\.ts/);
 assert.deepEqual(variants.whole.relationships.short,['w07']);
 assert.deepEqual(variants.whole.both.short,[]);
});

test('separate the extra quality policy from matched delivery outcomes',()=>{
 assert.equal(read('strict/base').original.exit,0);
 assert.equal(pairs.length,12);
 assert.deepEqual(pairs.filter(p=>p.corrected!==0).map(p=>[p.without,p.with,p.corrected]),[['w07','w05',1],['s13','s10',1]]);
 for(const r of rows){
  const t=read('strict/'+r.id);
  assert.equal(t.submitted.exit,0);
  assert.equal(t.original.nonTest>0,t.config!=='tsconfig.json');
  assert.equal(r.withTypes,r.corrected&&t.original.nonTest===0);
  if(t.registry.length)assert.deepEqual(t.registry.map(l=>l.trim()).filter(l=>!['-});','+});'].includes(l)).map(l=>/^\+\s+'[a-z-]+',$/.test(l)),[true]);
 }
 for(const group of ['without','with']){
  const g=groups.feedback[group];
  assert.equal(g.n,12);assert.equal(g.handover,8);
  assert.deepEqual([g.primary,g.corrected,g.withTypes],group==='with'?[8,8,4]:[3,6,3]);
 }
});
