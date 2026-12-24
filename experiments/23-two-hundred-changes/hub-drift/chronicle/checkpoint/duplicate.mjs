// Diagnostic only, after observing divergent implementations. See ADR 0024, #4170.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {hash} from '../read.mjs';
const target='https://example.org/banking/versions/1.0.0';
const trials=[[[target],true],[[target,target],true],[[target,target,'card'],false],[['card','card'],false]];
const runner=`
import {readFileSync} from 'node:fs';
const {source,inputs}=JSON.parse(readFileSync(0,'utf8'));
const {adapt}=await import('data:text/javascript;base64,'+source);
const results=inputs.map(x=>adapt(x,{}));
console.log(JSON.stringify({results,inputs}));`;
const report=[];
for(const chain of ['00','01','02','10','11','12','20','21','22']){
  const folder=join(import.meta.dirname,'../study',chain,'code/200');
  const source=readFileSync(join(folder,'adapter.mjs'));
  assert.equal(hash(source),JSON.parse(readFileSync(join(folder,'receipt.json'))).outputs['adapter.mjs']);
  const inputs=trials.map(([list])=>({op:'read',item:{target,'applies-to':list}}));
  const p=spawnSync('unshare',['-Urn','--',process.execPath,'--permission','--max-old-space-size=64','--input-type=module','-e',runner],{
    input:JSON.stringify({source:source.toString('base64'),inputs}),env:{PATH:'/usr/bin:/bin'},encoding:'utf8',timeout:3000});
  assert.equal(p.status,0,p.stderr);
  const actual=JSON.parse(p.stdout);
  assert.deepEqual(actual.inputs,inputs);
  trials.forEach(([list,expected],i)=>report.push({chain,list,expected,got:actual.results[i],ok:actual.results[i]===expected}));
}
console.log(JSON.stringify(report,null,2));
