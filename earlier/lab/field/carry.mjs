// A later production snapshot, with the archive implementation swapped for one submission.
import {execFileSync,spawnSync} from 'node:child_process';
import {existsSync,readFileSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {paths,pin} from './setup.mjs';
import assert from 'node:assert/strict';
const here=fileURLToPath(new URL('.',import.meta.url));
const [work,id]=process.argv.slice(2);
assert(paths.some(x=>x.id===id));
const start='5d48f10049f9ea59766d2055c34c142219f5c580',end='96ca47ef58b41677608c463ffb9d096530e09588';
const src='calm-hub/src/main/java';
const root=resolve(work),tmp=mkdtempSync(resolve(root,'later-'));
const git=(...args)=>execFileSync('git',args,{maxBuffer:160000000});
const list=(...args)=>git(...args).toString().trim().split('\n').filter(Boolean);
const original=list('diff','--name-only',pin,start,'--',src);
const changed=list('diff','--name-only',start,end,'--',src);
const edits=JSON.parse(readFileSync(resolve(here,id+'-r2-capture.json'))).changes.filter(c=>c.file.startsWith(src+'/')).map(c=>c.file);
const target=resolve(here,id+'-later.json');
const record={id,start,end,revisions:list('rev-list','--first-parent',start+'..'+end,'--',src).length,changed:changed.length,overlap:[],conflicts:[]};
function run(){
  // Start with exactly the later tree, including its build configuration and non-Java files.
  execFileSync('tar',['-xf','-'],{cwd:tmp,input:git('archive',end)});
  const alt=mkdtempSync(resolve(tmp,'alternative-'));
  execFileSync('tar',['-xf','-'],{cwd:alt,input:git('archive',pin,src)});
  execFileSync('git',['apply','--whitespace=nowarn','--include='+src+'/*',resolve(here,id+'-r2.patch')],{cwd:alt,env:{...process.env,GIT_CEILING_DIRECTORIES:tmp}});
  for(const file of new Set([...original,...edits])){
    const ours=resolve(alt,file),later=resolve(tmp,file);
    if(!changed.includes(file)){
      if(existsSync(ours))writeFileSync(later,readFileSync(ours));else rmSync(later);
      continue;
    }
    assert(existsSync(ours)&&existsSync(later));
    const base=resolve(alt,'base');writeFileSync(base,git('show',start+':'+file));
    if(readFileSync(base).equals(readFileSync(ours)))continue;
    record.overlap.push(file);
    const merge=spawnSync('git',['merge-file','-p',ours,base,later]);
    assert(merge.status!==null&&merge.status>=0&&merge.status<=127);
    if(merge.status)record.conflicts.push(file);else writeFileSync(later,merge.stdout);
  }
  rmSync(alt,{recursive:true,force:true});
  if(record.conflicts.length)return;
  const opts={cwd:tmp,encoding:'utf8',env:{...process.env,GIT_CEILING_DIRECTORIES:root,JAVA_TOOL_OPTIONS:'-XX:ActiveProcessorCount=2 -Xmx1024m',JDK_JAVA_OPTIONS:'-XX:TieredStopAtLevel=1'},maxBuffer:12000000};
  const build=spawnSync('./mvnw',['-o','-B','-pl','calm-hub','-am','-Pserver-only','-Dmaven.test.skip=true','-Dquarkus.profile=standalone','package'],opts);
  assert(!build.signal&&build.status!==137&&/BUILD (SUCCESS|FAILURE)/.test(build.stdout),build.stderr.slice(-400));
  record.build=build.status===0;
  if(!record.build){record.errors=build.stdout.split('\n').filter(l=>l.includes('[ERROR]')).slice(0,8).map(l=>l.replaceAll(tmp+'/',''));return}
  const {cases}=JSON.parse(execFileSync('node',[resolve(here,'probe.mjs')],opts));
  assert.equal(cases.length,105);
  record.passed=cases.filter(c=>c.pass).length;
  record.failed=cases.filter(c=>!c.pass);
  const previous=JSON.parse(readFileSync(resolve(here,id+'-r2.json'))).cases;
  if(previous){
    assert.deepEqual(cases.map(c=>[c.group,c.name]),previous.map(c=>[c.group,c.name]));
    record.regressed=cases.filter((c,i)=>!c.pass&&previous[i].pass);
    record.recovered=cases.filter((c,i)=>c.pass&&!previous[i].pass);
  }
}
try{
  run();
  if(existsSync(target))assert.deepEqual(record,JSON.parse(readFileSync(target)));
  else writeFileSync(target,JSON.stringify(record,null,2)+'\n');
  console.log(id,'overlap',record.overlap.length,'conflicts',record.conflicts.length,'pass',record.passed,'regressed',record.regressed?.length,record.errors?.[0]??'');
}finally{rmSync(tmp,{recursive:true,force:true})}
