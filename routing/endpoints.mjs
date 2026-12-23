import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const read=f=>fs.readFileSync(f,'utf8');
function execute(cmd,args){
 const p=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:32e6,timeout:170000,env:{...process.env,NO_COLOR:'1',npm_config_offline:'true'}});
 const text=(p.stdout+'\n'+p.stderr).replaceAll(process.cwd(),'<checkout>').replace(/\x1b\[[0-9;]*m/g,'');
 return {exit:p.status,lines:text.split('\n').filter(Boolean)};
}
export function exercise(workspace,fixture){
 const test=`src/contract-${process.pid}.test.${fixture.split('.').at(-1)}`;
 const tmp=join(workspace,test);
 fs.copyFileSync(join(import.meta.dirname,fixture),tmp,fs.constants.COPYFILE_EXCL);
 try{
  const {exit,lines}=execute('npm',['test','-w',workspace,'--',test,'--maxWorkers=1']);
  const summary=lines.find(l=>/^\s*Tests\s+1 passed/.test(l))?.trim();
  const ok=exit==null?null:exit!==0?false:summary?true:null;
  return {ok,exit,summary,detail:ok?'':lines.filter(x=>/Error|failed|FAIL|expected|^\s*[-+] /.test(x)).slice(0,12).join(' ').slice(0,640)};
 }finally{fs.unlinkSync(tmp)}
}
export function compiler(){
 const ref=JSON.parse(read(join(import.meta.dirname,'control.json')));
 const {exit,lines}=execute('node',ref.args);
 const list=lines.filter(l=>l.includes('error TS')&&l.startsWith('calm-hub-ui/src/')&&!/\.(test|spec)\.tsx?/.test(l));
 const key=s=>s.slice(0,260).replace(/\(\d+,\d+\): error/,': error');
 const base=ref.production.map(key);
 const added=list.filter(l=>{const i=base.indexOf(key(l));if(i<0)return true;base.splice(i,1);return false});
 const detail=added.slice(0,5).map(l=>lines.slice(lines.indexOf(l),lines.indexOf(l)+12).join('\n').split(/\n(?=\S)/)[0].slice(0,1700));
 const file='calm-hub-ui/src/extensions/lens/DiagramLensView.tsx';
 const shortcuts=read(file).split('\n').filter(l=>/\bparsed\.reply\s+as\b|@ts-(ignore|nocheck|expect-error)/.test(l));
 const ok=exit==null||exit!==0&&!list.length?null:!added.length&&!shortcuts.length;
 return {ok,exit,baseline:ref.production.length,production:list.length,added,detail,shortcuts};
}
export function provider(){
 const code=`import assert from 'node:assert/strict';import * as api from '@finos/calm-diagram/lens';
 const shape=api.fitShape({viewBox:[0,0,100,50],parts:[]},undefined,undefined,164,87);
 assert.equal(shape.y(50),87);assert.equal(shape.x(50),82);
 for(const fn of ['ShapeParts','layoutLens'])assert.equal(typeof api[fn],'function',fn);
 const panels=[{title:'Progress',blocks:[{type:'alert',tone:'warning',text:'Stage 2'}]}];
 const reply={hubApi:0,kind:'graph',graph:{nodes:[{id:'x',label:'Order status'}]},panels};
 assert.deepEqual(api.parseLensReply(reply,0,{}).reply?.panels,panels);
 assert.ok(api.parseLensReply({...reply,panels:[{title:'Missing list'}]},0,{}).problem);`;
 const {exit,lines}=execute('node',['--input-type=module','-e',code]);
 return {ok:exit===null?null:exit===0,exit,detail:exit===0?'':lines.slice(0,9).join(' ').slice(0,620)};
}
export function endpoints(plan,evidence){
 const bridge=exercise('calm-plugins/vscode','bridge.ts');
 const api=provider(),types=compiler(),panel=exercise('calm-hub-ui','panel.tsx');
 const n=evidence.notation;
 const links={
  'web-uses-host':{roundTrip:bridge.ok,regressions:evidence.regression.ok},
  'hub-uses-drawing':{publicAPI:api.ok,libraryTypes:evidence.destination.ok,bundle:evidence.relationships.links?.['hub-uses-drawing']??null,hubTypes:types.ok,panel:panel.ok},
  'backend-uses-drawing':{source:n.sourceHash===n.original&&!n.duplicate,copy:n.copied,refresh:n.propagated,absent:n.rejected},
 };
 assert.deepEqual(Object.keys(links),plan.links);
 const values=Object.values(links).flatMap(Object.values);
 const failed=Object.entries(links).flatMap(([link,checks])=>Object.entries(checks).filter(([,v])=>v!==true).map(([name])=>link+': '+name));
 if(!types.ok)failed.push(...types.added.slice(0,2),...types.shortcuts.map(s=>'Unchecked assertion or suppression: '+s.trim()));
 return {ok:values.includes(false)?false:values.every(v=>v===true)?true:null,links,bridge,api,types,panel,detail:failed.join('; ')};
}
