// Optional interoperability probe, on a disposable, loopback-only standalone Hub.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFileSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {read,fmt} from './design.mjs';
const base='http://127.0.0.1:14871',ns='architecture-review';
const path=`/calm/namespaces/${ns}/architectures/hub-preview`;
const fetchLocal=(p,data)=>fetch(base+p,{redirect:'error',...(data?{method:'POST',body:JSON.stringify(data),headers:{'content-type':'application/json'}}:{})});
async function get(p){const r=await fetchLocal(p);assert.equal(r.status,200,p);return r.json()}
async function post(p,data){const r=await fetchLocal(p,data);assert.equal(r.status,201,p+': '+(await r.text()).slice(0,400));return r.status}
const rows=[];
if(process.argv.includes('--write')&&!(await get('/api/calm/namespaces')).values.some(n=>n.name===ns))await post('/api/calm/namespaces',{name:ns,description:'Local trial only'});
for(let m=1;m<=6;m++){
  const version=`1.${m-1}.0`,route=`${path}/versions/${version}`;
  const doc={...JSON.parse(read(fmt(m,'calm'))),$id:'http://localhost:8080'+route,title:'Hub preview',description:'Simulated Hub evolution'};
  if(process.argv.includes('--write')&&(await fetchLocal(route)).status===404)await post(route,doc);
  const restored=await get(route);
  assert.deepEqual(restored,doc);
  rows.push({version,nodes:restored.nodes.length,edges:restored.relationships.length,identical:true});
}
const versions=await get(path+'/versions');
assert.deepEqual(versions.values,rows.map(r=>r.version));
const {id}=(await get(`/calm/namespaces/${ns}/architectures`)).values.find(r=>r.customId==='hub-preview');
const timeline=await get(`/api/calm/namespaces/${ns}/architectures/${id}/timeline`);
assert.deepEqual(timeline.moments.map(t=>t['unique-id']),versions.values);
const dir=mkdtempSync('.amp/in/orb-backup/roundtrip-');
try{
  const call=(...args)=>execFileSync('node',['cli/dist/index.js',...args],{stdio:['ignore','ignore','inherit']});
  for(const [i,moment] of timeline.moments.entries()){
    const route=moment.details['detailed-architecture'];
    assert.equal(route,`/api/calm/namespaces/${ns}/architectures/${id}/versions/${rows[i].version}`);
    const doc=await get(route),filename=`${dir}/${i}.json`;
    writeFileSync(filename,JSON.stringify(doc));
    call('validate','-a',filename,'--strict');rows[i].valid=true;
    if(!i)continue;
    call('diff','-a',`${dir}/${i-1}.json`,'-b',filename,'-o',`${dir}/delta.json`);
    const diff=JSON.parse(readFileSync(`${dir}/delta.json`)),before=JSON.parse(read(`change-${i}.json`));
    for(const k of ['nodesAdded','nodesModified','nodesRemoved','edgesAdded','edgesModified','edgesRemoved'])assert.deepEqual(diff[k],before[k]);
    rows[i].sameGraphChanges=true;
  }
}finally{rmSync(dir,{recursive:true,force:true})}
console.log(JSON.stringify({rows,versions,timeline},null,2));
