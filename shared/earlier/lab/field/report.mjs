import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pin,paths,models,arms,books} from './setup.mjs';
import {query} from '../hub/design.mjs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const json=name=>JSON.parse(read(name+'.json'));
const stages=[1,2].map(stage=>{
  const {a,b,guide,calm}=books(stage);
  assert.equal(read(`r${stage}.md`),guide);
  assert.equal(read(`r${stage}.architecture.json`),calm);
  const entry=stage===1?['mcp']:['rest','find'];
  const selected=query(b,entry);
  assert.equal(query(a,entry),selected);
  assert.equal(selected.includes('D7 visible:'),stage===1);
  assert.equal(selected.includes('D17 format:'),stage===2);
  const brief=read(`t01-r${stage}.txt`).split('\n')[0];
  for(const path of paths)assert.equal(read(`${path.id}-r${stage}.txt`).split('\n')[0],brief);
  return {brief,entry,selected,live:b.rules.filter(r=>r.state==='live').length,rules:b.rules.length,nodes:b.nodes.length,edges:b.edges.length};
});
const diff=json('change');
const g=books(2).b;
const impacts=diff.nodesModified.map(({original,updated})=>{
  const id=updated['unique-id'];
  const direct=g.nodes.filter(n=>n.kind==='entry'&&query(g,[n.id]).split('\n').some(line=>line.endsWith(' uses '+id))).map(x=>x.id);
  const rules=Object.entries(updated.controls).filter(([key,rule])=>JSON.stringify(rule)!==JSON.stringify(original.controls?.[key])).map(([,r])=>r.requirements[0].config);
  return {id,name:updated.name,entries:direct,rules};
});
assert.deepEqual(impacts.map(i=>i.id).sort(),['format','nitrite','search','visible']);
const mcp=new Set(['schema','documents','versions','search','legacy']);
const key=c=>c.group+':'+c.name;
const expected=json('5d48f1004').cases.map(key);
assert.equal(new Set(expected).size,105);
function evidence(record,stage){
  if(!record.cases){assert(!record.integration.ok&&!record.product.ok);return {passed:null,misses:[],retained:null,withoutExceptions:false}}
  assert.deepEqual(record.cases.map(key),expected);
  const cases=record.cases.filter(c=>stage===2||mcp.has(c.group));
  const misses=cases.filter(c=>!c.pass);
  const prev=cases.filter(c=>mcp.has(c.group));
  assert.equal(prev.length,71);
  return {passed:cases.length-misses.length,misses,retained:prev.filter(c=>c.pass).length,withoutExceptions:misses.every(x=>x.group==='exceptions')};
}
const refs=[pin,'9f50e0fbd92532780dd593179dae2d378470b403','5d48f10049f9ea59766d2055c34c142219f5c580','96ca47ef58b41677608c463ffb9d096530e09588'].map((sha,i)=>{
  const source=i?sha.slice(0,9):'base',record=json(source);
  const {passed,retained}=evidence(record,2);
  assert.equal(passed,[31,83,105,105][i]);
  return {sha,source,passed,retained,paging:record.examples.paging};
});
const coverage=Object.entries(Object.groupBy(json('base').cases,c=>c.group)).map(([name,items])=>({name,count:items.length,from:mcp.has(name)?1:2}));
const audit=json('audit');
assert.deepEqual(audit.map(row=>row.id),paths.map(p=>p.id));
const extension=json('next-list');
assert.deepEqual(extension.map(r=>r.id),['parent','merged',...paths.map(p=>p.id)]);
assert.equal(extension[0].outcome,'silent');
assert.equal(extension[1].outcome,'automatic');
const draft=json('candidate-diff');
assert.deepEqual(draft.nodesModified.map(n=>n.updated['unique-id']),['rest']);
const proposed=draft.nodesModified[0].updated.controls['decision-d18'].description;
assert(read('candidate.md').includes(proposed));
assert(!read('r2.md').includes(proposed));
assert(read('parent-port.txt').includes('BUILD FAILURE'));
const pairs=paths.map(({id,model,arm})=>{
  const suite=json(`${id}-suite`);assert.equal(suite.id,id);
  const [first,last]=[1,2].map(stage=>{
    const label=`${id}-r${stage}`,record=json(label),cap=json(label+'-capture');
    assert.equal(record.label,label);
    for(const [k,v] of Object.entries({id,model,arm,stage}))assert.equal(cap[k],v);
    const {changes,queries,audit,local,tests}=cap;
    assert.equal(read(label+'.patch').match(/^diff --git /gm)?.length,changes.length);
    const production=changes.filter(c=>c.file.startsWith('calm-hub/src/main/java/'));
    const resources=production.filter(c=>/\/resources\/\w+Resource\.java$/.test(c.file)).map(c=>c.file.split('/').at(-1));
    const guide=changes.find(c=>c.file==='calm-hub/AGENTS.md');
    const stats=evidence(record,stage);
    return {label,local,tests,queries,audit,files:changes.length,production:production.length,resources,guide:guide?guide.add-guide.del:null,
      additions:changes.reduce((n,c)=>n+c.add,0),deletions:changes.reduce((n,c)=>n+c.del,0),
      build:record.integration.ok,errors:record.integration.errors,product:record.product,...stats,
      ok:record.integration.ok&&stats.passed===(stage===1?71:105)};
  });
  const complete=first.ok&&last.ok&&suite.ok;
  const review=audit.find(row=>row.id===id),later=json(id+'-later');
  assert.equal(later.id,id);assert.equal(later.start,refs[2].sha);assert.equal(later.end,refs[3].sha);
  assert.equal(later.revisions,27);assert.equal(later.changed,50);
  if(later.build)assert.equal(later.passed,last.passed-later.regressed.length+later.recovered.length);
  if(last.passed!==null)assert.deepEqual(review.misses,last.misses.map(c=>c.group+' / '+c.name));
  const port=existsSync(new URL(id+'-port.txt',import.meta.url));
  if(port)assert(read(id+'-port.txt').includes('BUILD SUCCESS'));
  const next=extension.find(row=>row.id===id).outcome;
  assert(['automatic','compile','silent'].includes(next));
  return {id,model,arm,first,last,suite:{ok:suite.ok,totals:suite.totals},complete,later,warnings:review.warnings,
    adjusted:first.ok&&last.build&&suite.ok&&last.withoutExceptions,next,port};
});
console.log(JSON.stringify({models,arms,stages,impacts,refs,coverage,pairs,proposed},null,2));
