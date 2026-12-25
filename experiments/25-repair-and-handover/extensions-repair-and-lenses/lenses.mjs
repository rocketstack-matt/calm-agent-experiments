import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {glob} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {setTimeout as pause} from 'node:timers/promises';
import {homedir} from 'node:os';
import {extname} from 'node:path';
import {isDeepStrictEqual as eq} from 'node:util';
import {chromium} from './reference/lab/node_modules/playwright/index.mjs';
import Ajv from './reference/lab/node_modules/ajv/dist/2020.js';
const run=process.argv[2],base=import.meta.dirname,here=base+'/'+(run==='reference'?run:'scores/'+run),name=run==='reference'?run:run.at(-1);
const spec=x=>JSON.parse(read(base+'/spec/'+x+'.json'));
const ajv=new Ajv({strict:false,validateFormats:false});ajv.addSchema(spec('v2-blocks.schema'));
const valid=ajv.compile(spec('v2-lens.schema'));
const harness=here+'/harness/';
const lib=read(harness+'fixture.mjs','utf8').replace(/    if\(manifest\)\{mkdirSync.*\}/,`    if(manifest)for(const [id,[m,n]] of Object.entries(manifest)){mkdirSync(dir+'/'+id);writeFileSync(dir+'/'+id+'/extension.json',JSON.stringify(m));if(n)writeFileSync(dir+'/'+id+'/notation.json',JSON.stringify(n))}`);
write(harness+'multi.mjs',lib);
const {fixture,seed,serve,ext,ns}=await import(harness+'multi.mjs');
const proxySource=read(base+'/../wave-one/probe.mjs','utf8');
const keys=Function('name','return '+proxySource.slice(proxySource.indexOf('function keys('),proxySource.indexOf('async function browser(')))(name);
const hosts={},calls=[],providers=[],records={};
const ids=['c4','ea-layers'];
const plugins=Object.fromEntries(ids.map(id=>[id,[spec(id+'.extension'),spec(id+'.notation')]]));
const third=structuredClone(plugins['ea-layers']);third[0].id='orchard';third[0].name='Inventory';
const lens=third[0].contributes['diagram-lens'][0];lens.id='orchard';lens.title='Orchard';delete lens.params;
third[1]={styles:{elements:[{tag:'Pear',shape:'Box',background:'#cbd578',color:'#17222a'}]}};
const other={hubApi:0,kind:'graph',graph:{nodes:[{id:'harvest',label:'Seventeen pears',tags:['Pear'],calm:['svc']}]}};
if(!valid(other))throw Error(JSON.stringify(valid.errors));
const node=(id,type,label,link)=>({'unique-id':id,'node-type':type,name:label,description:label,...link?{details:{'detailed-architecture':link}}:{}});
const child={nodes:[node('engine','service','Balance calculator')],relationships:[]};
const map={'unique-id':'bank','node-types':{service:'container'}};
const model=link=>({nodes:[node('client','actor','Account holder'),node('sys','system','Clearing system'),node('svc','service','Transfer gateway',link),node('db','database','Posting store'),node('protected','system','Other team',ns+'/restricted/architectures/1/versions/1.0.0')],relationships:[{'unique-id':'owns','relationship-type':{'composed-of':{container:'sys',nodes:['svc','db']}}},{'unique-id':'uses','relationship-type':{connects:{source:{node:'client'},destination:{node:'svc'}}}}]});
const root=here+'/lab/calm-hub-extensions/';
async function service(id,env={CALM_OPEN_ACCESS:'true'}){
  const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;socket.close();await once(socket,'close');
  const dir=root+id,url=`http://127.0.0.1:${port}`;
  if(!existsSync(dir+'/dist/main.js'))return null;
  const p=spawn(process.execPath,['dist/main.js'],{cwd:dir,env:{PATH:process.env.PATH,HOST:'127.0.0.1',PORT:String(port),...env}});providers.push(p);
  let error='';p.stderr.on('data',x=>error+=x);p.stdout.resume();
  for(let n=0;n<100&&p.exitCode===null;n++){
    try{await fetch(url+'/health',{signal:AbortSignal.timeout(500)});return url}catch{await pause(50)}
  }records[id+'-error']=error.slice(0,300);return null;
}
const observations={},secure={};let outage=false;
async function browser(origin,id,check){
  const front=await serve(async(req,res,body)=>{
    let path=new URL(req.url,'http://localhost').pathname;
    if(/^\/(api\/)?calm\//.test(path)){
      const r=await fetch(origin+(path.startsWith('/api/')?'':'/api')+req.url,{method:req.method,headers:{'Remote-User':'alice','Content-Type':'application/json'},body:body.length?body:undefined});
      res.writeHead(r.status,{'Content-Type':r.headers.get('content-type')??'application/json'});res.end(Buffer.from(await r.arrayBuffer()));return;
    }
    if(path==='/')path='/index.html';
    const file=here+'/lab/calm-hub-ui/build'+path;
    if(!existsSync(file)){res.writeHead(404).end();return}
    res.writeHead(200,{'Content-Type':({'.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.html':'text/html','.png':'image/png'})[extname(file)]??'application/octet-stream'});res.end(read(file));
  });
  const chrome=(await Array.fromAsync(glob(`${homedir()}/.agent-browser/browsers/chrome-*/chrome`))).sort().at(-1);
  const b=await chromium.launch({executablePath:chrome});
  try{
    const p=await b.newPage({viewport:{width:1550,height:970},serviceWorkers:'block'});p.setDefaultTimeout(6500);
    await p.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin===front.url)return route.continue();const file=base+'/../accept/ui-work/monaco/min/vs/'+url.pathname.split('/vs/').at(-1);if(url.pathname.includes('/vs/')&&existsSync(file))return route.fulfill({path:file,headers:{'Access-Control-Allow-Origin':'*'}});return route.abort()});
    const go=async(q,expected,who)=>{
      const start=calls.length;
      await p.goto(`${front.url}/#/payments/architectures/${id}/1.0.0?${q}`,{waitUntil:'domcontentloaded'});
      const ok=await p.waitForFunction(re=>new RegExp(re,'i').test(document.body.innerText+' '+[...document.querySelectorAll('svg text,textarea')].map(x=>x.textContent||x.value).join(' ')),expected,{timeout:7500}).then(()=>true,()=>false);
      const activity=calls.slice(start).map(x=>x.id);
      observations[q]={text:(await p.locator('body').innerText()).slice(-600),activity,url:p.url().split('#').at(-1)};
      check('browser.'+q,[ok,who?activity.includes(who):!activity.length],[true,true]);
    };
    await go('lens=orchard','Seventeen\\s+pears','orchard');
    await go('lens=c4&level=context','Clearing system','c4');
    await go('lens=layers&view=layered','Posting store','ea-layers');
    outage=true;await go('lens=orchard&node=svc','fail|unavailable|could not|error|cannot|unable|503','orchard');
    await go('tab=json','unique-id');await go('lens=json','unique-id');await go('lens=calm','Transfer gateway');
  }finally{await b.close();front.close();outage=false}
}
try{
 await fixture('lab',async f=>{
  const {check,boot,signing}=f;
  const attempt=async(k,fn)=>{try{await fn()}catch(e){records[k]=e.message.slice(-850);check('blocked.'+k,false,true)}};
  const props={...keys(signing)};
  for(const id of [...ids,'orchard']){
    const url=id==='orchard'?null:await service(id);
    if(id!=='orchard'){
      check('start.'+id,!!url,true);
      for(const [i,file] of ['extension','notation'].entries())check('files.'+id+'.'+file,existsSync(root+id+'/'+file+'.json')&&eq(JSON.parse(read(root+id+'/'+file+'.json')),plugins[id][i]),true);
    }
    hosts[id]=await serve(async(req,res,body)=>{
      const claim=req.headers['x-calm-hub-identity']?.split('.')[1];const hash=createHash('sha256').update(body).digest('base64url');
      calls.push({id,path:req.url,body:body.length?JSON.parse(body):{},hash:!!claim&&JSON.parse(Buffer.from(claim,'base64url')).bdh===hash});
      if(outage){res.writeHead(503).end();return}
      if(id==='orchard'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(other));return}
      if(!url){res.writeHead(503).end();return}
      const r=await fetch((secure[id]||url)+req.url,{method:req.method,body,headers:{'content-type':'application/json','x-calm-hub-identity':req.headers['x-calm-hub-identity']??''}});
      res.writeHead(r.status,{'content-type':'application/json'});res.end(Buffer.from(await r.arrayBuffer()));
    });props[`calm.extensions."${id}".backend-url`]=hosts[id].url;
  }
  await seed(f);let id,doc,link;
  await boot(null,{'calm.auth.enabled':false},async({http})=>{
    const publish=async(space,d)=>{const r=await http(ns+'/'+space+'/architectures','setup','POST',{name:'Accounts',description:'Banking',architectureJson:JSON.stringify(d)});if(r.status!==201)throw Error(r.text);return new URL(r.headers.get('location')).pathname};
    await http(ns,'setup','POST',{name:'restricted',description:'Private'});
    const grants=ns+'/restricted/user-access';const wildcard=(await http(grants,'setup')).data.find(x=>x.username==='*');await http(grants+'/'+wildcard.userAccessId,'setup','DELETE');
    await publish('restricted',{nodes:[node('secret','service','Private Canary')],relationships:[]});
    link=await publish('payments',child);doc=model(link);
    doc.nodes.push(node('host','server','East host'));
    doc.relationships.push({'unique-id':'install','relationship-type':{'deployed-in':{container:'host',nodes:['svc','db']}}});
    id=(await publish('payments',doc)).split('/').at(-3);
    const newer={nodes:[node('other','service','Different release')],relationships:[]};
    check('setup.version',(await http(ns+`/payments/architectures/${id}/versions/1.1.0`,'setup','POST',{name:'Accounts',description:'Next',architectureJson:JSON.stringify(newer)})).status,201);
    const path=ns+'/payments/conventions/c4-mapping';const m=await http(path,'setup','POST',{name:'Mapping',description:'Test mapping',conventionJson:JSON.stringify(map)});
    check('setup.mapping',m.status,201);
    if(m.status===201)check('setup.default',(await http(path+'/default','setup','PUT',{conventionId:Number(new URL(m.headers.get('location')).pathname.split('/').at(-3)),version:'1.0.0'})).status,200);
  });
  const path=(key,v='?version=1.0.0')=>`${ext}/${key}/api/lens/payments/architectures/${id}${v}`;
  await attempt('enabled',()=>boot({...plugins,orchard:third},props,async({http,origin})=>{
    for(const s of ['blocks','notation','lens'])check('schema.'+s,eq((await http(ext+'/schema/0/'+s+'.schema.json')).data,spec('v2-'+s+'.schema')),true);
    check('notation.core',eq((await http(ext+'/notations/core')).data,spec('core')),true);
    for(const [app,l] of [['c4','c4'],['ea-layers','layers'],['orchard','orchard']])check('notation.'+app,eq((await http(`${ext}/${app}/lenses/${l}/notation`)).data,(plugins[app]??third)[1]),true);
    for(const [label,user,v,status] of [['denied','outsider','?version=1.0.0',403],['absent','reader','?version=8.0.0',404],['missing','reader','',400]]){
      const n=calls.length;check('context.'+label,[(await http(path('c4',v),user,'POST',{})).status,calls.length-n],[status,0]);
    }
    for(const [app,param] of [['c4','level=context'],['c4','level=container&scope=sys'],['c4','level=component&scope=svc'],['c4','level=deployment'],['ea-layers','view=layered'],['ea-layers','view=application'],['orchard','']]){
      const n=calls.length;const r=await http(path(app)+'&'+param,'reader','POST',{document:{injected:true}}),last=calls[n],b=last?.body;
      const tag=app+'.'+param;const nodes=r.data?.graph?.nodes??[];
      records[tag]={status:r.status,labels:nodes.map(v=>v.label),groups:r.data?.graph?.groups?.map(v=>v.label),path:last?.path,error:r.status===200?undefined:r.text.slice(0,170)};
      check('graph.'+tag,[r.status,valid(r.data),last?.id],[200,true,app]);
      const labels=records[tag].labels.join(' '),groups=(records[tag].groups??[]).join(' ');
      const [need,omit,group]=({
        'level=context':[['Account holder','Clearing system'],['Transfer gateway']],
        'level=container&scope=sys':[['Transfer gateway','Posting store'],['Balance calculator']],
        'level=component&scope=svc':[['Balance calculator'],['Posting store']],
        'level=deployment':[['Transfer gateway','Posting store'],['Account holder'],['East host']],
        'view=layered':[['Posting store','Account holder','Transfer gateway'],[],['business','application','technology']],
        'view=application':[['Transfer gateway'],['Posting store','Account holder']],
        '':[['Seventeen pears'],[]]})[param];
      check('meaning.'+tag,[need.filter(x=>!labels.includes(x)),omit.filter(x=>labels.includes(x)),(group??[]).filter(x=>!groups.toLowerCase().includes(x.toLowerCase()))],[[],[],[]]);
      if(!valid(r.data))records[tag].schemaError=valid.errors?.[0];
      check('data.'+tag,[eq(b?.document,doc),last?.hash,eq(b?.linked??{},app==='c4'?{[link]:child}:{}),eq(b?.conventions?.['c4-mapping']?.convention,app==='c4'?map:undefined),!JSON.stringify(b??{}).includes('Private Canary')],[true,true,true,true,true]);
    }
    for(const app of ids){
      secure[app]=await service(app,{CALM_HUB_URL:origin,CALM_HUB_ISSUER:'https://hub.example.test'});
      if(!secure[app]){check('signed.'+app,false,true);continue}
      const unsigned=await fetch(secure[app]+`/lens/payments/architectures/${id}?version=1.0.0`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({hubApi:0,document:doc})});
      const signed=await http(path(app),'reader','POST',{});
      check('signed.'+app,[signed.status,[401,403].includes(unsigned.status)],[200,true]);
      delete secure[app];
    }
    await attempt('ui',()=>browser(origin,id,check));
  }));
  await attempt('readonly',()=>boot(plugins,{...props,'calm.readonly':true},async({http})=>{const n=calls.length;check('readonly',[(await http(path('ea-layers'),'reader','POST',{})).status,calls.length-n],[200,1])}));
  for(const variant of ['missing-notation','reserved','bad-method','duplicate']){
    const m=structuredClone(plugins);
    if(variant==='missing-notation')m.c4[1]=null;
    if(variant==='reserved')m.c4[0].contributes['diagram-lens'][0].id='json';
    if(variant==='duplicate')m.c4[0].contributes['diagram-lens'][0].id='layers';
    if(variant==='bad-method')m.c4[0].routes[0].method='GET';
    const logs=await boot(m,props);check('startup.'+variant,logs!=='Unexpected startup success',true);records[variant]=logs.split('\n').filter(x=>x.includes('Caused by:')).at(-1)?.slice(-300);
  }
 },'lenses');
}finally{
 for(const h of Object.values(hosts))h.close();for(const proc of providers)if(proc.exitCode===null)proc.kill();
 write(here+'/results/lens-details.json',JSON.stringify({records,observations},null,2));
}
