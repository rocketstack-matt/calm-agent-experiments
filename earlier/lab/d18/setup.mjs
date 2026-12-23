import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {parse} from '../hub/design.mjs';

export const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
export const hash=text=>createHash('sha256').update(text).digest('hex');
export const allocation=JSON.parse(read('allocation.json'));
export const {pin,entries:paths}=allocation;
export const direction=p=>p.d18+(p.format==='calm'?'.architecture.json':'.md');
assert.equal(hash(read('NextList.java')),allocation.callerHash);
assert.equal(hash(read('probe.mjs')),allocation.probeHash);
assert.equal(paths.length,12);
assert.equal(new Set(paths.map(p=>[p.model,p.format,p.d18].join(':'))).size,12);
for(const p of paths){
  const task=read(p.id+'-r2.txt');
  assert.equal(hash(task),p.briefHash);
  assert.equal(task.replace('direction.json','direction.md'),read('t01-r2.txt'));
  assert.equal(hash(read(direction(p))),p.directionHash);
}
const graph=state=>{
  const g=parse(read(state+'.md'),'guide');
  assert.deepEqual(g,parse(read(state+'.architecture.json'),'calm'));
  return g;
};
const full=graph('with');
export const control=full.rules.pop();
assert.equal(control.id,'D18');
assert.equal(control.node,'rest');
assert.equal(control.state,'live');
assert.deepEqual(full,graph('without'));
