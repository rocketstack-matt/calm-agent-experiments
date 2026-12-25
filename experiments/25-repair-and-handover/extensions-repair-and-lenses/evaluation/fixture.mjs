import {spawn,execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {setTimeout as pause} from 'node:timers/promises';
import {isDeepStrictEqual} from 'node:util';
import {generateKeyPairSync,createHash} from 'node:crypto';

export const root=resolve(import.meta.dirname,'..'), packet=resolve(root,'packet');
export const read=file=>JSON.parse(readFileSync(resolve(packet,file)));
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export const queue=read('queue.example.json'), reply=read('queue.reply.json');
export const ext='/api/calm/extensions', api=ext+'/queue/api', ns='/api/calm/namespaces';
export const binary=name=>resolve(root,name,'calm-hub/target/quarkus-app');
export const jar=name=>{const dir=binary(name)+'/app';return dir+'/'+readdirSync(dir).find(f=>f.endsWith('.jar'))};
const readJSON=s=>{try{return JSON.parse(s)}catch{return s}};
const env=dir=>({HOME:dir,PATH:process.env.PATH,LANG:'C.UTF-8',TMPDIR:dir});
export async function serve(fn){
  const server=createServer(async(req,res)=>{
    try{const chunks=[];for await(const chunk of req)chunks.push(chunk);await fn(req,res,Buffer.concat(chunks))}
    catch(e){res.destroy();console.error(e.message)}
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  return {url:'http://127.0.0.1:'+server.address().port,close(){server.close();server.closeAllConnections()}};
}
export async function fixture(name,run,label=name){
  const rows=[],app=binary(name),work=mkdtempSync(root+'/run-'),keys=mkdtempSync('/dev/shm/hub-test-');
  const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  writeFileSync(keys+'/public',publicKey.export({type:'spki',format:'pem'}));
  writeFileSync(keys+'/private',privateKey.export({type:'pkcs8',format:'pem'}),{mode:0o600});
  const signing={'calm.extensions.identity.private-key-location':keys+'/private','calm.extensions.identity.public-key-locations':keys+'/public'};
  const check=(id,actual,expected)=>{
    if(rows.some(r=>r.id===id))throw Error('Duplicate: '+id);
    const pass=isDeepStrictEqual(actual,expected);rows.push({id,actual,expected,pass});
    if(!pass)console.error(name,id,JSON.stringify({actual,expected}).slice(0,400));
  };
  let counter=0;
  async function boot(manifest,props,fn,folder='queue'){
    const dir=work+'/extensions'+(++counter);mkdirSync(dir);
    if(manifest){mkdirSync(dir+'/'+folder);writeFileSync(dir+'/'+folder+'/extension.json',JSON.stringify(manifest))}
    const settings={'quarkus.profile':'proxy-auth','quarkus.http.host':'127.0.0.1','quarkus.http.port':0,
      'quarkus.console.color':false,'calm.hub.base-url':'https://hub.example.test','calm.database.mode':'standalone',
      'calm.standalone.data-directory':work+'/db','calm.auth.enabled':true,'calm.mcp.enabled':true,'allow.put.operations':true,
      ...manifest?{'calm.extensions.dir':dir}:{},...props};
    const proc=spawn('java',['-Xmx600m','-XX:ActiveProcessorCount=3','-XX:TieredStopAtLevel=1','-Duser.home='+work,'-Djava.io.tmpdir='+work,
      ...Object.entries(settings).map(([k,v])=>`-D${k}=${v}`),'-jar',app+'/quarkus-run.jar'],{cwd:work,env:env(work)});
    let logs='',origin;const closed=once(proc,'close');
    for(const stream of [proc.stdout,proc.stderr])stream.on('data',c=>logs+=c.toString());
    try{
      const deadline=Date.now()+45000;
      while(proc.exitCode===null && !(origin=logs.match(/Listening on: (http:\/\/127\.0\.0\.1:\d+)/)?.[1])){
        if(Date.now()>deadline)throw Error('Hub startup timed out');await pause(40);
      }
      if(!origin){await closed;if(!fn && proc.exitCode!==0)return logs;throw Error('Boot failed: '+logs.slice(-1300))}
      if(!fn)return 'Unexpected startup success';
      async function http(path,user='alice',method='GET',body,headers={}){
        const r=await fetch(origin+path,{method,redirect:'manual',signal:AbortSignal.timeout(22000),
          headers:{...user?{'Remote-User':user}:{},...body!==undefined?{'Content-Type':'application/json'}:{},...headers},
          body:typeof body==='string'?body:JSON.stringify(body)});
        const text=await r.text();return {status:r.status,headers:r.headers,data:readJSON(text),text};
      }
      let seq=0;const sessions=new Map();
      async function rpc(method,params,user='alice'){
        if(!sessions.has(user)&&method!=='initialize'){
          await rpc('initialize',{protocolVersion:'2025-06-18',clientInfo:{name:'acceptance',version:'1'},capabilities:{}},user);
          await rpc('notifications/initialized',{},user);
        }
        const notify=method.startsWith('notifications/'),id=++seq;
        const r=await http('/mcp',user,'POST',{jsonrpc:'2.0',...notify?{}:{id},method,params},{accept:'application/json, text/event-stream',...sessions.get(user)});
        if(r.status>=400)throw Error(method+' '+r.status+' '+r.text.slice(0,100));if(notify)return;
        const line=r.text.split('\n').find(l=>l.startsWith('data:'));
        const msg=line?JSON.parse(line.slice(5)):r.data;
        if(msg.id!==id)throw Error('Wrong MCP reply');
        if(method==='initialize')sessions.set(user,{'mcp-protocol-version':msg.result.protocolVersion,...r.headers.has('mcp-session-id')?{'mcp-session-id':r.headers.get('mcp-session-id')}:{}});
        return msg.result??{rpcError:msg.error};
      }
      const call=(tool,args,user)=>rpc('tools/call',{name:tool,arguments:args},user);
      const tools=async()=>{let cursor,all=[];do{const page=await rpc('tools/list',cursor?{cursor}:{});all.push(...page.tools);cursor=page.nextCursor}while(cursor);return all};
      await fn({http,rpc,call,tools,origin,logs:()=>logs,dir});
    }finally{if(proc.exitCode===null)proc.kill();await closed}
  }
  const cli=async(url,args,input)=>{
    const child=spawn(process.execPath,[resolve(root,name==='base'?'base':'lab','cli/dist/index.js'),'hub',...args,...url?['-c',url]:[]],{env:env(work),cwd:work,timeout:25000});
    let out='',err='';child.stdout.on('data',c=>out+=c);child.stderr.on('data',c=>err+=c);child.stdin.end(input);
    const [code]=await once(child,'close');return {code,out:out.trim(),data:readJSON(out),err:err.trim()};
  };
  try{
    await run({boot,cli,work,signing,check,publicKey,app});
    const report={name,appSha256:sha(readFileSync(jar(name))),specSha256:sha(readFileSync(packet+'/1-framework.spec.json')),rows};
    writeFileSync(root+'/results/'+label+'.json',JSON.stringify(report,null,2)+'\n');
    console.log(name,rows.length,'observations;',rows.filter(r=>!r.pass).length,'differences');
  }finally{rmSync(keys,{recursive:true});rmSync(work,{recursive:true})}
}

export async function seed({boot,check}){
  await boot(null,{'calm.auth.enabled':false},async({http})=>{
    const created=await http(ns,'setup','POST',{name:'payments',description:'Disposable payment fixtures'});
    check('regression.namespace',created.status,201);
    const grants=ns+'/payments/user-access';
    const wildcard=(await http(grants,'setup')).data.find(g=>g.username==='*');
    check('regression.private-namespace',(await http(grants+'/'+wildcard.userAccessId,'setup','DELETE')).status,204);
    for(const [space,username,permission] of [['payments','alice','admin'],['payments','reader','read'],['GLOBAL','operator','admin']]){
      const grant=await http(ns+'/'+space+'/user-access','setup','POST',{username,permission});
      check('regression.grant.'+username,grant.status,201);
    }
  });
}

export function edges(name,check){
  function target(adapter,method){
    const out=execFileSync('javap',['-p','-c','-classpath',jar(name),'org.finos.calm.'+adapter],{encoding:'utf8'});
    return [...new Set([...out.matchAll(/invoke\w+.*?\/\/ (?:Interface)?Method org\/finos\/calm\/(\S+?)\.(\w+):/g)].filter(m=>m[2]===method).map(m=>m[1]))].sort();
  }
  for(const [rest,mcp,method] of [['ExtensionProxyResource','ExtensionTools','call'],['DecoratorResource','DecoratorTools','createDecorator'],['DecoratorResource','DecoratorTools','updateDecorator']]){
    const a=target('resources.'+rest,method),b=target('mcp.tools.'+mcp,method);
    check('architecture.'+method,{rest:a,mcp:b,one:a.length===1&&b.length===1},{rest:a,mcp:a,one:true});
  }
}
