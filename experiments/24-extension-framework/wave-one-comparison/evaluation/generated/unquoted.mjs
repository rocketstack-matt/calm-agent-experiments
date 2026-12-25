import {createPublicKey,verify} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {isDeepStrictEqual as eq} from 'node:util';
import {fixture,seed,serve,queue,reply,ext,api,ns,read,root} from './fixture.mjs';
import {chromium} from 'playwright';
import {glob,readFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {extname} from 'node:path';
const name=process.argv[2],seen=[],k='calm.extensions.queue.',open='/teams/payments/open',post='/teams/payments/requests',query=open+'?limit=2',args={namespace:'payments',limit:2},tool='ext_queue_list-open';
const decode=x=>JSON.parse(Buffer.from(x,'base64url'));
const entries=d=>Array.isArray(d)?d:d?.values??d?.extensions??d?.items??[];
const bool=r=>!!(r.isError||r.rpcError);
const parse=s=>{try{return JSON.parse(s)}catch{return null}};
let hold,drop=false,observations={};
const provider=await serve(async(req,res,body)=>{
  const token=req.headers['x-calm-hub-identity'];const [h,p,s]=token?.split('.')??[];
  seen.push({path:req.url,method:req.method,token,h,p,s,headers:req.headers,header:h&&decode(h),claims:p&&decode(p)});
  if(drop){drop=false;res.destroy();return}
  if(hold&&req.url.includes('hold=')){if(++hold.n===32)hold.full.resolve();await hold.release.promise}
  res.writeHead(200,{'Content-Type':'application/json','ETag':'"v1"'});res.end(JSON.stringify(reply));
});
function keys(signing){
  const [priv,pub]=Object.values(signing),prefix='calm.extensions.signing.';
  if(name==='reference')return signing;
  const suffix=['B','E'].includes(name)?'-file':'';
  return {[prefix+'private-key'+suffix]:priv,[prefix+'public-key'+suffix]:pub,...suffix?{}:{[prefix+(name==='F'?'kid':'key-id')]:'test'}};
}
async function browser(proxy,id,check){
  const chrome=process.env.CHROME_BIN??(await Array.fromAsync(glob(`${homedir()}/.agent-browser/browsers/chrome-*/chrome`))).sort().at(-1);
  const browser=await chromium.launch({executablePath:chrome});
  try{
    const p=await browser.newPage({viewport:{width:1500,height:980},serviceWorkers:'block'});p.setDefaultTimeout(6500);
    await p.route('**/*',r=>new URL(r.request().url()).origin===proxy.url?r.continue():r.abort());
    const visit=async path=>p.goto(`${proxy.url}/#${path}`,{waitUntil:'domcontentloaded'});
    const rendered=()=>p.getByText(/Check the oldest request first/, {exact:false}).first().waitFor({timeout:5500}).then(()=>true,()=>false);
    const text=()=>p.locator('body').innerText().then(t=>t.slice(-750));
    let n=seen.length;
    await visit('/extensions/queue/overview');
    const visible=await rendered(); observations.screen=await text();
    check('browser.screen',[visible,seen.slice(n).some(v=>v.path==='/summary')],[true,true]);
    n=seen.length;await visit(`/payments/architectures/${id}/1.0.0`);
    const tab=p.getByRole('tab',{name:'Extensions',exact:true});
    const sections=p.getByRole('button',{name:/Review queue|Open reviews/i});
    await tab.or(sections).first().waitFor().catch(()=>{});
    if(await tab.isVisible())await tab.click();
    await sections.first().waitFor().catch(()=>{});
    observations.before=await text();
    const section=sections.last();
    if(await section.isVisible() && await section.getAttribute('aria-expanded')!=='true')await section.click();
    const show=await rendered(),x=seen.slice(n).find(v=>v.path.startsWith(open));
    observations.designer=await text();observations.url=p.url();
    check('browser.designer',[show,x?Object.fromEntries(new URL(x.path,provider.url).searchParams):null,x?.claims?.sub??null],[true,{namespace:'payments',resource:`architectures/${id}`,resourceType:'architectures',resourceId:String(id),version:'1.0.0'},'alice']);
  }finally{await browser.close()}
}
try{await fixture('lab',async f=>{
  const {check,boot,signing,cli}=f;
  const stage=async(key,fn)=>{try{await fn()}catch(e){observations[key+'Error']=e.message.slice(-500);check('incomplete.'+key,true,false)}};
  await seed(f);
  const reserved={'calm.decorators.reserved."sealed".writers':'alice'};
  const props={...keys(signing),[k+'backend-url']:provider.url,[k+'order']:-2,...reserved};
  await stage('history',()=>boot(null,reserved,async({http,call,tools})=>{
    const doc={'$schema':'https://fixture.invalid/custom.json','unique-id':'v1',type:'sealed',target:['architecture.json'],'target-type':['architecture'],'applies-to':['gateway'],data:{state:'before'}};
    const d=ns+'/payments/decorators';
    const first=await http(d,'alice','POST',doc);const id=first.data.id;
    check('history.create',first.status,201);
    const now=await http(d+'/'+id);
    check('history.clock',/^\d{4}-.+\.\d{3}Z$/.test(now.data.creationDateTime)&&now.data.updateDateTime===now.data.creationDateTime,true);
    const next={...doc,type:'plain',data:{state:'after'}};
    const write=await call('updateDecorator',{namespace:'payments',decoratorId:id,decoratorJson:JSON.stringify(next)});
    const old=await http(d+'/'+id),chain=await http(d+'/'+id+'/history'),current=await http(d);
    const ids=entries(chain.data).map(r=>r.id??r.decoratorId);observations.history={code:chain.status,reply:chain.data,write:write.content?.[0]?.text?.slice(0,220),current:current.data};
    check('history.cross',[!bool(write),old.data.data?.state??null,chain.status,ids.length,ids.at(-1)===id,entries(current.data).includes(id)],[true,'before',200,2,true,false]);
    check('history.stale',(await http(d+'/'+id,'alice','PUT',next)).status,409);
    check('history.tool',(await tools()).some(t=>t.name==='getDecoratorHistory'),true);
    const big=JSON.stringify({...doc,'unique-id':'precise',type:'plain',data:{number:'BIG'}}).replace('"BIG"','1234567890123456789012345678901234');
    const n=await http(d,'alice','POST',big);const out=await http(d+'/'+n.data.id);
    check('history.precision',[n.status,out.text.includes('1234567890123456789012345678901234')],[201,true]);
  }));
  await stage('queue',()=>boot(queue,props,async({http,call,tools,origin,logs})=>{
    const catalogue=await http(ext),list=entries(catalogue.data);
    observations.catalogue=list.map(m=>m.id);check('catalogue',[catalogue.status,list[0]?.id??null,catalogue.text.includes(provider.url)],[200,'queue',false]);
    check('schema', (await http(ext+'/schema/0/blocks.schema.json')).data,read('blocks.schema.json'));
    const proxy=await serve(async(req,res,body)=>{
      const path=new URL(req.url,'http://localhost').pathname;
      if(/^\/(api\/)?calm\//.test(path)){
        const r=await fetch(origin+(path.startsWith('/api/')?'':'/api')+req.url,{method:req.method,headers:{'Remote-User':'alice','Content-Type':'application/json'},body:body.length?body:undefined,redirect:'manual'});
        res.writeHead(r.status,{'Content-Type':r.headers.get('content-type')??'application/json'});res.end(Buffer.from(await r.arrayBuffer()));return;
      }
      const file=path==='/'?'/index.html':path;
      if(!/^\/(assets\/|brand\/|index\.html$)/.test(file)){res.writeHead(404).end();return}
      res.writeHead(200,{'Content-Type':({'.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.html':'text/html','.png':'image/png'})[extname(file)]??'application/octet-stream'});res.end(await readFile(root+'/lab/calm-hub-ui/build'+file));
    });
    const jwk=(await http('/api/calm/auth/jwks',null)).data.keys?.[0],tokens=new Set();
    function signature(surface,n){
      const x=seen[n],c=x?.claims;
      const ok=!!(x&&jwk&&x.h&&verify('sha256',Buffer.from(x.h+'.'+x.p),createPublicKey({key:jwk,format:'jwk'}),Buffer.from(x.s,'base64url')));
      check(surface+'.identity',!!(ok&&x.header.typ==='calm-ext+jwt'&&x.header.kid===jwk.kid&&c.sub==='alice'&&c.iss==='https://hub.example.test'&&c.aud==='queue'&&c.htm==='GET'&&c.htp===query&&c.ns==='payments'&&c.scope==='read'&&c.route==='open'&&c.hubApi===0&&c.auth!=null&&c.exp-c.iat===60&&c.jti&&!tokens.has(c.jti)),true);
      tokens.add(c?.jti);
    }
    try{
      await stage('rest',async()=>{
        const n=seen.length,r=await http(api+query,'alice','GET',undefined,{Cookie:'example=1','X-Calm-Hub-Identity':'discard'});
        check('rest',[r.status,eq(r.data,reply),seen.length-n,seen[n]?.path??null,!!seen[n]?.headers.cookie],[200,true,1,query,false]);signature('rest',n);
      });
      await stage('mcp',async()=>{
        const n=seen.length,r=await call(tool,args);observations.mcp=r.content?.[0]?.text?.slice(0,250);
        check('mcp',[!bool(r),eq(r.structuredContent,reply),eq(parse(r.content?.[0]?.text),reply),seen.length-n,seen[n]?.path??null],[true,true,true,1,query]);signature('mcp',n);
      });
      await stage('cli',async()=>{
        const n=seen.length,r=await cli(proxy.url,['ext','queue','list-open','--arg','namespace=payments','--arg','limit=2']);observations.cli=r.err?.slice(0,200);
        check('cli',[r.code,eq(r.data,reply),seen.length-n,seen[n]?.path??null],[0,true,1,query]);signature('cli',n);
      });
      await stage('refusal',async()=>{
        const n=seen.length,r=await http(api+open+'?namespace=other','outsider'),s=await http(api+'/teams/other/requests?namespace=payments','alice','POST',{namespace:'payments'}),t=await call(tool,args,'outsider');
        check('refusal',[r.status,s.status,bool(t),seen.length-n],[403,403,true,0]);
      });
      await stage('limits',async()=>{
        for(const size of [1048576,1048577]){
          const n=seen.length,r=await http(api+post,'alice','POST','"'+'a'.repeat(size-2)+'"');check('size.'+size,[r.status,seen.length-n],size===1048576?[200,1]:[413,0]);
        }
        const n=seen.length,offset=logs().length;drop=true;const r=await http(api+post,'alice','POST',{resource:'write'});drop=false;
        const lines=logs().slice(offset).split('\n').filter(l=>l.includes('EXTENSION')||l.includes('UNKNOWN'));
        observations.audit=lines.map(l=>l.slice(0,410)).slice(-4);
        check('audit.lost',[r.status,seen.length-n,lines.some(l=>l.includes('UNKNOWN'))],[502,1,true]);
      });
      await stage('budget',async()=>{
        hold={n:0,full:Promise.withResolvers(),release:Promise.withResolvers()};
        const jobs=Array.from({length:32},(_,i)=>http(api+'/summary?hold='+i));
        try{
          const ready=await Promise.race([hold.full.promise.then(()=>true),Promise.race(jobs).then(()=>false)]);
          if(!ready){observations.held=hold.n;throw Error('Could not fill 32 slots')}
          const n=seen.length,extra=await http(api+'/summary'),cross=await call(tool,args);
          check('budget.shared',[extra.status,extra.headers.get('retry-after'),bool(cross),seen.length-n],[503,'1',true,0]);
        }finally{hold.release.resolve();observations.released=(await Promise.all(jobs)).filter(r=>r.status===200).length;hold=null}
        check('budget.recovered',bool(await call(tool,args)),false);
      });
      await stage('browser',async()=>{
        const model={$schema:'https://calm.finos.org/release/1.0/meta/calm.json',nodes:[{'unique-id':'gateway','node-type':'service',name:'Gateway',description:'Payment service'}],relationships:[]};
        const saved=await http(ns+'/payments/architectures','alice','POST',{name:'Gateway',description:'Test',architectureJson:JSON.stringify(model)});
        const id=new URL(saved.headers.get('location')).pathname.split('/').at(-3);await browser(proxy,id,check);
      });
    }finally{proxy.close()}
  }));
  await stage('readonly',()=>boot(queue,{...props,'calm.readonly':true,'calm.auth.allow-public-read':true},async({http,tools,call})=>{
    const n=seen.length,names=(await tools()).map(t=>t.name),m=entries((await http(ext)).data).find(m=>m.id==='queue');
    check('readonly',[names.includes(tool),names.includes('ext_queue_request'),names.includes('createDecorator'),!!m?.commands?.request,(await http(api+post,'alice','POST',{})).status,(await http(api+open,null)).status,seen.length-n],[true,false,false,false,405,401,0]);
  }));
  await stage('rollback',()=>boot(queue,{[k+'enabled']:false},async({http,tools})=>{
    check('rollback',[entries((await http(ext)).data).some(m=>m.id==='queue'),(await tools()).some(t=>t.name.startsWith('ext_queue_')),(await http(api+open)).status],[false,false,404]);
  }));
},'unquoted')}finally{provider.close();writeFileSync(root+'/results/unquoted-observations.json',JSON.stringify(observations,null,2))}
