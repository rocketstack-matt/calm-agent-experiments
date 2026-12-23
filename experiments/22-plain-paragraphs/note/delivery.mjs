import {readFileSync,writeFileSync,mkdirSync,rmSync,mkdtempSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

// Supplementary probes. They are not part of the frozen build/repair allowance.
const lab=import.meta.dirname, work=resolve(process.env.CANVAS_RUNS||'sandbox/canvas-test');
const id=process.argv[2],key=`${id}-initial`,root=join(work,`check-${key}`);
const sha256=createHash('sha256').update(execFileSync('git',['diff','--cached','--full-index','--binary','HEAD'],{cwd:root,maxBuffer:32000000})).digest('hex');
assert.equal(sha256,JSON.parse(readFileSync(join(lab,'runs',key+'.json'))).sha256);
const output=join(lab,'delivery');mkdirSync(output,{recursive:true});
const env={...process.env,npm_config_offline:'true',NO_COLOR:'1',GOMAXPROCS:'2',RAYON_NUM_THREADS:'2'};
function check(cwd,cmd,args){
  const p=spawnSync(cmd,args,{cwd,env,encoding:'utf8',timeout:90000,maxBuffer:8000000});
  const lines=(p.stdout+'\n'+p.stderr).replaceAll(cwd,'<tree>').replaceAll(process.cwd(),'<root>').split('\n').map(s=>s.trim());
  const messages=lines.filter(s=>/✖|missing:|^error|\berror\s|^\+\s+['"]|^[-+] (actual|expected)|not covered|does not cover|missing from|^npm error code/i.test(s)&&!s.includes('/.npm/'));
  return {ok:p.status===0,signal:p.signal,diagnostic:p.status===0?[]:messages.slice(0,9).map(s=>s.slice(0,210))};
}
const result={key,sha256,projections:{}};
for(const name of ['c4','ea-layers']){
  const path=`calm-hub-extensions/${name}/src/lens.ts`;
  const {vscode,paths}=JSON.parse(execFileSync('node',[join(lab,'release.mjs'),root,path]));
  result.projections[name]={path,vscode,build:paths['build-vscode-extension']};
}
const tree=mkdtempSync(join(root,'sandbox/clean-'));
try{
  execFileSync('git',['checkout-index','-a','--prefix='+tree+'/'],{cwd:root});
  result.workflows=check(tree,'node',['--test','scripts/build-workflow-paths.test.mjs']);
  result.platforms=check(tree,'node',['scripts/validate-lockfile-platforms.js']);
  result.plan=check(tree,'npm',['ci','--dry-run','--ignore-scripts','--offline','--no-audit','--no-fund']);
}finally{rmSync(tree,{recursive:true,force:true})}
result.lint=check(root,'npm',['run','lint','--workspace=calm-plugins/vscode']);
writeFileSync(join(output,id+'.json'),JSON.stringify(result,null,2)+'\n');
console.log(id,...['plan','platforms','workflows','lint'].map(k=>`${k}:${result[k].ok}`),...Object.values(result.projections).map(p=>`${p.build}/${p.vscode}`));
