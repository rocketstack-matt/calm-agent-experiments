import fs from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {judge} from '../judge.mjs';
import {hash,events} from '../read.mjs';
import {assignment,frozen} from '../station.mjs';
const dir=import.meta.dirname,root=join(dir,'..'),store=join(root,'study');
const read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p));
assert.deepEqual(frozen(),json(join(root,'freeze.json')));
const history=new Map(),branch=new Map(),seen=new Set();
let checked=0,invalid=0,tests=0;
const log=events(join(store,'waves.jsonl'));
for(let i=1;i<log.length;i+=2){
  const {codes}=log[i-1],{ids}=log[i];assert.equal(ids.length,codes.length);
  for(const [j,id] of codes.entries()){
    assert(!seen.has(ids[j]));seen.add(ids[j]);
    const chain=id.slice(0,2),a=assignment(chain,+id.slice(2,5),({c:'code',f:'fork'})[id[5]]??'write');
    const folder=join(store,chain,a.kind,a.step),r=json(join(folder,'receipt.json'));
    assert.equal(r.agent,ids[j]);assert.equal(r.model,a.model);
    const state=a.kind==='fork'?branch:history;
    const prev=state.get(chain)??history.get(chain)??{n:0,hash:hash(read(join(root,'start',a.record)))};
    assert.equal(prev.n,a.last);assert.equal(r.record,prev.hash);
    if(a.kind!=='code'){
      const p=join(folder,a.record),sha=hash(read(p));
      assert.equal(r.outputs[a.record],sha);state.set(chain,{n:a.n,hash:sha});
      if(a.n===136)branch.set(chain,state.get(chain));
      if(a.record.endsWith('.json')){
        const out=join(dir,'validation',sha+'.json');
        if(!fs.existsSync(out)){
          const run=spawnSync('unshare',['-Urn','--',process.execPath,'--disable-warning=DEP0040','cli/dist/index.js','validate','--strict','-a',p,'-o',out],{encoding:'utf8',timeout:30000});
          if(!fs.existsSync(out))throw Error(`${id}: ${run.stderr} ${run.stdout}`);
          checked++;
        }
        if(json(out).hasErrors||json(out).hasWarnings)invalid++;
      }
    }
    if(a.kind!=='write'){
      const code=read(join(folder,'adapter.mjs'));assert.equal(hash(code),r.outputs['adapter.mjs']);
      const out=join(dir,'code',a.n===25?chain+'.json':id+'.json');
      if(!fs.existsSync(out)){
        const result=judge(a.step,code);fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});tests++;
      }
    }
  }
}
console.log({sealed:seen.size,checked,invalid,tests});
