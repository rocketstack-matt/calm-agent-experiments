import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {work,files} from './worktree.mjs';
import {models,plan,render,read,save} from './coding.mjs';
export const inherited=row=>{
  const f={...files(row.arm),...row.edits};
  f['ticket.txt']=f['ticket.txt'].replace(/^Prepare Hub.+/,'Turn on hiding archived records by default in Hub this release. Operations has verified status on deployed sample data.');
  f['design.txt']=render(row.arm,plan('later'),true);return f;
};
export const input=read('agents').map(r=>({...r,id:r.id.replace('r','s')}));
const probe=`import {load} from './storage.mjs';import {list} from './lists.mjs';import {count} from './counts.mjs';import {archive} from './archive.mjs';
const result={list:true,count:true,lookup:true};
for(const [ids,hidden] of [[['1','2','3'],['2']],[['10','01','8','1'],['8']],[['abc','a:b'],['a:b']],[['2','4'],['4','2']],[[],[]],[['10','3','2'],[]]]){
  load(ids,hidden);
  const visible=ids.filter(k=>!hidden.includes(k));
  if(count()!==visible.length)result.count=false;
  for(const id of ids)if(archive(id)!==hidden.includes(id))result.lookup=false;
  for(const include of [false,true])for(const sorted of [false,true])for(const [i,n] of [[0,99],[1,2],[0,1],[0,0],[8,1]]){
    const rows=[...(include?ids:visible)];if(sorted&&rows.every(x=>Number.isInteger(+x)))rows.sort((x,y)=>+x- +y);
    if(JSON.stringify(list(i,n,include,sorted))!==JSON.stringify(rows.slice(i,i+n)))result.list=false;
  }
}
console.log(JSON.stringify(result));`;
export function testSwitch(dir){
  const exec=args=>execFileSync(process.execPath,['--permission','--allow-fs-read='+dir,...args],{cwd:dir,encoding:'utf8',env:{},timeout:5000});
  const outputs=JSON.parse(exec(['--input-type=module','-e',probe]));
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.test.mjs')))exec([f]);
  return outputs;
}
if(process.argv.includes('--switch'))for(const row of input){
  const dir=join(work,row.id);mkdirSync(dir);
  for(const [name,text] of Object.entries(inherited(row)))writeFileSync(join(dir,name),text);
  console.log(row.id,models[row.model]);
}
if(process.argv.includes('--take')){
  const rows=input.map(row=>{
    const dir=join(work,row.id),before=inherited(row),edits={};
    for(const name of readdirSync(dir)){
      const text=readFileSync(join(dir,name),'utf8');if(text!==before[name])edits[name]=text;
    }
    const outputs=testSwitch(dir);
    return {id:row.id,arm:row.arm,model:row.model,edits,outputs,pass:Object.values(outputs).every(Boolean)&&!edits['STOP.txt']};
  });
  save('switches',rows);console.table(rows.map(({id,pass})=>({id,pass})));
}
