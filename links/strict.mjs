// Supplementary check. Does the moved code still meet the destination's original type rules?
import fs from 'node:fs';
import {join} from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {sha} from './plan.mjs';
const lab=import.meta.dirname,base=process.env.CANVAS_RUNS,id=process.argv[2];
const dir=join(base,id==='base'?'pristine':'check-'+id+'-initial');
const git=(...args)=>execFileSync('git',args,{cwd:dir,maxBuffer:32e6});
const sha256=sha(git('diff','--binary','--full-index','--cached','HEAD'));
if(id!=='base')assert.equal(sha256,JSON.parse(fs.readFileSync(join(lab,'patches',id+'-initial.json'))).sha256);
const baseline=JSON.parse(fs.readFileSync(join(base,'base/calm-diagram/tsconfig.json')));
const keys=['strict','noUncheckedIndexedAccess','exactOptionalPropertyTypes'];
assert(keys.every(k=>baseline.compilerOptions[k]===true));
const secondary=['tsconfig.lens.json','src/lens/tsconfig.json'].find(f=>fs.existsSync(join(dir,'calm-diagram',f)));
const registry=git('diff','--cached','-U0','--','calm-plugins/vscode/src/webview/features/registry.test.ts','calm-plugins/vscode/src/webview/features/core-dependencies.test.ts').toString().split('\n').filter(l=>/^[+-][^+-]/.test(l));
const reduced=git('diff','--cached','-U0','--','calm-diagram/*tsconfig*.json').toString().split('\n').filter(l=>/^\+.*"(noUncheckedIndexedAccess|exactOptionalPropertyTypes|strict)"\s*:\s*false/.test(l));
function check(cmd,args){
 const result=spawnSync(cmd,args,{cwd:dir,encoding:'utf8',timeout:120000,maxBuffer:8e6});
 const lines=(result.stdout+'\n'+result.stderr).replaceAll(dir,'<repo>').split('\n').filter(l=>l.includes('error TS'));
 const production=lines.filter(l=>!/(test|spec)\.[tj]sx?/.test(l));
 return {exit:result.status,args,count:lines.length,nonTest:production.length,example:[...new Set([...production,...lines])].slice(0,4).map(l=>l.slice(0,260))};
}
const submitted=check('npm',['run','typecheck','-w','calm-diagram']);
const config=secondary||'tsconfig.json';
const original=check('node',['node_modules/typescript/bin/tsc','--noEmit','--pretty','false','-p','calm-diagram/'+config,...keys.flatMap(k=>['--'+k,'true'])]);
fs.mkdirSync(join(lab,'strict'),{recursive:true});
fs.writeFileSync(join(lab,'strict',id+'.json'),JSON.stringify({id,sha256,registry,reduced,config,submitted,original},null,2)+'\n');
console.log(id,reduced.length,submitted.exit,original.exit,original.nonTest);
