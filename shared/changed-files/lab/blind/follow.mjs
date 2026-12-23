import {load,requests,wave} from './study.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
// Sensitivity: repeat the affected model's full block, not just the missing responses.
const repeat=requests().filter(r=>r.m===0).map(r=>({...r,id:r.id+'-high',request:{...r.request,maxTokens:8000}}));
wave(repeat,'repeat');
const {allocation,records}=load('review-inputs');
for(let j=0;j<3;j++){
  const {order,direction}=allocation[3+j];
  const caller=allocation[6+j].direction.split('\n');
  const add=caller.filter(r=>r.startsWith('D18 '));
  assert.equal(add.length,1);
  const texts=[direction+'\n'+add[0],caller.filter(r=>!r.startsWith('D18 ')).join('\n')];
  for(const [i,text] of texts.entries()){
    const out='.amp/in/orb-backup/blind-work/p'+(13+j+3*i)+'/';
    if(process.argv.includes('--queue')){
      mkdirSync(out,{recursive:true});
      writeFileSync(out+'direction.txt',text);
      for(const [k,label] of ['X','Y'].entries())writeFileSync(out+label+'.patch',records[order[k]]);
    }
  }
}
