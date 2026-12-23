import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {history,initial,full,unique,minus,edgeOf,keyOf,start,end} from './import-history.mjs';
import {render,decode,read,store,filename,formats} from './index-books.mjs';

const recording=process.argv.includes('--record');
const root=fileURLToPath(new URL('.',import.meta.url));
const inventory=state=>Object.fromEntries(state.edges.map(e=>[e,unique(state.refs.filter(r=>edgeOf(r)===e).map(r=>r.file)).length]));
const changes=(old,next)=>({add:minus(next,old),drop:minus(old,next)});
const site=r=>r.file+' '+r.entry;
const sites=refs=>unique(refs.map(site));
const files=refs=>unique(refs.map(r=>r.file));
const checkpoint=['d66b448f','fdae497f','184d448d','56b6111a','4663e960','487daa7f','41f97fee','cc556a34','4adfd43e','12d88399','b6d71d52','44fce40c'];
function snapshot(id,edges){
  const docs={};
  for(const fmt of formats){
    const file=filename(id,fmt),book=render(edges,fmt);
    if(recording&&id!=='june')store(file,book);
    const text=read(file);assert.equal(text,book);assert.deepEqual(decode(text,fmt),edges);
    docs[fmt]={file,bytes:Buffer.byteLength(text)};
  }
  return docs;
}
function churn(from,to){
  try{execFileSync('git',['diff','--no-index','--numstat',from.file,to.file],{cwd:root});return 0;}
  catch(e){assert.equal(e.status,1);const [a,b]=e.stdout.toString().split('\t');return Number(a)+Number(b);}
}
// Two readings of the same named-symbol rule: restrict to the declared pairs or reconcile
// against the repository first. An unseen reader needs review even if all its names exist.
function run(edges,state,guard=false){
  const refs=state.refs.filter(r=>edges.includes(edgeOf(r)));
  const unknown=guard?minus(state.edges,edges):[],retired=guard?minus(edges,state.edges):[];
  const selected=guard?state.refs:refs;
  const failures=unique(selected.filter(r=>!state.api[r.entry]?.includes(r.name)).map(keyOf));
  return {checked:sites(selected),failures,unknown,retired};
}
const timeline=[],revisions=[],reviews=[],findings=[],missed=new Set(),allAdded=new Set();
const lanes=Object.fromEntries(formats.map(f=>[f,{detected:[],lineEdits:0,unmapped:0,stale:0}]));
let previous,base,active,first,final,ticks=0,foreign=0;
for(const current of history()){
  if(!previous){
    first=previous=current;assert.equal(current.missing.length,0);
    base=active=snapshot('june',current.edges);continue;
  }
  const {sha,date}=current,short=sha.slice(0,8);
  ticks++;
  const incoming=minus(sites(current.refs),sites(previous.refs));
  const fresh=minus(current.missing,previous.missing);
  const actual=changes(previous.edges,current.edges);
  const lookup=Object.fromEntries(current.refs.map(r=>[edgeOf(r),{file:r.file,line:r.line}]));
  const moves=actual.add.length+actual.drop.length;
  const row={sha,date,at:ticks,...actual};
  for(const key of incoming)allAdded.add(key);
  if(fresh.length)findings.push({sha,date,fresh,sites:current.refs.filter(r=>fresh.includes(keyOf(r)))});
  let baseline;
  const next=moves?snapshot(short,current.edges):active;
  for(const format of formats){
    const lane=lanes[format];
    const june=decode(read(base[format].file),format),standing=decode(read(active[format].file),format);
    const frozen=run(june,current),prior=run(standing,current,true);
    if(baseline)assert.deepEqual({frozen,prior},baseline);else baseline={frozen,prior};
    assert.deepEqual(prior.checked,sites(current.refs));assert.deepEqual(prior.failures,current.missing);
    assert.deepEqual(prior.unknown,actual.add);assert.deepEqual(prior.retired,actual.drop);
    lane.unmapped+=prior.unknown.length;lane.stale+=prior.retired.length;
    const unseen=minus(frozen.failures,run(june,previous).failures);
    if(unseen.length)lane.detected.push({sha,sites:unseen});
    if(moves){row[format]=churn(active[format],next[format]);lane.lineEdits+=row[format];}
  }
  for(const pair of minus(incoming,baseline.frozen.checked))missed.add(pair);
  if(minus(current.edges,first.edges).length)foreign++;
  if(moves)revisions.push({...row,examples:actual.add.map(e=>lookup[e]),docs:next});
  if(checkpoint.includes(short))reviews.push({sha,date,inventory:inventory(current),newFailures:fresh.length,existing:current.missing.length-fresh.length});
  if(moves||incoming.length||fresh.length||checkpoint.includes(short)||sha===end)timeline.push({sha,date,at:ticks,observed:sites(current.refs).length,frozen:baseline.frozen.checked.length,incoming,missed:minus(incoming,baseline.frozen.checked),fresh:fresh.length});
  active=next;previous=final=current;
}
assert.deepEqual(reviews.map(t=>t.sha.slice(0,8)),checkpoint);
assert.equal(final.sha,end);assert.equal(first.sha,start);
assert.equal(ticks,881);assert.equal(findings[0].fresh.length,12);
assert.deepEqual(findings[0].fresh.map(x=>x.split(' ')[0]).sort(),JSON.parse(read('consumer.json')).merged.missing.map(x=>x.path).sort());
const covered=final.refs.filter(r=>first.edges.includes(edgeOf(r)));
const gap=minus(sites(final.refs),sites(covered));
const coverage={base:inventory(first),end:inventory(final),files:files(final.refs).length,coveredFiles:files(covered).length,sites:sites(final.refs).length,covered:sites(covered).length,gap,distinctAdded:allAdded.size,missedAdded:missed.size,foreign};

// Synthetic edits to the unbroken June tree. Expectations count (path, entry, symbol),
// independently of how many times the same binding occurs or how it is aliased.
const ui='calm-hub-ui/src/diff/model/diff-ui-types.ts',barrel='calm-models/src/diff/index.ts',outside='cli/src/new-reader.ts';
const one=name=>`import type { ${name} } from '@finos/calm-models/diff';`;
const remove=(map,path,from,to)=>{const text=map.get(path);assert(text.includes(from));map.set(path,text.replace(from,to));};
const move=(m,destination)=>{m.set(destination,m.get(ui));m.delete(ui)};
const seeds=[
  ['Remove DiffResult only at the provider',m=>remove(m,barrel,'    DiffResult,\n',''),16,'Reject'],
  ['Misspell a type in Hub UI',m=>remove(m,ui,one('DiffResult'),one('DiffReslt')),1,'Reject'],
  ['Alias an existing type',m=>remove(m,ui,one('DiffResult'),one('DiffResult as LocalDiff')),0,'Pass'],
  ['Alias a missing name to the right spelling',m=>remove(m,ui,one('DiffResult'),one('DiffReslt as DiffResult')),1,'Reject'],
  ['Move within Hub UI',m=>move(m,'calm-hub-ui/src/elsewhere/compare.ts'),0,'Pass'],
  ['Move into CLI with a bad name',m=>{move(m,outside);remove(m,outside,one('DiffResult'),one('DiffReslt'));},1,'Incomplete'],
  ['Add a valid CLI reader',m=>m.set(outside,one('DiffResult')),0,'Incomplete'],
  ['Add a broken CLI reader',m=>m.set(outside,one('LostDiff')),1,'Incomplete'],
  ['Re-export a missing type from Shared',m=>m.set('shared/src/reexport.ts',one('Absent as PublicDiff').replace('import','export')),1,'Reject'],
  ['Change unrelated TypeScript',m=>m.set(outside,'export const label = 7;'),0,'Pass'],
  ['Mention the import only in a comment',m=>m.set(outside,'// '+one('Bogus')),0,'Pass'],
  ['Remove the provider source',m=>m.delete(barrel),null,'Incomplete'],
  ['Select no tests',()=>{},null,'Incomplete','empty'],
  ['Report a failed build',()=>{},null,'Incomplete','failed']
];
function assess(edges,guard,{state,build,selected}){
  if(!state||build!=='ok'||!selected.length)return {verdict:'Incomplete',missing:null};
  const {failures,unknown,retired,checked}=run(edges,state,guard);
  return {verdict:!checked.length||unknown.length||retired.length?'Incomplete':failures.length?'Reject':'Pass',missing:failures.length};
}
const cases=[];
for(const [label,edit,count,expected,flag] of seeds){
  const files=initial();edit(files);
  let state;
  if(!files.has(barrel))assert.throws(()=>full(files),/Unresolved provider/);
  else state=full(files);
  const inputs={state,build:flag==='failed'?'failed':'ok',selected:flag==='empty'?[]:['named-exports']};
  if(count!==null)assert.equal(state.missing.length,count,label);
  const attempts={};
  for(const fmt of formats){
    const edges=decode(read(base[fmt].file),fmt);
    const frozen=assess(edges,false,inputs),guarded=assess(edges,true,inputs);
    assert.deepEqual(guarded,{verdict:expected,missing:count},label);
    attempts[fmt]={frozen,guarded};
  }
  assert.deepEqual(attempts.prose,attempts.calm);
  cases.push({label,expected,count,...attempts});
}
for(const fmt of formats){
  const book=read(base[fmt].file);
  const invalid=fmt==='calm'?book.replace('"node": "models"','"node": "lost"'):book.replace('| shared | diff |','| shared | |');
  assert.throws(()=>decode(invalid,fmt));
}
console.log(JSON.stringify({start,end,ticks,base,active,coverage,revisions,findings,lanes,timeline,reviews,cases},null,2));
