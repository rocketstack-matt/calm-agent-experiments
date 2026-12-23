// Run from a packaged checkout. Each JVM gets a new embedded database and an ephemeral loopback port.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {setTimeout as pause} from 'node:timers/promises';
import assert from 'node:assert/strict';
const dir=mkdtempSync(resolve('calm-hub/target/field-'));
const child=spawn('java',['-XX:ActiveProcessorCount=2','-Xmx680m','-Dquarkus.profile=standalone','-Dquarkus.http.host=127.0.0.1','-Dquarkus.http.port=0','-Dcalm.mcp.enabled=true',`-Dcalm.standalone.data-directory=${dir}`,'-jar','calm-hub/target/quarkus-app/quarkus-run.jar']);
let logs='',origin,seq=0,session;
const exited=once(child,'exit');
for(const stream of [child.stdout,child.stderr])stream.on('data',c=>{logs=(logs+c).slice(-30000)});
const ready=async()=>{
  const end=Date.now()+100000;
  while(child.exitCode===null&&Date.now()<end){
    origin=logs.match(/Listening on: (http:\/\/127\.0\.0\.1:\d+)/)?.[1];
    if(origin)return;
    await pause(75);
  }
  throw Error('Hub failed to start: '+logs.slice(-2000));
};
const request=(path,init)=>fetch(origin+path,{signal:AbortSignal.timeout(18000),redirect:'error',...init});
async function rpc(method,params){
  const notify=method.startsWith('notifications/');
  const response=await request('/mcp',{method:'POST',headers:{accept:'application/json, text/event-stream','content-type':'application/json',...(session?{'mcp-session-id':session,'mcp-protocol-version':'2025-06-18'}:{})},body:JSON.stringify({jsonrpc:'2.0',...notify?{}:{id:++seq},method,params})});
  session=response.headers.get('mcp-session-id')??session;
  const raw=await response.text();if(notify&&response.ok)return;
  const line=raw.split('\n').find(s=>s.startsWith('data:'));
  if(!response.ok)throw Error(method+' '+response.status+' '+raw.slice(0,250));
  const body=JSON.parse(line?line.slice(5):raw);
  if(body.error)throw Error(method+': '+body.error.message);
  return body.result;
}
async function rest(path,data,method=data?'POST':'GET'){
  const res=await request(path,{method,headers:{'content-type':method==='PATCH'?'application/merge-patch+json':'application/json'},body:data?JSON.stringify(data):undefined});
  const raw=await res.text();
  if(!res.ok)throw Error(`${method} ${path} ${res.status}: ${raw.slice(0,220)}`);
  if(method==='POST')return res.headers.get('location');
  return raw?JSON.parse(raw):null;
}
const cases=[],examples={};
function check(group,name,actual,expected){
  let pass=true;
  try{assert.deepStrictEqual(actual,expected)}catch{pass=false}
  cases.push({group,name,pass,...pass?{}:{actual,expected}});
}
const patch=(path,status='ARCHIVED')=>rest(path+'/metadata',{status},'PATCH');
const list=async path=>(await rest(path)).values;
const flags=rows=>rows.map(r=>!r?'missing':Object.hasOwn(r,'archived')?r.archived:'absent');
const include='?includeArchived=true',expose=['absent',true];
const ns='replay',domain='regulation',home=`/api/calm/namespaces/${ns}`,controls=`/api/calm/domains/${domain}/controls`;
const families=['Architecture','Pattern','Standard','Interface','Timeline','Convention','Adr','Control'];
function seed(f,name){
  if(f==='Adr')return {title:name,contextAndProblemStatement:'A choice',decisionDrivers:['clarity'],consideredOptions:[],decisionOutcome:{chosenOption:{name:'Nitrite'},rationale:'local'},links:[]};
  const key=f==='Control'?'requirement':f.toLowerCase();
  const json=f==='Convention'?{'unique-id':name,'node-types':{'aws:lambda':'container'}}:f==='Timeline'?{moments:[]}:f==='Architecture'?{nodes:[],name}:f==='Control'?{'control-id':name,name,description:'Field trial'}:{name};
  return {name,description:'Field trial',[key+'Json']:JSON.stringify(json)};
}
async function main(){
  await ready();
  await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'trial',version:'1.0'}});
  await rpc('notifications/initialized',{});
  const tools=(await rpc('tools/list',{})).tools;
  const names=f=>['list'+f+'s','list'+f+(f==='Adr'?'Revisions':'Versions')];
  for(const name of [...families.flatMap(names),'searchHub']){
    const schema=tools.find(t=>t.name===name)?.inputSchema;
    check('schema',name,[(schema?.properties?.includeArchived?.type??'absent'),!!schema?.required?.includes('includeArchived')],['boolean',false]);
  }
  async function call(name,args){
    try{
      const rs=await rpc('tools/call',{name,arguments:args});
      if(rs.isError)throw Error(rs.content?.[0]?.text??'error');
      return rs.content[0].text;
    }catch(e){return 'ERROR: '+e.message.slice(0,200)}
  }
  await rest('/api/calm/namespaces',{name:ns,description:'Local experiment'});
  await rest('/api/calm/domains',{name:domain});
  for(const f of families){
    const adr=f==='Adr',control=f==='Control',conv=f==='Convention',key=f.toLowerCase();
    const path=control?controls:home+'/'+key+'s'+(conv?'/c4-mapping':'');
    const [doc,ver]=names(f),args=control?{domain}:{namespace:ns,...conv?{conventionType:'c4-mapping'}:{}};
    const active='Keep'+key,hidden='Old'+key;
    const create=async name=>new URL(await rest(path,seed(f,name)),origin).pathname.slice(path.length+1).split('/')[0];
    const keep=await create(active),old=await create(hidden);
    const target=path+'/'+old+(control?'/requirement':'');
    const revision=adr?1:'1.0.0',vpath=target+(adr?'/revisions':'/versions');
    const vArgs={...args,[key+'Id']:adr?Number(old):old};
    if(control){
      const cfg=path+'/'+keep+'/configurations';
      for(const id of ['keep','old']){
        const loc=await rest(cfg,{configurationJson:JSON.stringify({'control-id':'Keepcontrol',value:id})});
        if(id==='old')await patch(new URL(loc,origin).pathname);
      }
      const rows=await list(cfg+include);
      examples.configurations=rows.map(r=>({id:r.id,archived:r.archived}));
      check('exceptions','Control configurations',flags(rows),['absent','absent']);
    }
    await patch(target);
    const rows=await list(path+include);
    const byId=[keep,old].map(id=>rows.find(r=>String(r.id)===id));
    if(control)examples.requirements=byId.map(r=>({id:r.id,archived:r.archived}));
    if(f==='Architecture')examples.architectures=byId.map(r=>({id:r.id,archived:r.archived}));
    check(control?'exceptions':'rest',f,flags(byId),control?['absent','absent']:expose);
    const detail=await list(vpath+include+'&detail=true');
    check('detail',f,[detail.map(r=>r.version),flags(detail)],[[revision],[true]]);
    check('compat',f+' scalar history',await list(vpath+include),[revision]);
    for(const flag of [undefined,false,true]){
      const opt=flag===undefined?{}:{includeArchived:flag},label=flag===undefined?'omitted':String(flag);
      const text=await call(doc,{...args,...opt});
      const versions=await call(ver,{...vArgs,...opt});
      check('documents',f+' '+label,[!text.startsWith('ERROR'),text.includes(active),text.includes(hidden)],[true,true,!!flag]);
      check('versions',f+' '+label,[!versions.startsWith('ERROR'),versions.includes('- '+revision),versions.includes('No '+(adr?'revisions':'versions'))],[true,!!flag,!flag]);
      if(process.env.TRACE)console.error(doc,label,text.slice(0,200),ver,versions.slice(0,130));
      if(f==='Architecture'){
        const found=await call('searchHub',{query:'architecture',...opt});
        check('search','MCP '+label,[found.includes(active),found.includes(hidden)],[true,!!flag]);
        examples[label]={list:text.replace(/, Created:.*/g,''),versions:versions.replace(/, Created:.*/g,'')};
      }
    }
    if(adr||f==='Architecture'||control){
      const results=await rest('/calm/search?q='+key+'&includeArchived=true');
      const hits=Object.values(results).flat().filter(r=>[active,hidden].includes(r.name));
      check('hits',f,flags([active,hidden].map(n=>hits.find(r=>r.name===n))),expose);
      if(control)examples.controlSearch=hits.map(r=>({id:r.id,archived:r.archived}));
      if(process.env.TRACE)console.error('hits',hits,'detail',detail);
    }
    if(f==='Architecture'){
      const explicit=await call('getArchitecture',{namespace:ns,architectureId:old,version:'1.0.0'});
      check('legacy','By-ID read of hidden document',explicit.includes(hidden),true);
      const versions=path+'/'+keep+'/versions';
      await rest(versions+'/2.0.0',seed(f,'Update'));
      await patch(versions+'/1.0.0');
      const mixed=await call(ver,{namespace:ns,architectureId:keep});
      check('legacy','Mixed history',[/1\.0\.0/.test(mixed),/2\.0\.0/.test(mixed),mixed.includes('Created:')],[false,true,true]);
      const details=await list(versions+include+'&detail=true');
      check('detail','Mixed history',[flags(details),details.every(x=>!!x.creationDateTime)],[[true,'absent'],true]);
      check('compat','Only visible detail',flags(await list(versions+'?detail=true')),['absent']);
      const ids=[keep,old];for(let i=3;i<=12;i++)ids.push(await create('Page'+i));
      const page=await list(path+'?limit=3&offset=7');
      const archivedPage=await list(path+include+'&limit=2&offset=1');
      examples.paging={visible:page.map(r=>r.id),inclusive:archivedPage.map(r=>({id:r.id,archived:r.archived}))};
      check('page','Eligible 9, 10 and 11',page.map(r=>r.id),ids.slice(8,11));
      check('page','Inclusive IDs',archivedPage.map(r=>r.id),ids.slice(1,3));
      check('page','Only archived row marked',flags(archivedPage),[true,'absent']);
      await patch(target,null);
      const back=await call(doc,{namespace:ns});
      check('legacy','Restored document',back.includes(hidden),true);
      check('compat','Restored summary',flags((await list(path+include)).filter(r=>r.id===old)),['absent']);
    }
  }
  console.log(JSON.stringify({cases,examples},null,2));
}
try{await main()}finally{
  child.kill('SIGTERM');await exited;
  rmSync(dir,{recursive:true,force:true});
}
