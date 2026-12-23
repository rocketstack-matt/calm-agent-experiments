import {readFileSync,writeFileSync,mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

// Smoke-test actual clean dependency resolution for the usable diagrams and a control.
const lab=import.meta.dirname,base=resolve(process.env.CANVAS_RUNS||'sandbox/canvas-test');
const id=process.argv[2],key=id+'-initial',root=join(base,'check-'+key);
const sha256=createHash('sha256').update(execFileSync('git',['diff','--cached','--full-index','--binary','HEAD'],{cwd:root,maxBuffer:32000000})).digest('hex');
assert.equal(sha256,JSON.parse(readFileSync(join(lab,'delivery',id+'.json'))).sha256);
const cwd=mkdtempSync(join(base,'clean-')),env={...process.env,npm_config_offline:'true',GOMAXPROCS:'2',RAYON_NUM_THREADS:'2',VITEST_MAX_WORKERS:'2',NO_COLOR:'1'};
const result={id,sha256};
function run(name,...args){
 const p=spawnSync('npm',args,{cwd,env,encoding:'utf8',timeout:240000,maxBuffer:24000000});
 const output=(p.stdout+'\n'+p.stderr).replaceAll(cwd,'<tree>').replaceAll(process.cwd(),'<root>').replace(/\x1b\[[0-9;]*m/g,'');
 const lines=output.split('\n').map(s=>s.trim()).filter(s=>!s.includes('/.npm/'));
 const tests=lines.find(s=>/^Tests\s/.test(s));
 const ok=p.status===0&&(name!=='extensionTests'||/\d+ passed/.test(tests));
 const diagnostic=lines.filter(s=>/error|missing:|fail|cannot|^×|^✖|timed out/i.test(s)).slice(0,6).map(s=>s.slice(0,240));
 result[name]={ok,tests,signal:p.signal,...(!ok?{diagnostic}:{})};
 console.log(id,name,ok,tests||'',!ok?diagnostic.slice(0,3):'');
 return ok;
}
try{
 execFileSync('git',['checkout-index','-a','--prefix='+cwd+'/'],{cwd:root});
 if(run('install','ci','--offline','--ignore-scripts','--no-audit','--no-fund')){
  const workspaces=['calm-models','calm-widgets','shared','calm-diagram','calm-hub-extensions/c4','calm-hub-extensions/ea-layers','calm-plugins/vscode','calm-hub-ui'];
  if(run('build','run','build',...workspaces.flatMap(ws=>['-w',ws]))){
   run('extensionTests','test','-w','calm-plugins/vscode','--','--maxWorkers=2','--testTimeout=20000');
  }
 }
}finally{rmSync(cwd,{recursive:true,force:true})}
mkdirSync(join(lab,'install'),{recursive:true});
writeFileSync(join(lab,'install',id+'.json'),JSON.stringify(result,null,2)+'\n');
