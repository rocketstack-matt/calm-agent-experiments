import assert from 'node:assert/strict';
import {focus} from './focus.mjs';
import {read,load,save,orders,paths,filename} from './study.mjs';

// Check whether a slice actually contains the policy, independently of reader accuracy.
const results=[];
for(const p of paths.filter(p=>p.arm==='calm')){
  const doc=read(filename(p,7)).trim();
  const lists=focus(doc,['lists']),mirror=focus(doc,['mirror']);
  assert.match(lists.split('\n')[1],/\bmirror\b/);
  assert.doesNotMatch(lists,/revers/i);
  assert.match(mirror,/^mirror \[entry\] -> .*revers/im);
  assert.match(mirror,/^window \[part\]/m);
  assert.equal(mirror,read(p.id+'-mirror.txt').trim());
  const brief=focus(doc,['archive']);
  assert.equal(brief,read(p.id+'-impact.txt').trim());
  results.push({id:p.id,lists,mirror});
}
const summary={orders,results};
if(process.argv.includes('--save'))save('scope.json',summary);
else assert.deepEqual(summary,load('scope.json'));
console.log(`${results.length} histories: lists names mirror but omits reversal; mirror includes reversal and window.`);
