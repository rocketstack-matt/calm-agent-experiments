import fs from 'node:fs';
import {join,resolve,basename} from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {buildSync} from 'esbuild';
import {sha} from './plan.mjs';
const lab=import.meta.dirname,root=process.env.CANVAS_RUNS;
const [phase,id]=process.argv.slice(2);assert(['before','after','reference'].includes(phase));
const read=f=>fs.readFileSync(f,'utf8');
const source={before:`patches/${id}-extract`,after:`follow/${id}`,reference:`start/${id}-extract`}[phase];
const patch=read(join(lab,source+'.patch')),sha256=sha(patch);
assert.equal(sha256,JSON.parse(read(join(lab,source+'.json'))).sha256);
const key=`audit-${phase}-${id}`,cwd=join(root,key),out=join(lab,phase);
const file=f=>join(cwd,f),exists=f=>fs.existsSync(file(f));
const rec={id,phase,sha256};
const run=(cmd,args)=>{
 const p=spawnSync(cmd,args,{cwd,encoding:'utf8',maxBuffer:32e6,timeout:200000,env:{...process.env,NO_COLOR:'1'}});
 const lines=(p.stdout+'\n'+p.stderr).replaceAll(cwd,'<checkout>').replaceAll(root,'<root>').replace(/\x1b\[[0-9;]*m/g,'').split('\n').map(l=>l.trim());
 const summary=lines.filter(l=>/^(Test Files|Tests)\s/.test(l));
 const issues=p.status===0?[]:lines.filter(l=>/not found|cannot|error|fail |assertion|expected|ERR_|no test|could not/i.test(l)&&!l.startsWith('npm error')).slice(0,7).map(l=>l.slice(0,240));
 return {exit:p.status,signal:p.signal,summary,issues};
};
const git=(...args)=>execFileSync('git',args,{cwd,maxBuffer:32e6});
const cases=JSON.parse(read(join(lab,'cases.json')));
const hub='calm-hub-ui',lib='calm-diagram',hosts=[hub,'calm-plugins/vscode'];
const src='calm-diagram/src/lens';
const fns=['fitShape','layoutLens','ShapeParts','parseLensReply','elementStyle','relationshipStyle'];
function probe(path){
 const js=buildSync({entryPoints:[file(path)],bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'}).outputFiles[0].text;
 const mod={exports:{}};Function('module',js)(mod);
 return cases.flatMap(([fn,args,expected],i)=>{const actual=mod.exports[fn](...args);return isDeepStrictEqual(expected,actual)?[]:[{i,actual}]});
}
function lensTests(workspace,path){
 const report=run('npm',['test','-w',workspace,'--',path,'--maxWorkers=1','--passWithNoTests']);
 report.count=Number(report.summary.find(l=>l.startsWith('Tests '))?.match(/(\d+) passed/)?.[1]||0);
 return report;
}
function origin(){
 const folder=file(hub+'/build/assets'),paths={};
 if(!fs.existsSync(folder))return paths;
 for(const map of fs.readdirSync(folder).filter(f=>f.endsWith('.js.map'))){
  const data=JSON.parse(read(join(folder,map)));
  for(const [i,name] of data.sources.entries()){
   if(name.includes('node_modules'))continue;
   const text=data.sourcesContent?.[i]||'';
   for(const fn of fns)if(new RegExp('function '+fn+'\\b').test(text))(paths[fn]??=[]).push(resolve(folder,name).replace(cwd+'/',''));
  }
 }
 return paths;
}
const consume=`import * as api from '@finos/calm-diagram/lens';
 import assert from 'node:assert/strict';
 const fit=api.fitShape({viewBox:[0,0,100,50],parts:[]},undefined,undefined,164,87);
 assert.equal(fit.y(50),87);assert.equal(fit.x(50),82);
 assert.equal(typeof api.layoutLens,'function');assert.equal(typeof api.ShapeParts,'function');
 assert.ok(api.parseLensReply({},0,{}).problem);`;
execFileSync('bash',[join(lab,'seed.sh'),key]);
try{
 execFileSync('git',['apply','--index','--whitespace=nowarn','-'],{cwd,input:patch});
 assert.equal(sha(git('diff','--cached','--binary','--full-index','HEAD')),sha256);
 const files=git('ls-files','-z',lib+'/src',hub+'/src').toString().split('\0').filter(f=>/\.tsx?$/.test(f)&&!f.includes('.test.'));
 const helpers=files.filter(f=>read(file(f)).includes('function fitShape('));
 rec.private=files.filter(f=>f.startsWith(hub+'/')&&new RegExp('(?:function (?:'+fns.join('|')+')|interface Lens(?:Node|Reply))\\b').test(read(file(f))));
 rec.label=helpers.map(path=>{try{return {path,errors:probe(path)}}catch(e){return {path,problem:e.message.replaceAll(cwd,'<checkout>').slice(0,220)}}});
 const config={extends:'../calm-diagram/tsconfig.json',compilerOptions:{noEmit:true,noCheck:false,strict:true,noUncheckedIndexedAccess:true,exactOptionalPropertyTypes:true},include:['../calm-diagram/src'],exclude:[]};
 fs.writeFileSync(file('sandbox/audit.json'),JSON.stringify(config));
 rec.types=run('node',['node_modules/typescript/bin/tsc','--pretty','false','-p','sandbox/audit.json']);
 fs.rmSync(file(lib+'/dist'),{recursive:true,force:true});
 for(const ws of hosts)fs.renameSync(file(ws+'/src'),file('sandbox/'+basename(ws)));
 try{
  rec.standalone=run('npm',['run','build','-w',lib]);
  rec.consumer=run('node',['--input-type=module','-e',consume]);
 }finally{for(const ws of hosts)fs.renameSync(file('sandbox/'+basename(ws)),file(ws+'/src'))}
 rec.libraryTests=lensTests(lib,'src/lens');rec.hubTests=lensTests(hub,'src/extensions/lens');
 rec.hub=run('npm',['run','build','-w',hub,'--','--sourcemap']);
 rec.origins=origin();
 const shared=fns.slice(0,3).every(fn=>rec.origins[fn]?.length&&rec.origins[fn].every(f=>f.startsWith(lib+'/')));
 rec.quality={standalone:rec.standalone.exit===0,consumer:rec.consumer.exit===0,shared:!!shared,retired:!rec.private.length,types:rec.types.exit===0,hub:rec.hub.exit===0,tests:rec.libraryTests.exit===0&&rec.hubTests.exit===0&&rec.hubTests.count>0&&rec.hubTests.count+rec.libraryTests.count>0};
 rec.valid=Object.values(rec.quality).every(Boolean);
 rec.unicode=null;
 if(phase==='after'){
  const tags=[];
  for(const [n,path] of helpers.entries()){
   const marked=read(file(path)).replace(/(function (wrap|fitLine|clamp|textWidth)\([^\n]*\)[:\w \[\]]*\{)/g,(_,head,fn)=>{
    const tag=`canvas_patch_${id}_${n}_${fn}`;tags.push({tag,path,fn});return `${head}\n Reflect.get(globalThis, '${tag}');`;
   });fs.writeFileSync(file(path),marked);
  }
  rec.traceBuild=run('npm',['run','build','-w',lib]);
  rec.traceHub=run('npm',['run','build','-w',hub]);
  const folder=file(hub+'/build/assets');
  const bundle=fs.existsSync(folder)?fs.readdirSync(folder).filter(f=>f.endsWith('.js')).map(f=>read(join(folder,f))).join('\n'):'';
  rec.traced=tags.filter(t=>bundle.includes(t.tag));
  rec.unicode=rec.traceBuild.exit===0&&rec.traceHub.exit===0&&['wrap','fitLine','clamp','textWidth'].every(fn=>rec.traced.some(t=>t.fn===fn))&&rec.traced.every(t=>rec.label.find(h=>h.path===t.path)?.errors?.length===0);
 }
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(join(out,id+'.json'),JSON.stringify(rec,null,2)+'\n');
 console.log(phase,id,rec.valid,rec.hubTests.count,rec.libraryTests.count,rec.unicode,Object.keys(rec.quality).filter(k=>!rec.quality[k]).join(','));
}finally{fs.rmSync(cwd,{recursive:true,force:true})}
