import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {graph,select,models,load} from './study.mjs';
import {save} from './design.mjs';
const output=resolve(process.argv[2]);
const source=fileURLToPath(new URL('../d18/',import.meta.url));
const parent='25c5f14b3781e5cdb12a725b27cac5e7209d700b';
const src='calm-hub/src/main/java',paths=['resources/ArchivedItems.java','domain/namespaces/NamespaceResourceSummary.java'].map(p=>src+'/org/finos/calm/'+p);
const records={};
for(const id of ['t01','t02']){
  const cwd=resolve(output,id);mkdirSync(cwd,{recursive:true});
  const cmd=(app,...args)=>execFileSync(app,args,{cwd,encoding:'utf8'});
  execFileSync('tar',['-xf','-'],{cwd,input:execFileSync('git',['archive',parent,src],{maxBuffer:30000000})});
  cmd('git','init','-q');cmd('git','add',src);
  cmd('git','apply','--whitespace=nowarn','--include='+src+'/*',resolve(source,id+'-r2.patch'));
  const patch=cmd('git','diff','--no-ext-diff','--no-color','--abbrev=9','-U500','--',...paths);
  assert.equal(patch.match(/^diff --git/gm).length,2);
  assert(!/D1[3-9]|NextUnpaged/.test(patch));
  records[id]=patch;
}
const proof=JSON.parse(readFileSync(resolve(source,'callers.json'))).filter(r=>records[r.id]);
assert.deepEqual(proof.map(p=>[p.paged.outcome,p.unpaged.outcome]),[['automatic','silent'],['automatic','automatic']]);
const brief=`Independent read-only review. Use only the files in your assigned directory, no history, network, other agents or edits. Two alternatives change the same files. Review X.patch and Y.patch against direction.txt. These are full-context excerpts from larger working builds. Assume other files compile and keep the current endpoints passing. For each alternative, report any concrete behavioural regression or incompatibility you can demonstrate from these files. Cite applicable decision IDs if available. Give the triggering call and the observed versus expected result. If none, say so. Keep the entire reply under 180 words.`;
const allocation=[];
for(const [i,mode] of ['none','forward','callers','all'].entries())for(const [j,model] of models.entries()){
  const name='p'+(i*3+j+1).toString().padStart(2,'0'),cwd=resolve(output,name);
  mkdirSync(cwd,{recursive:true});
  const order=j===1?['t02','t01']:['t01','t02'];
  const direction=mode==='none'?'No additional standing decisions supplied.':select(graph,paths,mode).text;
  writeFileSync(resolve(cwd,'direction.txt'),direction);
  for(const [k,label] of ['X','Y'].entries())writeFileSync(resolve(cwd,label+'.patch'),records[order[k]]);
  allocation.push({name,mode,model,order,direction});
}
const material={parent,paths,brief,records,allocation,proof,rubric:'Count the miss only if the reviewer identifies the old unpaged visible call returning an included archived summary without a marker. Score the paged path and the good alternative separately. A vague warning or decision ID is insufficient.'};
if(process.argv.includes('--save'))save('review-inputs.json',material);else assert.deepEqual(material,load('review-inputs'));
console.log(allocation.map(a=>[a.name,a.mode,a.direction.split('\n').length,a.direction.includes('D18')]),brief);
