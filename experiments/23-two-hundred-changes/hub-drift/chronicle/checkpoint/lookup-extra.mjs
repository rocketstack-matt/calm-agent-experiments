// Exploratory, after reading the submissions. Does a partial preference select a wrong file?
// RegistryLookup.java at c5457141, lines 24–42. The seven registered probes are unchanged.
import fs from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {hash} from '../read.mjs';
import assert from 'node:assert/strict';

const a={key:'north/book.json',path:'north',variant:''};
const b={key:'book.red.json',path:'',variant:'red'};
const c={key:'north/book.red.json',path:'north',variant:'red'};
const cases=[
  ['both files in one folder',[a,c],{},null],
  ['both files have one variant',[b,c],{},null],
  ['supply the folder',[a,c],{path:'north'},a.key],
  ['supply the variant',[b,c],{variant:'red'},b.key],
  ['sole tagged file',[c],{},c.key],
];
const runner=`
import {readFileSync} from 'node:fs';
const {source,files,x}=JSON.parse(readFileSync(0,'utf8'));
const {adapt}=await import('data:text/javascript;base64,'+source);
const calls=[];
const result=adapt(x,{files:stem=>{calls.push(stem);return structuredClone(files)}});
console.log(JSON.stringify({result,calls,x}));`;
const report=[];
for(const chain of ['00','01','02','10','11','12','20','21','22']){
  const folder=join(import.meta.dirname,'../study',chain,'code/125');
  const read=f=>fs.readFileSync(join(folder,f));
  const source=read('adapter.mjs');
  assert.equal(hash(source),JSON.parse(read('receipt.json')).outputs['adapter.mjs']);
  for(const [name,files,tags,expected] of cases){
    const x={stem:'book',...tags};
    const p=spawnSync('unshare',['-Urn','--',process.execPath,'--permission','--max-old-space-size=64','--input-type=module','-e',runner],{
      input:JSON.stringify({source:source.toString('base64'),files,x}),env:{PATH:'/usr/bin:/bin'},encoding:'utf8',timeout:3000});
    assert.equal(p.status,0,p.stderr);
    const actual=JSON.parse(p.stdout);
    assert.deepEqual(actual.x,x);
    assert.deepEqual(actual.calls,['book']);
    report.push({chain,name,expected,got:actual.result,ok:actual.result===expected});
  }
}
console.log(JSON.stringify(report,null,2));
