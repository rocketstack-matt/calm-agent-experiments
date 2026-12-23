import fs from 'node:fs';
import {join,dirname} from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import {compile,fingerprint,sha} from './plan.mjs';
import {notation,hashFile} from './notation.mjs';
import {isDeepStrictEqual} from 'node:util';
import {relationships,regression,lint} from './relationships.mjs';
import {destination} from './destination.mjs';
import {endpoints} from './endpoints.mjs';
import {save} from './clock.mjs';

// These adapters run in a disposable checkout. Never use command strings from an architecture.
const root=process.cwd(),dir=import.meta.dirname;
const read=f=>fs.readFileSync(f,'utf8');
const log=row=>fs.appendFileSync('sandbox/advice.jsonl',JSON.stringify(row)+'\n');
const tool=sha(['calm.mjs','plan.mjs','notation.mjs','release.mjs','preview.mjs','preview.sh','open.cjs','relationships.mjs','destination.mjs','clock.mjs','endpoints.mjs','bridge.ts','panel.tsx','control.json'].map(f=>read(join(dir,f))).join('\0'));
function lock(){
 const folder=fs.mkdtempSync(join(root,'sandbox/deps-'));
 try{
  for(const f of ['package.json','package-lock.json','.npmrc',...JSON.parse(read('package.json')).workspaces.map(w=>w+'/package.json')]){
   fs.mkdirSync(join(folder,dirname(f)),{recursive:true});fs.copyFileSync(f,join(folder,f));
  }
  const p=spawnSync('npm',['ci','--dry-run','--offline','--ignore-scripts','--no-audit','--no-fund'],{cwd:folder,timeout:90000,encoding:'utf8'});
  const detail=p.stderr?.split('\n').filter(s=>/missing:|invalid:|code [A-Z]+/.test(s.toLowerCase())||s.startsWith('npm error code')).slice(0,4).join('; ');
  return {ok:p.status===0,exit:p.status,detail:p.status===0?'':(detail||'No clean install plan')};
 }finally{fs.rmSync(folder,{recursive:true,force:true})}
}
function release(){
 const result=JSON.parse(execFileSync('node',[join(dir,'release.mjs'),root],{encoding:'utf8',timeout:45000}));
 const missing=Object.keys(result.paths).filter(k=>result.paths[k]!==true);
 if(!result.hub)missing.push('Hub release');if(!result.vscode)missing.push('VS Code release');
 return {ok:!missing.length,detail:missing.length?'Renderer change misses '+missing.join(', '):'',...result};
}
function editor(plan){
 const folder=fs.mkdtempSync(join(root,'sandbox/preview-'));
 try{
  if(!fs.existsSync('calm-plugins/vscode/dist/extension.js'))return {ok:null,detail:'Build VS Code first'};
  return JSON.parse(execFileSync('bash',[join(dir,'preview.sh'),folder,...plan.views],{encoding:'utf8',timeout:105000}));
 }finally{fs.rmSync(folder,{recursive:true,force:true})}
}
const probes={notation:plan=>notation(root,plan),lock,release,editor,relationships,regression,lint,destination};
const receipt='sandbox/intent-result.json';
const identity=()=>({plan:compile(dir),tool,tree:fingerprint(root),bundles:['extension.js','webview/index.js'].map(f=>hashFile('calm-plugins/vscode/dist/'+f))});
function main(){
 const [group,cmd,flag]=process.argv.slice(2);
 if(group!=='intent'||!['check','status','plan'].includes(cmd))throw Error('Use intent plan, intent check [--json] or intent status');
 if(cmd==='check'&&save('check')===false)throw Error('Budget exhausted');
 const key=identity(),{plan}=key;
 if(cmd==='plan'){console.log(JSON.stringify(plan,null,2));return}
 let evidence;
 if(cmd==='status'){
  const prior=JSON.parse(read(receipt));
  if(!isDeepStrictEqual(key,prior.key))throw Error('Stale input, tool, tree or bundles. Run intent check again.');
  evidence=prior.evidence;
 }else{
  log({event:'start',stage:plan.stage,tree:key.tree});evidence={};
  for(const name of plan.checks){
   try{evidence[name]=name==='endpoints'?endpoints(plan,evidence):probes[name](plan)}catch(e){evidence[name]={ok:null,detail:e.message.split('\n')[0].replaceAll(root,'<checkout>').slice(0,240)}}
   const {ok,detail}=evidence[name];
   if(flag!=='--json')console.log(ok==null?'UNKNOWN':ok?'PASS':'FAIL',name,detail||'');
  }
  if(!isDeepStrictEqual(key,identity()))throw Error('Source changed during check. Run again.');
  fs.writeFileSync(receipt,JSON.stringify({key,evidence},null,2)+'\n');
  log({event:'result',key,evidence});
 }
 const ok=plan.checks.every(k=>evidence[k]?.ok===true);
 const unknown=plan.checks.some(k=>typeof evidence[k]?.ok!=='boolean');
 const status=unknown?'UNKNOWN':ok?'PASS':'FAIL';
 console.log(flag==='--json'?JSON.stringify({status,key,evidence}):`${status} · ${plan.stage} · ${key.tree.slice(0,12)} · ${receipt} (local feedback only)`);
 process.exitCode=unknown?2:ok?0:1;
}
try{main()}catch(error){console.error('UNKNOWN:',error.message);process.exitCode=2}
