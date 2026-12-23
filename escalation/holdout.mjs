import fs from 'node:fs';
import {join} from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import Ajv from 'ajv/dist/2020.js';
import formats from 'ajv-formats';
import {sha} from './plan.mjs';
const lab=import.meta.dirname,root=process.env.CANVAS_RUNS,id=process.argv[2];
const original=id==='original',prior=id.startsWith('r');
const cwd=join(root,original?'holdout-base':prior?'pre-'+id:`check-${id}-extract`);
if(original&&!fs.existsSync(cwd))execFileSync('bash',[join(lab,'seed.sh'),'holdout-base']);
const read=f=>fs.readFileSync(f,'utf8');
const hash=sha(execFileSync('git',['diff','--cached','--full-index','--binary','HEAD'],{cwd,maxBuffer:32e6}));
assert.equal(hash,original?sha(''):sha(read(join(lab,prior?'start':'patches',id+'-extract.patch'))));
execFileSync('git',['diff','--quiet'],{cwd});
const ajv=new Ajv({strict:false});formats(ajv);
const schema=name=>ajv.compile(JSON.parse(read(join(root,'base/calm-hub/src/main/resources/META-INF/calm-extensions/schema/0/',name+'.schema.json'))));
const lens=schema('lens'),blocks=schema('blocks');
const fixture=read(join(lab,'panel.tsx'));
const check='Read from revision 42';
const cases=[];
for(const text of ['17039',17039]){
 const block={type:'alert',tone:'warning',text};
 const value={hubApi:0,kind:'graph',graph:{nodes:[{id:'orders',label:'Order status',calm:['orders']}]},panels:[{title:'Migration',blocks:[block]}]};
 const accepts={lens:lens(value),block:blocks({hubApi:0,blocks:[block]})};
 assert.equal(accepts.lens,true);assert.equal(accepts.block,typeof text==='string');
 let test=fixture.replace(`text:'${check}'`,`text:${JSON.stringify(text)}`).replace(check,'17039');
 if(original)test=test.replace('calm-diagram/src/lens/core.json','calm-hub/src/main/resources/META-INF/calm-extensions/notations/core.json');
 const file='src/holdout-'+process.pid+'.test.tsx',path=join(cwd,'calm-hub-ui',file);
 fs.writeFileSync(path,test,{flag:'wx'});
 try{
  const p=spawnSync('npm',['test','-w','calm-hub-ui','--',file,'--maxWorkers=1'],{cwd,encoding:'utf8',timeout:90000,maxBuffer:16e6,env:{...process.env,NO_COLOR:'1'}});
  const output=(p.stdout+'\n'+p.stderr).replaceAll(cwd,'<repo>').replace(/\x1b\[[0-9;]*m/g,'');
  const shown=p.status===0&&/Tests\s+1 passed/.test(output);
  const detail=output.split('\n').filter(l=>/Error|Test Files|Tests |Expected|Received|cannot|[Rr]eply|alert/.test(l)).slice(0,13).map(l=>l.slice(0,190));
  cases.push({text,accepts,shown,exit:p.status,detail});
 }finally{fs.unlinkSync(path)}
}
fs.mkdirSync(join(lab,'holdout'),{recursive:true});
fs.writeFileSync(join(lab,'holdout',id+'.json'),JSON.stringify({id,hash,cases},null,2)+'\n',{flag:'wx'});
console.log(id,cases.map(x=>x.shown));
