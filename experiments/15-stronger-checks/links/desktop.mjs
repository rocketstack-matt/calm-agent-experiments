import {chromium} from 'playwright';
import {spawn,execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {setTimeout as pause} from 'node:timers/promises';
const base=resolve(process.env.CANVAS_RUNS||'sandbox/canvas-test'), lab=import.meta.dirname;
const [key]=process.argv.slice(2),root=join(base,'check-'+key),ext=join(root,'calm-plugins/vscode');
const dir=fs.mkdtempSync(join(root,'sandbox/native-')),project=join(dir,'project'),profile=join(dir,'profile');
const write=(file,text)=>fs.writeFileSync(join(dir,file),typeof text==='string'?text:JSON.stringify(text,null,2));
fs.mkdirSync(project);fs.mkdirSync(join(profile,'User'),{recursive:true});
write('profile/User/settings.json',{'calm.hub.autoConnect':false,'workbench.startupEditor':'none','workbench.tips.enabled':false,'window.restoreWindows':'none','telemetry.telemetryLevel':'off','update.mode':'none','workbench.sideBar.location':'right','workbench.activityBar.location':'hidden','workbench.secondarySideBar.defaultVisibility':'hidden','chat.disableAIFeatures':true,'extensions.autoUpdate':false,'json.schemaDownload.enable':false});
const node=(id,type,name)=>({'unique-id':id,'node-type':type,name,description:name+' description'});
const doc={$schema:'https://calm.finos.org/release/1.4/meta/calm.json',nodes:[node('buyer','actor','Customer'),node('shop','system','OnDiskShop'),node('api','service','SalesAPI')],relationships:[{'unique-id':'contains','relationship-type':{'composed-of':{container:'shop',nodes:['api']}}},{'unique-id':'calls','relationship-type':{connects:{source:{node:'buyer'},destination:{node:'api'}}},description:'Buys'}]};
const mode=process.env.MODE||'desktop';
const equivalent=process.env.EQUIVALENT==='1';
const panel=mode==='panel'||mode==='panel-control';
if(mode==='panel-control')doc.relationships=doc.relationships.filter(r=>r['unique-id']!=='calls');
const independent=mode==='project'||mode==='parent';
if(independent)execFileSync('git',['init','-q'],{cwd:project});
const workspaceMapping=independent||['mapping','inherited','absolute'].includes(mode);
if(['layout','audit','samples'].includes(mode)||workspaceMapping||panel)doc.metadata={_layout:{buyer:{x:60,y:0},shop:{x:-165,y:65,w:650,h:470},api:{x:225,y:195}}};
write('project/shop.architecture.json',doc);
if(workspaceMapping){
 fs.mkdirSync(join(project,'.calm-workspace'));
 write('project/.calm-workspace/config.json',{c4:{mapping:'mapping.json'}});
 if(mode==='project'){
  write('project/mapping.json',{'unique-id':'shop-map','node-types':{actor:'hidden',system:'software-system',service:'container'}});
 }else if(mode!=='mapping'){
  const parent=mode==='inherited'?'./base-map.json':pathToFileURL(join(project,'base-map.json')).href;
  write('project/mapping.json',{'unique-id':'shop-map',extends:parent,'node-types':{service:'container'}});
  write('project/base-map.json',{'unique-id':'base-map','node-types':{actor:'hidden',system:'software-system'}});
 }else write('project/mapping.json',{'unique-id':'custom-map','node-types':{actor:'person',system:'software-system',service:'container'}});
}
const log=fs.openSync(join(dir,'vscode.log'),'w');
const args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-extensions','--skip-welcome','--skip-release-notes','--disable-workspace-trust','--disable-telemetry','--no-proxy-server','--remote-debugging-port=0',`--user-data-dir=${profile}`,`--extensions-dir=${dir}/addons`,`--extensionDevelopmentPath=${ext}`,`--extensionTestsPath=${lab}/open.cjs`,project];
const child=spawn(join(base,'VSCode-linux-x64/code'),args,{env:{...process.env,CANVAS_FIXTURE:dir},stdio:['ignore',log,log]});
const exit=once(child,'exit');
async function until(fn,ms=18000){const due=Date.now()+ms;do{const r=await fn();if(r)return r;if(child.exitCode!==null)throw Error('exited '+child.exitCode);await pause(140)}while(Date.now()<due);throw Error('not ready: '+fn.toString().slice(0,80))}
let browser,frame,page; const record={key,errors:[],views:{},version:'1.151.1'};
const controls=async()=>frame.evaluate(()=>[...document.querySelectorAll('button,select,[role=button],input')].filter(b=>b.getBoundingClientRect().width).map(b=>[b.tagName,b.getAttribute('aria-label'),b.title,b.innerText?.slice(0,70)].filter(Boolean).join(':')).filter(t=>/lens|c4|layer|view|context|canvas|edit/i.test(t)).slice(0,22));
try{
 const ws=await until(()=>fs.readFileSync(join(dir,'vscode.log'),'utf8').match(/DevTools listening on (ws:.*)/)?.[1]);
 browser=await chromium.connectOverCDP(ws);
 await until(()=>fs.existsSync(join(dir,'observed.json')),35000);
 page=await until(()=>browser.contexts()[0].pages().find(p=>p.url().includes('workbench')));
 page.on('pageerror',err=>record.errors.push(err.message.slice(0,130)));
 record.browserRequests=[];
 page.on('request',r=>{if(/^https?:/.test(r.url()))record.browserRequests.push({method:r.method(),canary:(r.url()+(r.postData()||'')).includes('UnsavedShop')})});
 if(panel){
  record.command=process.env.CANVAS_COMMAND;
  record.relationships=doc.relationships.map(r=>r['unique-id']);
  for(const [name,button,title] of [['C4',null,/Context diagram/],['Container','Container',/Container diagram/],['Layers','Layers',/Layered/i],['Application','Application cooperation',/Application cooperation/i]]){
   if(button)await frame.getByRole('button',{name:button,exact:true}).click({timeout:3000});
   frame=await until(async()=>{for(const f of page.frames())if(await f.locator('h1').filter({hasText:title}).count().catch(()=>0))return f},6000);
   record.views[name]={title:await frame.locator('h1').innerText(),labels:await frame.locator('svg text').allTextContents(),buttons:await frame.locator('button').allTextContents()};
  }
 }else{
 frame=await until(async()=>{for(const f of page.frames())if(f!==page.mainFrame()&&await f.locator('#root').count().catch(()=>0))return f});
 await frame.locator('#root > *').first().waitFor({timeout:12000});
 if(mode!=='desktop'){
  await until(async()=>await frame.locator('body').innerText().then(t=>t.includes('UnsavedShop')),6000).catch(()=>{});
  if(!doc.metadata)await until(()=>fs.readFileSync(join(dir,'observed.json'),'utf8').includes('"unchanged":false'),2500).catch(()=>{});
  record.beforeClick=JSON.parse(fs.readFileSync(join(dir,'observed.json')));
 }
 record.controls=await controls();
 record.start=(await frame.locator('body').innerText()).slice(0,350);
 if(process.env.INSPECT)await page.screenshot({path:join(dir,'start.jpg')});
 await frame.evaluate(()=>{
  window.graphs=[];
  function visit(x,d=0){if(!x||typeof x!=='object'||d>5)return;if(x.graph?.nodes){window.graphs.push(x);return}for(const a of Object.values(x))visit(a,d+1)}
  window.addEventListener('message',e=>visit(e.data));
 });
 async function choose(re){
  for(const sel of await frame.locator('select:visible').all()){
   for(const opt of await sel.locator('option').all())if(re.test((await opt.innerText()).trim())){await sel.selectOption({value:await opt.evaluate(el=>el.value)},{timeout:2200});return true}
  }
  const candidates=await frame.locator('button:visible,[role=tab]:visible,[role=radio]:visible,[role=button]:visible').filter({hasText:re}).all();
  for(const b of candidates.reverse())if(await b.isEnabled()){
   try{await b.click({timeout:2200});return true}catch{if(candidates.length===1){await b.focus({timeout:1500});await b.press('Enter',{timeout:1500});record.keyboard=true;return true}}
  }
  return false;
 }
 const grouped=equivalent&&record.controls.some(s=>s.endsWith(':Lenses'));
 const drawn=()=>frame.evaluate(grouped=>[...document.querySelectorAll(grouped?'.react-flow__node:has(.react-flow__handle)':'svg text,svg [aria-label],svg [data-node]')].filter(n=>(n.closest('svg')||n).getBoundingClientRect().width).map(n=>grouped?n.textContent:n.getAttribute('aria-label')||n.textContent).join(' ').slice(0,800),grouped);
 for(const [name,re] of [['C4',/^\s*C4( model| view| lens)?\s*$/i],['Layers',/^\s*(EA |Enterprise architecture )?Layers( view| lens)?\s*$/i]]){
  if(mode==='idle'||(name==='Layers'&&workspaceMapping))continue;
  const view=record.views[name]={};
  try{
   await frame.evaluate(()=>window.graphs.length=0);
   if(grouped){await choose(/^Lenses$/i);await frame.getByText('Back to editing',{exact:true}).waitFor({timeout:3000})}
   view.chosen=await choose(re);if(!view.chosen)continue;
   await until(async()=>/UnsavedShop|OnDiskShop/.test(await drawn()),5000).catch(()=>{});
   view.labels=await drawn();view.controls=await controls();view.body=(await frame.locator('body').innerText()).slice(0,390);
   view.replies=await frame.evaluate(()=>window.graphs.slice(-2));
   if(process.env.INSPECT)await page.screenshot({path:join(dir,name+'.jpg')});
   if(mode==='audit'){
    view.focus=await frame.evaluate(()=>document.activeElement.tagName);
    await page.keyboard.press('Control+a');await page.keyboard.press('Delete');
   }
   view.secondary=await choose(name==='C4'?/^\s*Containers?\s*$/i:/^\s*Application cooperation\s*$/i);
   if(view.secondary){
    await until(async()=>await frame.evaluate(()=>/^(Container diagram|Application cooperation)/.test(window.graphs.at(-1)?.title)||/(Container diagram: |Application cooperation view)/.test(document.body.innerText)),3000).catch(()=>{});
    view.after=await frame.evaluate(()=>window.graphs.at(-1)?.title);
    view.afterText=await frame.evaluate(()=>document.body.innerText.match(/Container diagram: [^\n]+|Application cooperation view/)?.[0]);
    view.alt=await frame.evaluate(()=>window.graphs.at(-1));
   }
   view.back=await choose(equivalent?/^\s*(CALM|Edit in Canvas|Back to editing)\s*$/i:/^\s*(Edit|Canvas|Editor|Edit canvas|Edit architecture|Back to canvas|Architecture|Design|Back to CALM|Close)\s*$/i);
   view.editToolbar=await frame.getByText('Export SVG',{exact:true}).first().waitFor({state:'visible',timeout:1600}).then(()=>true,()=>false);
   if(equivalent)view.editToolbar&&=await frame.getByText(/^(Container diagram: |Application cooperation view)/).first().waitFor({state:'hidden',timeout:3000}).then(()=>true,()=>false);
  }catch(e){view.error=e.message.slice(0,160)}
 }
 }
}catch(e){record.error=e.message.slice(0,220)}finally{
 write('done','1');
 if(browser)await browser.close();
 await Promise.race([exit,pause(6000,{},{ref:false})]);
 if(child.exitCode===null)child.kill('SIGTERM');
 if(fs.existsSync(join(dir,'observed.json')))record.document=JSON.parse(fs.readFileSync(join(dir,'observed.json')));
 if(panel)record.renderLog=fs.readFileSync(join(dir,'vscode.log'),'utf8').replaceAll(root,'<checkout>').split('\n').filter(s=>/rejected promise not handled|at (renderLens|LensPanel)/.test(s)).slice(0,4);
 console.log(dir,JSON.stringify(record).slice(0,1250));
 const out=join(lab,equivalent?'equivalent-'+mode:mode);
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(join(out,key+'.json'),JSON.stringify(record,null,2)+'\n');
}
