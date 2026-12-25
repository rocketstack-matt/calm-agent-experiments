import {fixture,seed,serve,queue,ext,api} from './fixture.mjs';
import {writeFileSync} from 'node:fs';

const name=process.argv[2];
function keys(signing){
  const [priv,pub]=Object.values(signing),prefix='calm.extensions.signing.';
  if(name==='reference')return signing;
  const suffix=['B','E'].includes(name)?'-file':'';
  return {[prefix+'private-key'+suffix]:priv,[prefix+'public-key'+suffix]:pub,...suffix?{}:{[prefix+(name==='F'?'kid':'key-id')]:'test'}};
}
const m=structuredClone(queue);
for(const slot of ['chat','search-provider'])m.contributes[slot]=[{id:slot,title:slot,route:'preview'}];
function safe(s){try{return JSON.parse(s)}catch{return null}}
function route(id,method,path,scope='authenticated',readOnly=true){m.routes.push({id,method,path,scope,readOnly})}
route('preview','POST','/preview');route('plain','GET','/plain','authenticated',false);
route('remove','DELETE','/item/{item}','authenticated',false);route('find','GET','/item/{item}');
route('fixed','GET','/item/current');route('admin','GET','/admin/{namespace}','admin');route('global','GET','/global','global_admin');
for(const p of ['read','write','admin'])route('domain-'+p,'GET','/domain/{domain}/'+p,'domain_'+p);
const input={type:'object',properties:{item:{type:'string'}},required:['item']};
const local={type:'object',$defs:{value:{type:'integer'}},properties:{count:{$ref:'#/$defs/value'}}};
for(const [id,schema] of [['preview',local],['find',input],['remove',input],['plain',{type:'object'}]])m.commands[id]={route:id,description:'Fixture '+id,input:schema};
m.commands.preview.output={type:'array',items:{type:'integer'}};
m.commands.remote={route:'preview',description:'Unsupported',input:{type:'object',properties:{x:{$ref:'https://example.invalid/schema.json'}}}};
const prefix='ext_queue_';
await fixture('lab',async f=>{
  const {boot,check,cli,work,signing}=f;await seed(f);
  const calls=[],release=Promise.withResolvers(),full=Promise.withResolvers();let held=0;
  const provider=await serve(async(req,res,body)=>{
    const {route,dom,ns,scope}=JSON.parse(Buffer.from(req.headers['x-calm-hub-identity'].split('.')[1],'base64url'));
    calls.push({route,dom,ns,scope,path:req.url,method:req.method,body:body.length});
    if(req.url.startsWith('/summary?hold=')){if(++held===32)full.resolve();await release.promise}
    if(req.url==='/summary?timeout=1')return;
    if(route==='plain'){res.writeHead(200,{'Content-Type':'text/plain'}).end('Queue ready');return}
    res.writeHead(200,{'Content-Type':'application/json'}).end('[3,2]');
  });
  const props={...keys(signing),'calm.extensions."queue".backend-url':provider.url};
  try{
    await boot(m,props,async({http,tools,call,logs,origin})=>{
      const cat=(await http(ext)).data; const installed=(Array.isArray(cat)?cat:cat.values).find(x=>x.id==='queue');
      check('discovery.catalogue.declarations',['chat','search-provider'].map(k=>installed.contributes[k][0].route),['preview','preview']);
      const names=(await tools()).map(t=>t.name);
      check('dispatch.tools.references',[names.includes(prefix+'preview'),names.includes(prefix+'remote'),logs().split('\n').some(line=>/warn/i.test(line)&&/remote/i.test(line))],[true,false,true]);
      const wrapped=await call(prefix+'preview',{count:2});
      check('dispatch.tools.wrapper',[wrapped.structuredContent,safe(wrapped.content?.[0]?.text)],[{result:[3,2]},{result:[3,2]}]);
      const n=calls.length;
      check('dispatch.tools.local-ref',[(await call(prefix+'preview',{count:'two'})).isError,calls.length-n],[true,0]);
      check('dispatch.routing.literal-clash',[(await call(prefix+'find',{item:'current'})).isError,calls.length-n],[true,0]);
      check('discovery.routes.literal',[(await http(api+'/item/current')).status,calls.at(-1).route],[200,'fixed']);
      const deleted=await call(prefix+'remove',{item:'widget',reason:'duplicate'});
      check('dispatch.routing.delete',[!!deleted.isError,calls.at(-1).method,calls.at(-1).path,calls.at(-1).body],[false,'DELETE','/item/widget?reason=duplicate',0]);
      const text=await call(prefix+'plain',{});
      check('dispatch.tools.text',[text.content?.[0]?.text,!!text.structuredContent],['Queue ready',false]);
      check('dispatch.audit.unmarked-get',logs().split('\n').some(line=>line.includes('EXTENSION')&&line.includes('SUCCESS')&&line.includes('plain')),true);
      for(const size of [1048576,1048577]){
        const before=calls.length,payload={pad:''};payload.pad='x'.repeat(size-JSON.stringify(payload).length);
        const result=await call(prefix+'preview',payload);
        check('dispatch.tools.input.'+size,[!!result.isError,calls.length-before],size===1048576?[false,1]:[true,0]);
      }
      const domain='/api/calm/domains';
      check('dispatch.authority.domain-create',(await http(domain,'operator','POST',{name:'risks'})).status,201);
      const grants=domain+'/risks/user-access';
      const wildcard=(await http(grants,'operator')).data.find(x=>x.username==='*');
      check('dispatch.authority.private-domain',(await http(grants+'/'+wildcard.userAccessId,'operator','DELETE')).status,204);
      check('dispatch.authority.domain-grant',(await http(grants,'operator','POST',{username:'owner',permission:'admin'})).status,201);
      for(const [path,yes,no,scope] of [['/admin/payments','alice','reader','admin'],['/global','operator','alice','global_admin'],...['read','write','admin'].map(p=>['/domain/risks/'+p,'owner','alice','domain_'+p])]){
        const before=calls.length,allowed=await http(api+path,yes),denied=await http(api+path,no),hit=calls[before];
        check('dispatch.authority.'+scope,[allowed.status,denied.status,calls.length-before,hit?.scope,hit?.dom??null,hit?.ns??null],[200,403,1,scope,scope.startsWith('domain')?'risks':null,scope==='admin'?'payments':null]);
      }
      const gateway=await serve(async(req,res)=>{
        const r=await fetch(origin+req.url,{headers:{'Remote-User':'alice'}});res.writeHead(r.status,{'Content-Type':r.headers.get('content-type')});res.end(await r.text());
      });
      try{
        writeFileSync(work+'/input.json',JSON.stringify({item:'ticket'}));
        const fromFile=await cli(gateway.url,['ext','queue','find','--input','input.json']);
        check('dispatch.cli.file',[fromFile.code,calls.at(-1).path],[0,'/item/ticket']);
        const plain=await cli(gateway.url,['ext','queue','plain']);
        check('dispatch.cli.text',[plain.code,plain.out],[0,'Queue ready']);
      }finally{gateway.close()}
      const pending=Array.from({length:32},(_,i)=>http(api+'/summary?hold='+i));
      try{
        const entered=await Promise.race([full.promise.then(()=>true),Promise.race(pending).then(()=>false)]);
        const extra=entered?await http(api+'/summary'):null;
        check('dispatch.limits.default-budget',[held,extra?.status,extra?.headers.get('retry-after')],[32,503,'1']);
      }finally{release.resolve();check('dispatch.limits.in-flight',(await Promise.all(pending)).filter(r=>r.status===200).length,32)}
      const start=performance.now();const timeout=await http(api+'/summary?timeout=1');
      check('dispatch.limits.default-timeout',[timeout.status,Math.round((performance.now()-start)/1000)],[504,10]);
    });
    await boot(m,{...props,'calm.readonly':true},async({http,call,tools})=>{
      const names=(await tools()).map(t=>t.name),before=calls.length;
      check('dispatch.read-only.post',[(await http(api+'/preview','alice','POST',{})).status,names.includes(prefix+'preview'),!!(await call(prefix+'preview',{count:1})).isError,calls.length-before],[200,true,false,2]);
      check('dispatch.read-only.no-delete',[(await http(api+'/item/abc','alice','DELETE')).status,names.includes(prefix+'remove')],[405,false]);
    });
  }finally{release.resolve();provider.close()}
},'boundaries');
