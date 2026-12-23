import {join,resolve} from 'node:path';
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {trials,inputs,isJava} from './later.mjs';
import {question} from './edits.mjs';
import {start,lookup,implementation,test} from './local-agent.mjs';

export const models={haiku:'anthropic/claude-haiku-5-5',sonnet:'anthropic/claude-sonnet-5-5',sol:'openai/gpt-6.2-sol'};
export const settings={reasoningEffort:'medium',maxTokens:2048};
export const runs=[];
for(const task of [3,0,1,2,4])for(let n=1;n<=(isJava(trials[task])?3:1);n++){
  for(const arm of Object.keys(inputs))for(const model of Object.keys(models)){
    runs.push({model,arm,n,task,kind:'slot'});
  }
}
for(let n=1;n<=3;n++)for(const arm of Object.keys(inputs))for(const model of Object.keys(models)){
  runs.push({model,arm,n,task:3,kind:'code'});
}
export function next(r,turns){
  if(r.kind==='slot')return turns.length?null:question(trials[r.task],r.arm);
  const intro=start(r.arm);
  if(!turns.length)return intro;
  const choice=turns[0].trim();
  if(!/^[ABC]$/.test(choice))return null;
  const edit=intro+'\nYour choice: '+choice+'\n\n'+lookup(choice)+'\n'+implementation;
  if(turns.length===1)return edit;
  return turns.length===2?edit+'\nYour edit:\n'+turns[1]+'\n'+test:null;
}
export function buildQueue(dir){
  const queue=[];
  for(const [index,r] of runs.entries()){
    const turns=[];
    let prompt;
    while((prompt=next(r,turns))!==null){
      const id=`${index}-${turns.length}`,path=join(dir,id+'.json');
      const request={model:models[r.model],...settings,prompt};
      if(!existsSync(path)){
        queue.push({id,request});
        break;
      }
      const record=JSON.parse(readFileSync(path,'utf8'));
      if(JSON.stringify(request)!==JSON.stringify(record.request))throw Error('Prompt mismatch '+id);
      turns.push(record.answer);
    }
    if(prompt===null)r.turns=turns;
  }
  return queue;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const dir=resolve('.amp/in/orb-backup/named');
  mkdirSync(dir,{recursive:true});
  const q=buildQueue(dir);
  writeFileSync(join(dir,'queue.json'),JSON.stringify(q));
  console.log(runs.length-q.length,'complete;',q.length,'next turns');
  if(!q.length)writeFileSync(join(dir,'named-answers.json'),JSON.stringify({models,settings,runs},null,2));
}
