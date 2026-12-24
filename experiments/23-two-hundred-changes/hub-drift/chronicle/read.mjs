import fs from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

export const budget=192*1024, page=8192;
export const hash=data=>createHash('sha256').update(data).digest('hex');
export const events=path=>fs.existsSync(path)?fs.readFileSync(path,'utf8').trimEnd().split('\n').filter(Boolean).map(line=>JSON.parse(line)):[];

export function source(state,name){
  if(Object.hasOwn(state.inputs,name)){
    const {path,sha}=state.inputs[name],data=fs.readFileSync(path);
    assert.equal(hash(data),sha,'Input has changed');
    return data;
  }
  const {head,base}=state;
  assert(head&&base,'Only the supplied record is available');
  const git=(...args)=>execFileSync('git',['-C',state.repo,'--no-replace-objects','--literal-pathspecs',...args],{maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe']});
  const diff=['diff','--no-color','--no-ext-diff','--no-textconv','--no-renames'];
  if(name==='files')return git(...diff,'--name-status',base,head,'--');
  if(name==='diff')return git(...diff,base,head,'--');
  const match=/^(old|new|diff):([^\0\n]+)$/.exec(name);
  assert(match,'Unknown source');
  const [,type,path]=match;
  assert(!path.startsWith('/')&&!path.split('/').some(p=>['','.','..'].includes(p)),'Use a repository-relative path');
  if(type==='diff')return git(...diff,base,head,'--',path);
  return git('cat-file','blob',`${type==='old'?base:head}:${path}`);
}

// Intervals are byte offsets into one named source. The same bytes in a diff
// and in the original file count separately, as do different record versions.
export function coverage(total,reads){
  let end=0;
  const unread=[];
  for(const {start,stop} of reads.toSorted((a,b)=>a.start-b.start)){
    assert(0<=start&&start<=stop&&stop<=total);
    if(start>end)unread.push([end,start]);
    end=Math.max(end,stop);
  }
  if(end<total)unread.push([end,total]);
  return {total,unique:total-unread.reduce((n,[a,b])=>n+b-a,0),unread};
}

export function retrieve(state,history,name,offset='0',length=String(page),find){
  assert(/^\d+$/.test(offset)&&/^\d+$/.test(length)&&+length>0&&+length<=page,'Use a nonnegative byte offset and 1–8192 bytes');
  const left=budget-history.reduce((n,e)=>n+(e.bytes||0),0);
  assert(left>0,'Retrieval allowance used');
  const data=source(state,name),total=data.length;
  assert(+offset<=total,'Offset after end of source');
  assert(!data.subarray(0,8192).includes(0),'Not a text file');
  const hit=find?data.indexOf(find,+offset):-1;
  if(find&&hit===-1)return {bytes:0,total,miss:true};
  let start=hit===-1?+offset:Math.max(+offset,hit-Math.min(200,Math.floor(+length/3)));
  while(start<total&&(data[start]&192)===128)start++;
  let stop=Math.min(total,start+Math.min(+length,left));
  while(stop>start&&stop<total&&(data[stop]&192)===128)stop--;
  assert(stop>start||start===total,'Too few bytes for a character');
  const bytes=stop-start,chunk=data.subarray(start,stop);
  return {start,stop,total,bytes,remaining:left-bytes,sha:hash(chunk),text:chunk.toString('utf8')};
}

if(process.argv[1]===import.meta.filename){
  const dir=import.meta.dirname,log=join(dir,'reads.jsonl');
  const [name,...args]=process.argv.slice(2);
  const write=entry=>fs.appendFileSync(log,JSON.stringify({at:new Date().toISOString(),name,args,...entry})+'\n');
  const lock=join(dir,'.reading');
  fs.mkdirSync(lock);
  try{
    const state=JSON.parse(fs.readFileSync(join(dir,'state.json')));
    const {text,...entry}=retrieve(state,events(log),name,...args);
    write(entry);
    console.log(entry.miss?`No match in ${name} (${entry.total} bytes)`: `${name} bytes [${entry.start},${entry.stop}) of ${entry.total}. ${entry.remaining} bytes left.\n${text}`);
  }catch(e){
    const error=e.stderr?'Could not read that path at this revision':e.message.split('\n')[0];
    write({error});console.error(error);process.exitCode=1;
  }finally{fs.rmdirSync(lock)}
}
