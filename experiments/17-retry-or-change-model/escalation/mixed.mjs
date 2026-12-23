import {execFileSync,spawnSync} from 'node:child_process';
import fs from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {sha} from './plan.mjs';
const lab=import.meta.dirname,root=process.env.CANVAS_RUNS,id=process.argv[2];
const original=id==='original',cwd=join(root,original?'holdout-base':`check-${id}-extract`);
const hash=sha(execFileSync('git',['diff','--cached','--full-index','--binary','HEAD'],{cwd,maxBuffer:32e6}));
assert.equal(hash,original?sha(''):sha(fs.readFileSync(join(lab,'patches',id+'-extract.patch'))));
execFileSync('git',['diff','--quiet'],{cwd});
const base=fs.readFileSync(join(lab,'panel.tsx'),'utf8');
const output=join(cwd,'sandbox',`mixed-${process.pid}.json`);
let test=base.replace("text:'Read from revision 42'}",`text:'Before the fault'},{type:'alert',text:17039},{type:'alert',text:'After the fault'}`)
 .replace(/    expect\(await screen[\s\S]+?\n\},10000\);/,`    await vi.waitFor(()=>expect(screen.queryByRole('button',{name:'Order status'}) ?? screen.queryByRole('alert')).toBeTruthy(),{timeout:5000});
    const graph=!!screen.queryByRole('button',{name:'Order status'});
    const note=screen.queryByRole('complementary',{name:'Lens notes'});
    const fs=await import('node:fs');
    fs.writeFileSync(${JSON.stringify(output)},JSON.stringify({graph,text:(note??document.body).textContent?.slice(-400)}),{flag:'wx'});
},10000);`);
assert(test.includes('writeFileSync')&&test.includes('Before the fault'));
if(original)test=test.replace('calm-diagram/src/lens/core.json','calm-hub/src/main/resources/META-INF/calm-extensions/notations/core.json');
const file=`src/mixed-${process.pid}.test.tsx`,tmp=join(cwd,'calm-hub-ui',file);
fs.writeFileSync(tmp,test,{flag:'wx'});
try{
 const run=(cmd,args)=>{
  const p=spawnSync(cmd,args,{cwd,encoding:'utf8',timeout:100000,maxBuffer:16e6,env:{...process.env,NO_COLOR:'1',npm_config_offline:'true'}});
  return {exit:p.status,output:(p.stdout+'\n'+p.stderr).replaceAll(cwd,'<repo>').replace(/\x1b\[[0-9;]*m/g,'')};
 };
 const r=run('npm',['test','-w','calm-hub-ui','--',file,'--maxWorkers=1']);
 assert.equal(r.exit,0,r.output.slice(-650));
 const observation=JSON.parse(fs.readFileSync(output));
 const {text}=observation;
 const result={id,hash,...observation,before:text.includes('Before the fault'),number:text.includes('17039'),after:text.includes('After the fault')};
 fs.mkdirSync(join(lab,'mixed'),{recursive:true});
 fs.writeFileSync(join(lab,'mixed',id+'.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 console.log(id,observation);
}finally{fs.unlinkSync(tmp);fs.rmSync(output,{force:true})}
