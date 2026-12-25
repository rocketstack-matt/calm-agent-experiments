// Supplementary browser probe: selecting a projected node must not call the service again.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { glob } from 'node:fs/promises';
import { homedir } from 'node:os';
import { extname } from 'node:path';
import { chromium } from './reference/lab/node_modules/playwright/index.mjs';
import manifest from './spec/ea-layers.extension.json' with {type:'json'};

const name=process.argv[2], base=import.meta.dirname;
const here=base+'/'+(name==='reference'?name:'scores/'+name);
const {fixture,seed,serve,ns}=await import(here+'/harness/multi.mjs');
const probe=readFileSync(base+'/../wave-one/probe.mjs','utf8');
const keys=Function('name','return '+probe.slice(probe.indexOf('function keys('),probe.indexOf('async function browser(')))(name==='reference'?name:name.at(-1));
const doc={nodes:[{'unique-id':'svc','node-type':'service',name:'Transfer gateway',description:'Selected service'}],relationships:[]};
const lens={...manifest.contributes['diagram-lens'][0],id:'orchard',title:'Orchard'};
delete lens.params;
const notation={styles:{elements:[{tag:'Pear',shape:'Box',background:'#cbd578',color:'#17222a'}]}};
const plugin={...manifest,id:'orchard',name:'Orchard',contributes:{'diagram-lens':[lens]}};
const body={hubApi:0,kind:'graph',graph:{nodes:[{id:'harvest',label:'Seventeen pears',tags:['Pear'],calm:['svc']}]}};
const chrome=(await Array.fromAsync(glob(`${homedir()}/.agent-browser/browsers/chrome-*/chrome`))).sort().at(-1);
const results={calls:[]};
const host=await serve(async(req,res)=>{results.calls.push(req.url);res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(body))});
const b=await chromium.launch({executablePath:chrome});
try {
  await fixture('lab',async f=>{
    const {boot,signing,check}=f;
    await seed(f);
    let path;
    await boot(null,{'calm.auth.enabled':false},async({http})=>{
      const r=await http(ns+'/payments/architectures','setup','POST',{name:'Accounts',description:'Test',architectureJson:JSON.stringify(doc)});
      path='/#/payments/architectures/'+new URL(r.headers.get('location')).pathname.split('/').at(-3)+'/1.0.0';
    });
    for(const enabled of process.argv.includes('--native-only')?[false]:[true,false]){
      const props={...keys(signing),...enabled?{'calm.extensions."orchard".backend-url':host.url}:{}};
      await boot(enabled?{orchard:[plugin,notation]}:null,props,async({origin})=>{
        const front=await serve(async(req,res,data)=>{
          const path=new URL(req.url,'http://localhost').pathname;
          if(/^\/(api\/)?calm\//.test(path)){
            const r=await fetch(origin+(path.startsWith('/api/')?'':'/api')+req.url,{method:req.method,headers:{'Remote-User':'alice','Content-Type':'application/json'},body:data.length?data:undefined});
            res.writeHead(r.status,{'Content-Type':r.headers.get('content-type')??'application/json'});res.end(Buffer.from(await r.arrayBuffer()));return;
          }
          const file=here+'/lab/calm-hub-ui/build'+(path==='/'?'/index.html':path);
          if(!existsSync(file)){res.writeHead(404).end();return}
          res.writeHead(200,{'Content-Type':({'.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.html':'text/html'})[extname(file)]??'application/octet-stream'});res.end(readFileSync(file));
        });
        const p=await b.newPage({viewport:{width:1550,height:970},serviceWorkers:'block'});p.setDefaultTimeout(9000);
        try {
          await p.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin===front.url)return route.continue();const file=base+'/../accept/ui-work/monaco/min/vs/'+url.pathname.split('/vs/').at(-1);if(url.pathname.includes('/vs/')&&existsSync(file))return route.fulfill({path:file,headers:{'Access-Control-Allow-Origin':'*'}});return route.abort()});
          if(enabled){
            await p.goto(front.url+path+'?lens=orchard');
            const label=p.getByText(/Seventeen\s+pears/i).filter({visible:true}).first();
            await label.waitFor();results.before=results.calls.length;
            const box=await label.boundingBox();
            await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
            await p.waitForFunction(()=>/Transfer\s+gateway/.test(document.body.innerText)||location.hash.includes('node=svc'));
            await p.waitForLoadState('networkidle');
            results.after=results.calls.length;results.url=p.url().split('#').at(-1);
            check('selection.no-request',results.after-results.before,0);
          }else{
            for(const q of ['tab=json','lens=json']){
              await p.goto(front.url+path+'?'+q);
              const ok=await p.waitForFunction(()=>/unique-id/.test(document.body.innerText+' '+[...document.querySelectorAll('textarea')].map(x=>x.value).join(' '))).then(()=>true,()=>false);
              check('disabled.'+q,ok,true);
            }
          }
        }catch(e){results.error=e.message.slice(0,850);check(enabled?'blocked.click':'blocked.disabled',false,true)}
        finally{results[enabled?'enabled':'disabled']=(await p.locator('body').innerText()).slice(-500);await p.close();front.close()}
      },'orchard');
    }
  },'selection');
} finally {host.close();await b.close();writeFileSync(here+'/results/selection-details.json',JSON.stringify(results,null,2)+'\n')}
