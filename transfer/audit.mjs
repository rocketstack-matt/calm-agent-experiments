import assert from 'node:assert/strict';
import {focus} from './focus.mjs';
import {read,load,paths,filename,models} from './study.mjs';
const checks=load('checks.json'),readers=load('readers.json'),short=load('short-results.json'),scores=load('cost.json');
const docs=load('answers.json'),follow=load('short-answers.json');
assert.equal(Object.keys(docs).length,170);assert.equal(Object.keys(follow).length,36);
for(const [k,v] of Object.entries({...docs,...follow})){assert(v.answer.trim(),k);assert(scores.costs[k]);assert(models.includes(v.request.model))}
assert.equal(readers.length,84);assert.equal(short.length,36);
assert.equal(checks.rows.length,12);assert.equal(checks.graphs.length,48);
assert.equal(checks.graphs.filter(x=>x.same).length,48);
assert.equal(checks.rows.filter(x=>!x.failed.length).length,10);
assert.equal(checks.rows.filter(x=>x.misses.length).length,0);
assert.equal(load('authors.json').length,84);
assert.equal(load('authors.json').filter(a=>a.failure).length,2);
assert.equal(load('hub-results.json').flatMap(r=>r.rows).length,18);
for(const p of paths){
  const anchor=read(filename(p,7)).trim();
  const rows=readers.filter(r=>r.condition==='full'&&r.t===7&&r.id===p.id);
  assert.equal(rows.length,3);assert.equal(new Set(rows.map(r=>r.model)).size,3);
  for(const row of rows)assert(docs[row.key].request.prompt.includes(anchor));
  if(p.arm!=='calm')continue;
  assert.equal(focus(anchor),read(p.id+'-compact.txt').trim());
  assert.equal(focus(anchor,['alerts']),read(p.id+'-small.txt').trim());
  for(const [root,expected] of Object.entries(checks.targets)){
    const result=focus(anchor,[root]).split('\n')[1].split(': ')[1].slice(0,-1).split(', ');
    assert.deepEqual(result.sort(),expected.slice().sort());
  }
  assert.throws(()=>focus(anchor,['index']),/Unknown/);
  const duplicate=JSON.parse(anchor);duplicate.nodes.push(duplicate.nodes[0]);assert.throws(()=>focus(JSON.stringify(duplicate)),/duplicate/);
  const broken=JSON.parse(anchor);broken.nodes.shift();assert.throws(()=>focus(JSON.stringify(broken)),/Unresolved/);
  const controls=JSON.parse(anchor);controls.nodes[0].controls={};assert.throws(()=>focus(JSON.stringify(controls)),/unsupported/);
}
for(const group of ['latest','wide','full-journal','full-manual','full-index','full-calm']){
  const rows=readers.filter(r=>r.key.startsWith(group)&&r.t===7);
  assert.equal(rows.length,9);console.log(group,rows.filter(r=>!r.failed.length).length,'exact,',126-rows.flatMap(r=>r.failed).length,'/ 126');
}
for(const t of [2,3,6,7]){
  const rows=readers.filter(r=>r.t===t&&r.key.startsWith('full-journal'));
  assert.equal(rows.length,9);assert.equal(rows.flatMap(r=>r.stableErrors).length,6);
}
assert.equal(short.filter(r=>r.failed.length).length,0);console.log('Three model families, 12 histories and all focused outputs reconciled.');
