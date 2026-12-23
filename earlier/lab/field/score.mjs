// Rebuild a cumulative submission from a fresh copy of the starting tree. Never repair submissions here.
import {spawnSync} from 'node:child_process';
import {writeFileSync,readFileSync,existsSync,rmSync,mkdtempSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pin,paths} from './setup.mjs';
import assert from 'node:assert/strict';
const here=fileURLToPath(new URL('.',import.meta.url));
const [root,label]=process.argv.slice(2),[id,rev]=label.split('-');
assert(paths.some(x=>x.id===id)&&['r1','r2'].includes(rev));
const input=resolve(here,label+'.patch');
const dir=mkdtempSync(resolve(root,'clean-'));
const env={...process.env,JAVA_TOOL_OPTIONS:'-XX:ActiveProcessorCount=2 -Xmx1050m'};
function run(cmd,args){
  const p=spawnSync(cmd,args,{cwd:dir,env,encoding:'utf8',maxBuffer:12000000});
  if(p.error)throw p.error;
  return p;
}
function must(cmd,args){const p=run(cmd,args);if(p.status!==0)throw Error(p.stderr+'\n'+p.stdout.slice(-500));return p.stdout}
const summary={label};
try{
  must('cp',['-a',resolve(root,'template')+'/.',dir]);
  assert.equal(must('git',['rev-parse','HEAD']).trim(),pin);
  assert.equal(must('git',['status','--porcelain']).trim(),'');
  if(readFileSync(input).length)must('git',['apply','--index','--whitespace=nowarn',input]);
  assert.equal(must('git',['diff','--cached','--binary','HEAD']),readFileSync(input,'utf8'));
  const build=(profile,extra=[])=>{
    const p=run('./mvnw',['-B','-o','-pl','calm-hub','-am','-P'+profile,'-DskipTests','-Dquarkus.profile=standalone',...extra,'package']);
    const errors=[...new Set((p.stdout+'\n'+p.stderr).split('\n').filter(s=>s.includes('[ERROR]')).map(s=>s.replaceAll(dir+'/','').trim()))].slice(0,10);
    return {ok:p.status===0,errors};
  };
  summary.integration=build('server-only,integration');
  if(!summary.integration.ok)summary.product=build('server-only',['-Dmaven.test.skip=true']);
  if(summary.integration.ok||summary.product?.ok){
    const p=run('node',[resolve(here,'probe.mjs')]);
    if(p.status!==0)throw Error('Probe failed '+p.stderr.slice(-900));
    Object.assign(summary,JSON.parse(p.stdout));
  }
  const cases=summary.cases?.filter(c=>rev==='r2'||['schema','documents','versions','search','legacy'].includes(c.group))??[];
  console.log(label,'integration:',summary.integration.ok,'HTTP:',cases.filter(c=>c.pass).length+'/'+cases.length,'misses:',cases.filter(c=>!c.pass).map(c=>c.group+':'+c.name).slice(0,8).join(', '),summary.integration.errors.slice(0,2));
  const result=JSON.stringify(summary,null,2)+'\n',target=resolve(here,label+'.json');
  if(existsSync(target))assert.equal(JSON.parse(readFileSync(target)).integration.ok,summary.integration.ok);
  if(existsSync(target))assert.deepEqual(JSON.parse(readFileSync(target)).cases,summary.cases);
  else writeFileSync(target,result);
}finally{rmSync(dir,{recursive:true,force:true})}
