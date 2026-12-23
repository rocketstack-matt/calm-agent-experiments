import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as pause} from 'node:timers/promises';
const dir=process.argv[2],project=join(dir,'project'),profile=join(dir,'profile');
const views=process.argv.slice(3);
const write=(file,data)=>{fs.mkdirSync(join(dir,file,'..'),{recursive:true});fs.writeFileSync(join(dir,file),JSON.stringify(data,null,2))};
const node=(id,type,name)=>({'unique-id':id,'node-type':type,name,description:name});
write('project/shop.architecture.json',{$schema:'https://calm.finos.org/release/1.4/meta/calm.json',nodes:[node('buyer','actor','HIDDEN-BUYER'),node('system','system','OnDiskShop'),node('api','service','Orders')],relationships:[{'unique-id':'owns','relationship-type':{'composed-of':{container:'system',nodes:['api']}}},{'unique-id':'request','relationship-type':{connects:{source:{node:'buyer'},destination:{node:'api'}}},description:'Submits'}],metadata:{_layout:{buyer:{x:0,y:0},system:{x:20,y:70,w:540,h:435},api:{x:140,y:180}}}});
execFileSync('git',['init','-q'],{cwd:project});
write('project/.calm-workspace/config.json',{c4:{mapping:'local.json'}});
write('project/local.json',{'unique-id':'local',extends:pathToFileURL(join(project,'team.json')).href,'node-types':{service:'container'}});
write('project/team.json',{'unique-id':'team','node-types':{actor:'hidden',system:'software-system'}});
write('profile/User/settings.json',{'calm.hub.autoConnect':false,'workbench.startupEditor':'none','telemetry.telemetryLevel':'off','update.mode':'none','chat.disableAIFeatures':true,'json.schemaDownload.enable':false,'extensions.autoUpdate':false});
const log=join(dir,'output.log'),fd=fs.openSync(log,'w');
const args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-extensions','--skip-welcome','--skip-release-notes','--disable-workspace-trust','--disable-telemetry','--no-proxy-server','--remote-debugging-port=0',`--user-data-dir=${profile}`,`--extensions-dir=${dir}/addons`,`--extensionDevelopmentPath=${resolve('calm-plugins/vscode')}`,`--extensionTestsPath=${import.meta.dirname}/open.cjs`,project];
const child=spawn(fs.realpathSync('sandbox/code'),args,{env:{...process.env,CANVAS_FIXTURE:dir},stdio:['ignore',fd,fd]});
const done=once(child,'exit');let browser;
async function until(fn,reason,ms=18000){const end=Date.now()+ms;do{const x=await fn();if(x)return x;if(child.exitCode!==null)break;await pause(150)}while(Date.now()<end);throw Error(reason)}
const results={};
try{
 const ws=await until(()=>fs.readFileSync(log,'utf8').match(/DevTools listening on (ws:.*)/)?.[1],'Desktop did not start');
 browser=await chromium.connectOverCDP(ws);
 await until(()=>fs.existsSync(join(dir,'observed.json')),'Open Canvas did not complete',35000);
 const page=await until(()=>browser.contexts()[0].pages().find(p=>p.url().includes('workbench')),'No workbench');
 const frame=await until(async()=>{for(const f of page.frames())if(f!==page.mainFrame()&&await f.locator('#root').count().catch(()=>0))return f},'No Canvas frame');
 await frame.locator('#root > *').first().waitFor({timeout:16000});
 const select=async(pattern)=>{
  const item=frame.locator('button:visible,[role=tab]:visible,[role=radio]:visible,[role=button]:visible').filter({hasText:pattern}).last();
  if(await item.count())return item.click({timeout:3500});
  for(const opt of await frame.locator('select:visible option').all())if(pattern.test((await opt.textContent()).trim()))return opt.locator('..').selectOption({value:await opt.evaluate(el=>el.value)});
  throw Error('Missing control '+pattern);
 };
 await frame.getByText('Export SVG',{exact:true}).first().waitFor({timeout:9000});
 await frame.evaluate(()=>{
  function visit(x,d=0){if(!x||typeof x!=='object'||d>5)return;if(x.graph?.nodes){window.replies++;return}for(const a of Object.values(x))visit(a,d+1)}
  window.addEventListener('message',e=>visit(e.data));
 });
 for(const view of views){
  await frame.evaluate(()=>window.replies=0);
  await select(view==='C4'?/^\s*C4( model| view| lens)?\s*$/i:/^\s*(EA |Enterprise architecture )?Layers( view| lens)?\s*$/i);
  const replies=await until(()=>frame.evaluate(()=>window.replies),`web-uses-host: no ${view} graph reply`,9000);
  const labels=await until(async()=>{const t=await frame.locator('svg text:visible').allTextContents();return t.join(' ').includes('UnsavedShop')&&t},`No ${view} SVG for the unsaved buffer`,9000);
  results[view]={replies,labels:labels.slice(0,16)};
  if(view==='C4'&&labels.join(' ').includes('HIDDEN-BUYER'))throw Error('C4 still shows the actor hidden by an inherited file: mapping');
  await select(/^\s*(CALM|Edit in Canvas|Edit|Canvas|Editor|Edit canvas|Edit architecture|Back to canvas|Architecture|Design|Back to CALM|Close)\s*$/i);
  await frame.getByText('Export SVG',{exact:true}).first().waitFor({timeout:4000});
 }
 const document=JSON.parse(fs.readFileSync(join(dir,'observed.json')));
 if(!document.unchanged||!document.dirty||!document.onDisk||document.requests.some(r=>r.canary))throw Error('Document or outbound request changed');
 console.log(JSON.stringify({ok:true,results}));
}catch(e){console.log(JSON.stringify({ok:false,detail:e.message.split('\n')[0].slice(0,180),results}))}
finally{
 write('done',1);if(browser)await browser.close();
 await Promise.race([done,pause(4000,{},{ref:false})]);if(child.exitCode===null)child.kill('SIGTERM');
}
