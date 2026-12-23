import fs from 'node:fs';
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {sha} from './plan.mjs';

const [id,series,stage='whole']=process.argv.slice(2),lab=import.meta.dirname;
const work=resolve(process.env.CANVAS_RUNS),src=series==='old'?join(lab,'legacy'):lab;
const key=id+(stage==='extract'?'-extract':'-initial'),root=join(work,'check-'+key),dest=join(root,'sandbox'),out=join(lab,(stage==='extract'?'extract-':'replay-')+series);
const read=p=>JSON.parse(fs.readFileSync(p));
const patch=execFileSync('git',['diff','--binary','--full-index','--cached','HEAD'],{cwd:root,maxBuffer:32e6});
const digest=sha(patch);
assert.equal(digest,read(join(lab,'patches',key+'.json')).sha256);
execFileSync('git',['diff','--quiet'],{cwd:root});
const files=read(join(src,'tools.json'));
for(const [f,h] of Object.entries(files)){assert.equal(sha(fs.readFileSync(join(src,f))),h);fs.copyFileSync(join(src,f),join(dest,f))}
for(const f of ['spec.json','baseline.architecture.json','intent.decorator.json','stage'])fs.copyFileSync(join(src,'inputs',stage,f),join(dest,f));
for(const [f,p] of [['jdk',process.env.JAVA_HOME],['code',join(work,'VSCode-linux-x64/code')]])if(!fs.existsSync(join(dest,f)))fs.symlinkSync(p,join(dest,f));
const p=spawnSync('node',['sandbox/calm.mjs','intent','check','--json'],{cwd:root,encoding:'utf8',timeout:420000});
if(!p.stdout?.trim())throw Error(`${id} ${p.status} ${p.stderr?.slice(0,300)}`);
const result=JSON.parse(p.stdout);
assert.equal(p.status,{PASS:0,FAIL:1,UNKNOWN:2}[result.status]);
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(join(out,id+'.json'),JSON.stringify({id,series,sha256:digest,...result},null,2)+'\n');
console.log(series,id,result.status,...Object.entries(result.evidence).map(([k,v])=>`${k}:${v.ok}`));
