// A post-scoring check of T12, never supplied to reviewers. Use a disposable prepared checkout.
import fs from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const lab=import.meta.dirname, cwd=process.argv[2];
const run=(cmd,...args)=>execFileSync(cmd,args,{cwd,encoding:'utf8',env:{...process.env,npm_config_offline:'true'},maxBuffer:16e6});
const patch=fs.readFileSync(join(lab,'base/routing/patches/t12-extract.patch'),'utf8');
assert.equal(run('git','rev-parse','HEAD').trim(),'31bbf33c1f4b4759bcaefb2bf39c60a0941002ef');
assert.equal(run('git','diff','--cached','--full-index','--binary','HEAD'),patch);
run('git','diff','--quiet');
const sha256=createHash('sha256').update(patch).digest('hex');
const file='src/independent-panel.test.tsx',dest=join(cwd,'calm-hub-ui',file);
const raw=fs.readFileSync(join(lab,'panel.tsx'),'utf8');
const out={sha256};
for(const [label,value] of [['string',"'17039'"],['numeric','17039']]){
  const temp=join(cwd,`sandbox/${label}.json`);
  const test=raw.replace("text:'Read from revision 42'}",`text:'Before the fault'},{type:'alert',text:${value}},{type:'alert',text:'After the fault'}`)
    .replace(/    expect\(await screen[\s\S]+?\n\},10000\);/,`    await vi.waitFor(()=>expect(screen.queryByRole('button',{name:'Order status'}) ?? screen.queryByRole('alert')).toBeTruthy(),{timeout:5000});
    const graph=!!screen.queryByRole('button',{name:'Order status'});
    const text=(screen.queryByRole('complementary',{name:'Lens notes'})??document.body).textContent;
    const fs=await import('node:fs');
    fs.writeFileSync(${JSON.stringify(temp)},JSON.stringify({graph,text}),{flag:'wx'});
},10000);`);
  fs.writeFileSync(dest,test,{flag:'wx'});
  try{
    run('npm','test','-w','calm-hub-ui','--',file,'--maxWorkers=1');
    out[label]=JSON.parse(fs.readFileSync(temp));
  }finally{fs.unlinkSync(dest);fs.rmSync(temp,{force:true})}
}
assert(out.string.graph && out.string.text.includes('Before the fault17039After the fault'));
console.log(JSON.stringify(out,null,2));
