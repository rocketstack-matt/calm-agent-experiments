import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {here,load,save,filename,paths} from './study.mjs';
const origin='http://127.0.0.1:14871',ns='transfer-study',versions=[0,1,2,3,6,7];
const write=process.argv.includes('--write');
const cli=(...args)=>execFileSync('node',['cli/dist/index.js',...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
const fetchLocal=(path,data)=>fetch(origin+path,{redirect:'error',...data?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)}:{}});
async function get(path){const r=await fetchLocal(path);assert.equal(r.status,200,path);return r.json()}
async function post(path,data){const r=await fetchLocal(path,data);assert.equal(r.status,201,path+' '+(await r.text()).slice(0,280))}
let session,seq=0;
async function rpc(method,params){
  const notify=method.startsWith('notifications/');
  const response=await fetch(origin+'/mcp',{method:'POST',headers:{accept:'application/json, text/event-stream','content-type':'application/json',...(session?{'mcp-session-id':session,'mcp-protocol-version':'2025-06-18'}:{})},body:JSON.stringify({jsonrpc:'2.0',...notify?{}:{id:++seq},method,params})});
  session=response.headers.get('mcp-session-id')??session;
  const raw=await response.text();if(notify&&response.ok)return;
  const line=raw.split('\n').find(s=>s.startsWith('data:'));
  assert(response.ok);const body=JSON.parse(line?line.slice(5):raw);
  if(body.error)throw Error(body.error.message);return body.result;
}
await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'transfer',version:'1.0'}});
await rpc('notifications/initialized',{});
const tools=(await rpc('tools/list',{})).tools.map(t=>t.name);
assert(tools.includes('getArchitecture'));
if(write&&!(await get('/api/calm/namespaces')).values.some(n=>n.name===ns))await post('/api/calm/namespaces',{name:ns,description:'Local design exercise'});
const out=mkdtempSync('.amp/in/orb-backup/handoff-'),report=[];
try{
  for(const p of paths.filter(p=>p.arm==='calm')){
    const mapping='hub-'+p.id,collection=`/calm/namespaces/${ns}/architectures`,base=`${collection}/${mapping}`;
    const rows=[];
    for(const t of [4,5,...versions]){
      const name=filename(p,t),file=here+name,raw=load(name);
      cli('validate','-a',file,'--strict');
      if([4,5].includes(t))continue;
      const version=`1.${versions.indexOf(t)}.0`,path=`${base}/versions/${version}`;
      const doc={...raw,$id:`http://localhost:8080${path}`,title:mapping};
      if(write&&(await fetchLocal(path)).status===404)await post(path,doc);
      const {id}=(await get(collection)).values.find(r=>r.customId===mapping);
      const result=await rpc('tools/call',{name:'getArchitecture',arguments:{namespace:ns,architectureId:String(id),version}});
      assert(!result.isError,result.content[0].text.slice(0,240));
      const mcp=JSON.parse(result.content[0].text);
      assert.deepEqual(mcp,{...raw,title:mapping});
      const restored=`${out}/${version}.json`;
      cli('hub','pull','architecture','--namespace',ns,'-m',mapping,'--ver',version,'-c',origin,'-o',restored);
      assert.deepEqual(JSON.parse(readFileSync(restored)),doc);
      const row={t,version,strict:true,mcpGraph:true,mcpHasId:Object.hasOwn(mcp,'$id'),cliWithId:true,source:createHash('sha256').update(readFileSync(file)).digest('hex')};
      if(rows.length){
        const prior=`${out}/${rows.at(-1).version}.json`;
        cli('diff','-a',prior,'-b',restored,'-o',`${out}/delta.json`);
        const delta=JSON.parse(readFileSync(`${out}/delta.json`));
        row.diff=Object.fromEntries(['nodesAdded','nodesRemoved','nodesModified','edgesAdded','edgesRemoved','edgesModified'].map(k=>[k,delta[k].length]));
      }
      rows.push(row);
      console.log(mapping,version,'strict, CLI and MCP OK');
    }
    const {id}=(await get(collection)).values.find(r=>r.customId===mapping);
    const timeline=await get(`/api${collection}/${id}/timeline`);
    assert.deepEqual(timeline.moments.map(m=>m['unique-id']),rows.map(r=>r.version));
    report.push({mapping,rows,draftsValidated:[4,5],timeline:timeline.moments.map(m=>m['unique-id'])});
  }
  if(write)save('hub-results.json',report);else assert.deepEqual(report,load('hub-results.json'));
}finally{rmSync(out,{recursive:true,force:true})}
