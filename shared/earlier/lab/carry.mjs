// Counterfactual: keep each October client implementation, add upstream edits, retest.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {output,unpack} from './prepare.mjs';
import {probe} from './probes.mjs';

const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)));
const {hub,pin}=load('drift');
const {tasks}=load('results');
const [entry,...references]=hub.paths,dir=join(output,'hub');
const runs=[];
for(const sha of [...hub.history.map(row=>row.sha),pin]){
  const run='carry-'+sha,root=join(dir,run),client=join(root,entry);
  unpack(sha,root,['shared/src',...references]);
  try{
    const actual=readFileSync(client),original=join(root,'actual.ts');
    writeFileSync(original,actual);
    const scores=[];
    for(const {id,arm,results} of tasks.hub.records){
      // Compare each alternative with the integrated client, not its pre-fix parent.
      const {status,stdout:text,stderr}=spawnSync('git',['merge-file','-p',join(dir,id,entry),join(dir,'merged',entry),original]);
      if(status!==0){
        assert(status>0&&status<=127&&text.includes('<<<<<<< '),stderr.toString());
        scores.push({id,arm,conflicts:status});
        continue;
      }
      if(id==='merged')assert(text.equals(actual));
      writeFileSync(client,text);
      const rows=await probe('hub',run);
      if(sha===hub.history[0].sha)assert.deepEqual(JSON.parse(JSON.stringify(rows)),results);
      scores.push({id,arm,total:rows.length,failures:rows.filter(r=>!r.pass).map(r=>r.name),example:rows[0].actual.result});
    }
    runs.push({sha,scores});
  }finally{rmSync(root,{recursive:true});}
}
console.log(JSON.stringify(runs,null,2));
