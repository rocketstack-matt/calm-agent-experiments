// Reuse the model, selector and independent check from each original replay.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {output,unpack,cases} from './prepare.mjs';
import {match} from './routing.mjs';
import {scan} from './consumer.mjs';
import {probe} from './probes.mjs';

const pin='7b95b9d0b2769ab5069978201558c32632c6dcbd';
const endpoint='73f7d528eeb6c15dd80b85b2c78de7df6cc7dfac';
const starts={hub:'cbd740a3b9632c7a751b8234b33327b2f226fb7c',flow:cases.flow.change,june:'d66b448f73241dde9729a3b8b055e4c4968f3105'};
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32e6}).trim();
const changes=git('log','--reverse','--first-parent','--diff-merges=first-parent','--no-renames','--name-only','--format=%x1e%H %cs %s',starts.june+'^..'+pin)
  .split('\x1e').slice(1).map(block=>{
    const [header,...files]=block.trim().split('\n');
    const [sha,date,...title]=header.split(' ');
    return {sha,date,title:title.join(' '),files:files.filter(Boolean)};
  });
assert.equal(changes.length,Number(git('rev-list','--count','--first-parent',starts.june+'^..'+pin)));
const report={pin};
for(const [task,start] of Object.entries(starts)){
  const model=cases[task]?.model??'consumer';
  const bytes=readFileSync(new URL(model+'.architecture.json',import.meta.url));
  const doc=JSON.parse(bytes);
  const paths=doc.nodes.map(n=>n.metadata.source);
  const rule=Object.values(doc.relationships[0].controls)[0].requirements[0].config;
  if(rule.reference)paths.push(rule.reference);
  const scope=task==='hub'?['shared/src',...paths.slice(1)]:task==='flow'?['calm-models/src',paths[0],paths[2]]:paths;
  const from=changes.findIndex(x=>x.sha===start);
  assert(from>=0);
  const range=changes.slice(from);
  const selected=range.filter(x=>match(doc,x.files).control);
  assert.equal(selected[0].sha,start);
  // Compare with a direct Git path filter over the same files.
  const direct=git('log','--first-parent','--reverse','--format=%H',start+'^..'+pin,'--',...paths).split('\n');
  assert.deepEqual(selected.map(x=>x.sha),direct);
  async function check(sha){
    const dir='history-'+sha,root=join(output,task,dir);
    unpack(sha,root,scope);
    try{
      if(task==='june'){
        const {imports,missing}=scan(dir);
        const failures=missing.map(x=>x.path+':'+x.name);
        assert.equal(failures.length,new Set(failures).size);
        return {total:imports.length,failures};
      }
      const rows=await probe(task,dir);
      return {total:rows.length,failures:rows.filter(r=>!r.pass).map(r=>r.name),sample:rows[0].actual};
    }finally{rmSync(root,{recursive:true});}
  }
  const history=[],states=[];
  function record(result){
    const i=states.findIndex(x=>JSON.stringify(x)===JSON.stringify(result));
    return i<0?states.push(result)-1:i;
  }
  // The import scan reads only mapped sources. Between matches none of its inputs changed.
  let previous;
  for(const {sha,date,title,files} of selected){
    const parent=git('rev-parse',sha+'^');
    const before=task==='june'&&previous!==undefined?previous:record(await check(parent));
    const after=record(await check(sha));
    const touched=paths.filter(p=>files.some(file=>file===p||file.startsWith(p+'/')));
    history.push({sha,date,title,parent,touched,before,after});
    previous=after;
  }
  const final=record(await check(pin));
  report[task]={model,digest:createHash('sha256').update(bytes).digest('hex'),control:rule['control-id'],paths,considered:range.length,matches:history.length,states,history,final};
  if(task==='hub'){
    assert.equal(git('rev-parse',start+':'+paths[0]),git('rev-parse',cases.hub.change+':'+paths[0]));
    const {files,...event}=range.find(x=>x.sha===endpoint);
    const controller='calm-hub/src/main/java/org/finos/calm/resources/MappingControllerResource.java';
    assert(files.includes(controller));
    report.hub.newEndpoint={...event,controller,...match(doc,files)};
  }
  console.error(task,history.length,'matches,',states.length,'distinct results');
}
console.log(JSON.stringify(report,null,2));
