import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sha} from './plan.mjs';
const file='sandbox/time.json';
const now=()=>Number(process.hrtime.bigint()/1000000n);
export function save(reason){
 if(!fs.existsSync(file))return;
 const {start,limit}=JSON.parse(fs.readFileSync(file));
 const index=resolve(`sandbox/index-${process.pid}`);
 const git=(...args)=>execFileSync('git',args,{env:{...process.env,GIT_INDEX_FILE:index},maxBuffer:32e6});
 let patch;
 try{
  git('read-tree','HEAD');git('add','-A','--','.');patch=git('diff','--cached','--full-index','--binary','HEAD');
 }finally{fs.rmSync(index,{force:true})}
 const ms=now()-start,hash=sha(patch),eligible=ms>=0&&ms<=limit;
 if(eligible)fs.writeFileSync(`sandbox/${hash}.patch`,patch);
 fs.appendFileSync('sandbox/saves.jsonl',JSON.stringify({reason,ms,hash,eligible})+'\n');
 console.error(eligible?`Snapshot ${hash.slice(0,8)}. ${Math.floor((limit-ms)/1000)} seconds left.`:'Deadline passed. No more submissions.');
 return eligible;
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const cmd=process.argv[2];
 if(cmd==='start'&&!fs.existsSync(file)){
  const limit=fs.existsSync('sandbox/ticket.md')?360000:600000;
  fs.writeFileSync(file,JSON.stringify({start:now(),limit,utc:new Date().toISOString()}),{flag:'wx'});
  save('input');
 }
 if(cmd==='start')console.log(fs.readFileSync(fs.existsSync('sandbox/ticket.md')?'sandbox/ticket.md':'sandbox/job.md','utf8'));
 if(!fs.existsSync(file))throw Error('Start first');
 if(cmd==='save')save('manual');
 const {start,limit}=JSON.parse(fs.readFileSync(file));console.log(Math.max(0,Math.floor((limit-now()+start)/1000)),'seconds left');
}
