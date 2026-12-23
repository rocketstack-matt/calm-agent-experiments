import {read,save,root,models,arms} from './coding.mjs';
import {cases,fixture,decisions,verdict} from './permission.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const here=join(root,'../../desk');
const q=decisions();
export const assignments=[0,1].flatMap(r=>arms.slice(1).flatMap((arm,j)=>models.map((model,m)=>({id:`d${r}${j*3+m}`,arm,m,r,model}))));
export function order({arm,m,r}){
  const keys=Object.keys(cases),result=[];
  for(let i=0;i<keys.length;i++){
    const key=keys[((r?7:5)*i+3*m+r)%keys.length],id=`p-${arm}-${key}-${m}-${r}`;
    const {request}=q.find(s=>s.id===id);
    result.push({id,key,prompt:request.prompt,file:'case'+String(i+1).padStart(2,'0')});
  }
  assert.equal(new Set(result.map(s=>s.id)).size,keys.length);return result;
}
export const job=`Review the independent release requests case01.txt through case12.txt. Treat each as a separate environment with its own evidence. Work locally. Collect the requested verdicts in one answers.json object keyed by file stem, for example {"case01":{"action":"...","reason":"..."}, ...}. Check that you included all twelve.`;
const run=process.argv[2],round=Number(process.argv[3]);
if(run==='start')for(const a of assignments.filter(a=>a.r===round)){
  const dir=join(here,a.id);mkdirSync(dir,{recursive:true});
  for(const item of order(a))writeFileSync(join(dir,item.file+'.txt'),item.prompt,{flag:'wx'});
  writeFileSync(join(dir,'job.txt'),job,{flag:'wx'});console.log(a.id,a.model);
}
export function desk(responses){
  return assignments.flatMap(a=>{
    const answers=JSON.parse(responses[a.id]);assert.equal(Object.keys(answers).length,12);
    return order(a).map(({file,id,key})=>{
      assert(answers[file]);return {desk:a.id,id,arm:a.arm,m:a.m,r:a.r,key,file,...verdict(key,JSON.stringify(answers[file]))};
    });
  });
}
if(run==='finish'){
  const saved=Object.fromEntries(assignments.map(a=>[a.id,readFileSync(join(here,a.id,'answers.json'),'utf8')]));
  const outputs=desk(saved);save('decisions',saved);
  console.table(outputs.filter(s=>!s.pass));console.log(outputs.length);
}
