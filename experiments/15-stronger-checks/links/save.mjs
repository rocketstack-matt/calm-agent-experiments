import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const work=process.env.CANVAS_RUNS||join(process.cwd(),'sandbox/canvas-test'), lab=import.meta.dirname;
const [stage,...ids]=process.argv.slice(2), pin='31bbf33c1f4b4759bcaefb2bf39c60a0941002ef';
const hash=b=>createHash('sha256').update(b).digest('hex');
mkdirSync(join(lab,'patches'),{recursive:true});
for(const id of ids){
 const dir=join(work,id),dst=join(lab,'patches',id+'-'+stage);
 const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',maxBuffer:64e6});
 assert.equal(git('rev-parse','HEAD').trim(),pin);
 git('add','-A','--','.');
 const patch=git('diff','--binary','--full-index','--cached',pin);
 const files=git('diff','--cached','--numstat','--no-renames',pin).trim().split('\n').filter(Boolean).map(row=>{const [plus,minus,path]=row.split('\t');return {path,plus:+plus,minus:+minus}});
 const advice=join(dir,'sandbox/advice.jsonl');
 const data={id,stage,sha256:hash(patch),files,advice:existsSync(advice)?readFileSync(advice,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[]};
 if(existsSync(dst+'.patch')) assert.equal(readFileSync(dst+'.patch','utf8'),patch);
 else {writeFileSync(dst+'.patch',patch);writeFileSync(dst+'.json',JSON.stringify(data,null,2)+'\n')}
 console.log(id,stage,files.length,patch.length,data.advice.length);
}
