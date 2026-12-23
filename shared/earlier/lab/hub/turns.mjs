import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {read} from './design.mjs';
import {packet,jobs,initial,models,tracks} from './tasks.mjs';
export const preparing=process.argv.includes('--prepare');
export const extended=process.argv.includes('--extended');
export const answerFile=extended?'extended-answers.json':process.argv[1].endsWith('route-test.mjs')?'route-answers.json':'answers.json';
const dir='.amp/in/orb-backup/factory/';
const stored=preparing?null:JSON.parse(read(answerFile));
export const used={},queue=[];
export function turn(idx,m,j,phase,prompt){
  const id=[idx,m,j,phase&&extended?phase+3:phase].join('-');
  const request={model:models[tracks[idx].model],reasoningEffort:'medium',maxTokens:phase===0?1024:extended?6000:2048,prompt};
  const file=dir+id+'.json';
  if(preparing&&!existsSync(file)){
    if(!queue.some(x=>x.id===id))queue.push({id,request});return null;
  }
  const rec=preparing?JSON.parse(readFileSync(file,'utf8')):stored[id];
  assert.deepEqual(rec.request,request,id);assert.equal(typeof rec.answer,'string');used[id]=rec;
  return rec.answer;
}
export function publish(){
  if(!preparing){assert.deepEqual(used,stored);return}
  // Shuffle the requests reproducibly, changing order for each wave.
  let seed=892+Object.keys(used).length;
  for(let j=queue.length-1;j>0;j--){seed=seed*48271%2147483647;const i=seed%(j+1);[queue[i],queue[j]]=[queue[j],queue[i]]}
  writeFileSync(dir+'queue.json',JSON.stringify(queue));
  console.log('Read',Object.keys(used).length,'queued',queue.length);
}
export function choose(idx,m,j){
  const {arm}=tracks[idx],job=jobs[m-1][j];
  const {plan}=packet(m,arm,initial,job);
  return plan?turn(tracks.findIndex(t=>t.model===tracks[idx].model&&t.arm==='lookup'),m,j,0,plan):'';
}
if(process.argv.includes('--plans')){
  for(const [index] of tracks.entries())for(const [month,teams] of jobs.entries())for(const [j] of teams.entries())choose(index,month+1,j);
  publish();
}
