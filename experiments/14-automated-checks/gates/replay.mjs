import fs from 'node:fs';
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {sha} from './plan.mjs';

const [id,series]=process.argv.slice(2),lab=import.meta.dirname;
const work=resolve(series==='old'?'sandbox/canvas-test':process.env.CANVAS_RUNS);
const key=id+'-initial',root=join(work,'check-'+key),dest=join(root,'sandbox'),out=join(lab,'replay-'+series);
const read=p=>JSON.parse(fs.readFileSync(p));
const patch=execFileSync('git',['diff','--binary','--full-index','--cached','HEAD'],{cwd:root,maxBuffer:32e6});
const digest=sha(patch);
assert.equal(digest,read(join(series==='old'?resolve('.amp/in/orb-backup/canvas/lab/canvas'):lab,'patches',key+'.json')).sha256);
execFileSync('git',['diff','--quiet'],{cwd:root});
const files=read(join(lab,'tools.json'));
for(const [f,h] of Object.entries(files)){assert.equal(sha(fs.readFileSync(join(lab,f))),h);fs.copyFileSync(join(lab,f),join(dest,f))}
for(const f of ['spec.json','baseline.architecture.json','intent.decorator.json','stage'])fs.copyFileSync(join(lab,'inputs/whole',f),join(dest,f));
for(const [f,p] of [['jdk',process.env.JAVA_HOME],['code',join(work,'VSCode-linux-x64/code')]])if(!fs.existsSync(join(dest,f)))fs.symlinkSync(p,join(dest,f));
const p=spawnSync('node',['sandbox/calm.mjs','intent','check','--json'],{cwd:root,encoding:'utf8',timeout:420000});
if(!p.stdout?.trim())throw Error(`${id} ${p.status} ${p.stderr?.slice(0,300)}`);
const result=JSON.parse(p.stdout);
assert.equal(p.status,{PASS:0,FAIL:1,UNKNOWN:2}[result.status]);
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(join(out,id+'.json'),JSON.stringify({id,series,sha256:digest,...result},null,2)+'\n');
console.log(series,id,result.status,...Object.entries(result.evidence).map(([k,v])=>`${k}:${v.ok}`));
