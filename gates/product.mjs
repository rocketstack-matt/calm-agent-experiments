import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import {build} from 'vite';
import {createHash} from 'node:crypto';
const lab=import.meta.dirname,base=resolve(process.env.CANVAS_RUNS||'sandbox/canvas-test');
const id=process.argv[2],key=id+'-initial',dir=join(base,'check-'+key),root=join(dir,'calm-hub-ui');
const out=join(dir,'sandbox/hub-preview'),entry=join(root,'probe.html'),script=join(root,'probe.tsx');
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),sha=b=>createHash('sha256').update(b).digest('hex');
const data=json(join(lab,'http-layout',key+'.json')),result={key,views:{},errors:[]};
const env={...process.env,npm_config_offline:'true',GOMAXPROCS:'2',RAYON_NUM_THREADS:'2'};
const vsix=join(dir,'sandbox/actual.vsix');
try{
 execFileSync('npm',['exec','-w','calm-plugins/vscode','--','vsce','package','--no-dependencies','--out',vsix],{cwd:dir,env,timeout:160000,stdio:'pipe'});
 const files=execFileSync('unzip',['-Z1',vsix],{encoding:'utf8'}).split('\n');
 const main=json(join(dir,'calm-plugins/vscode/package.json')).main.replace(/^\.\//,'');
 result.vsix=[main,'dist/webview/index.js'].map(p=>({path:p,same:files.includes('extension/'+p)&&sha(fs.readFileSync(join(dir,'calm-plugins/vscode',p)))===sha(execFileSync('unzip',['-p',vsix,'extension/'+p],{maxBuffer:64000000}))}));
}catch(e){fs.writeFileSync(join(dir,'sandbox/package.log'),e.stdout+'\n'+e.stderr);result.packageError=true}
const core='calm-hub/src/main/resources/META-INF/calm-extensions/notations/core.json';
const views={};
for(const [name,service] of [['C4','c4'],['Layers','ea-layers']]){
 const folder=join(dir,'calm-hub-extensions',service);
 views[name]={response:data[name].response,extension:json(join(folder,'extension.json')),notation:json(join(folder,'notation.json'))};
}
fs.writeFileSync(entry,'<div id="root" style="height:800px"></div><script type="module" src="./probe.tsx"></script>');
fs.writeFileSync(script,`import React from 'react';import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {ExtensionService} from './src/service/extension-service';
import {DiagramLensView} from './src/extensions/lens/DiagramLensView';
const {response,extension,notation}=${JSON.stringify(views)}[location.hash.slice(1)];
Object.assign(ExtensionService.prototype,{fetchLensNotation:async()=>notation,fetchCoreNotation:async()=>(${read(join(base,'base',core))}),call:async()=>response,fetchDecoratorViews:async()=>[]});
const lens=extension.contributes['diagram-lens'][0];
createRoot(document.querySelector('#root')).render(<MemoryRouter><DiagramLensView extension={extension} lens={lens} context={{namespace:'finos',resourceType:'architectures',resourceId:'7',version:'1.0.0'}} params={{}} onSelectElement={()=>{}} onParamsChange={p=>window.selected=p} document={${JSON.stringify(data.doc)}} /></MemoryRouter>);`);
let browser;
try{
 await build({root,configFile:join(root,'vite.config.ts'),logLevel:'error',build:{outDir:out,emptyOutDir:true,rollupOptions:{input:entry}}});
 browser=await chromium.launch({executablePath:process.env.CHROME});
 for(const name of Object.keys(views)){
  const page=await browser.newPage({viewport:{width:1340,height:910}});page.setDefaultTimeout(6000);
  page.on('pageerror',e=>result.errors.push(e.message.slice(0,160)));
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url()),path=join(out,url.pathname);
   if(url.host!=='fixture.test'||!path.startsWith(out+'/')||!fs.existsSync(path))return route.abort();
   return route.fulfill({path});
  });
  const record=result.views[name]={};
  try{
   await page.goto('https://fixture.test/probe.html#'+name);
   await page.waitForFunction(()=>[...document.querySelectorAll('svg text')].some(t=>t.textContent.includes('UnsavedShop')));
   record.labels=await page.locator('svg text').allTextContents();
   await page.getByRole('button',{name:name==='C4'?'Container':'Application cooperation',exact:true}).first().click();
   record.next=await page.evaluate(()=>window.selected);
  }catch(e){record.error=e.message.slice(0,160);record.body=(await page.locator('body').innerText()).slice(0,250)}
  await page.close();
 }
}finally{if(browser)await browser.close();fs.unlinkSync(entry);fs.unlinkSync(script)}
fs.mkdirSync(join(lab,'product'),{recursive:true});
fs.writeFileSync(join(lab,'product',key+'.json'),JSON.stringify(result,null,2)+'\n');
console.log(id,result.vsix?.every(f=>f.same),...Object.values(result.views).map(v=>v.next||v.error),result.errors.slice(0,1));
