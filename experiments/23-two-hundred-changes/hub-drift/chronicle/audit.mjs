import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {hash,coverage,budget,events} from './read.mjs';
import {assignment,frozen} from './station.mjs';
import {judge} from './judge.mjs';

const path=(...p)=>join(import.meta.dirname,...p);
const read=(...p)=>fs.readFileSync(path(...p));
const json=(...p)=>JSON.parse(read(...p));
const tsv=(...p)=>read(...p).toString().trimEnd().split('\n').map(s=>s.split('\t'));
const id=n=>('00'+n).slice(-3);
const replay=process.argv.includes('--replay');
assert.equal(hash(read('freeze.json')),'bc0b2aeeaf3e033eceb603557a975f89dec1d0be8f45663f1a798b25856718a8');
assert.deepEqual(frozen(),json('freeze.json'));
const key=json('key.json'),history=tsv('../history-prep/sources.tsv');
assert.equal(key.length,200);
for(const [i,k] of key.entries()){
  const [head,parents]=history[i];assert.equal(k.sha,head);assert.equal(k.step,id(i+1));
  assert(read('packets',k.step+'.txt').includes(`\nSource ${head}\nFirst parent ${parents.split(' ')[0]}\n`));
}
const seen=new Set(),agents=new Set(),valid=new Set(),edits=new Set(),waves=events(path('study/waves.jsonl'));
let strict=0,probes=0,originals=0,readings=0,decisionRefs=0;
const snapshot=(chain,n,fork,file)=>read(n?`study/${chain}/${fork&&n>136?'fork':'write'}/${id(n)}`:'start',file);
assert.equal(waves.length,638);
for(let w=0;w<waves.length;w+=2){
  const {open,codes}=waves[w],{close,ids}=waves[w+1];
  assert.equal(open,w/2+1);assert.equal(close,open);assert(codes.length<=6);assert.equal(ids.length,codes.length);
  assert.equal(new Set(codes.map(c=>c.slice(0,2))).size,codes.length);
  for(const [j,job] of codes.entries()){
    const chain=job.slice(0,2),n=+job.slice(2,5),kind=({c:'code',f:'fork'})[job[5]]??'write';
    const {step,last,record,model}=assignment(chain,n,kind),dir=`study/${chain}/${kind}/${step}`;
    const r=json(dir,'receipt.json'),reads=json(dir,'reads.json'),fork=kind==='fork';
    assert(!agents.has(ids[j])&&!seen.has(job));assert.equal(r.agent,ids[j]);assert.equal(r.model,model);
    assert.equal(r.name,`${chain}-${kind}-${step}`);assert.deepEqual(r.missing,[]);
    if(last)assert(seen.has(chain+id(last)+(fork&&last>136?'f':'')),job);
    const before=snapshot(chain,last,fork,record);
    assert.equal(hash(before),r.record);assert.equal(r.spans.record.total,before.length);
    if(kind!=='code'){
      const bytes=read(dir,record);assert.equal(r.outputs[record],hash(bytes));assert.equal(r.edited,!bytes.equals(before));
      if(r.edited)edits.add(job);
      if(record==='dated.md')assert(bytes.subarray(0,before.length).equals(before));
      assert.equal(r.source,key[n-1].sha);assert.equal(r.packet,hash(read('packets',step+'.txt')));
      if(record.endsWith('.json')){
        const v=json('checkpoint/validation',hash(bytes)+'.json');assert.equal(v.hasErrors,false);assert.equal(v.hasWarnings,false);
        const {nodes,relationships,metadata}=JSON.parse(bytes),names=new Set(nodes.map(x=>x['unique-id']));assert.equal(names.size,nodes.length);
        for(const d of Object.values(metadata.decisions)){assert(names.has(d.node));decisionRefs++}
        for(const rel of relationships){
          const {source,destination}=rel['relationship-type'].connects;
          assert(names.has(source.node)&&names.has(destination.node));
        }
        valid.add(hash(bytes));strict++;
      }
    }
    if(kind!=='write'){
      const bytes=read(dir,'adapter.mjs');assert.equal(hash(bytes),r.outputs['adapter.mjs']);
      const scores=json('checkpoint/code',(n===25?chain:job)+'.json');
      if(replay)assert.deepEqual(judge(step,bytes),scores,job);
      probes+=scores.length;originals++;
    }
    let used=0;
    for(const e of reads.filter(e=>!e.error)){
      const {name,start,stop,total,bytes,sha}=e;
      assert.equal(total,r.spans[name].total);if(e.miss)continue;
      assert.equal(bytes,stop-start);used+=bytes;assert.equal(e.remaining,budget-used);assert(used<=budget);
      let src;
      if(name==='record')src=before;
      if(name==='packet')src=read('packets',step+'.txt');
      if(name.startsWith('prior:')){const k=+name.slice(6);assert(k<=last);src=snapshot(chain,k,fork,record)}
      if(src){assert.equal(src.length,total);assert.equal(hash(src.subarray(start,stop)),sha)}
    }
    assert.equal(used,r.delivered);
    assert.deepEqual(r.errors,reads.filter(e=>e.error).map(({at,args,...e})=>e));
    for(const [name,s] of Object.entries(r.spans))assert.deepEqual(coverage(s.total,reads.filter(e=>e.bytes&&e.name===name)),s);
    agents.add(ids[j]);seen.add(job);
  }
}
assert.equal(agents.size,1908);assert.equal(originals,108);assert.equal(strict,612);
for(const n of [25,50,75,100,125,140,150,175,200]){
  const fork=n===140,from=fork?137:n-24;
  for(const [alias,chain] of Object.entries(json(`allocation${n}.json`))){
    const {record}=assignment(chain,n,'write'),expected=[];
    for(let i=from;i<=n;i++)if(edits.has(chain+id(i)+(fork?'f':'')))expected.push(id(i));
    for(const tag of ['A','B']){
      const folder=`blind${n===25?'':n}/${alias+tag}`,rows=tsv(folder,'reading.tsv');
      const topics=read(folder,'brief.md').toString().split('\n').filter(l=>l.startsWith('- ')).map(l=>l.split(':')[0].slice(2));
      assert.deepEqual(rows.slice(0,expected.length).map(r=>r[0]),expected);
      assert.deepEqual(rows.slice(expected.length).map(r=>r[1]),topics);
      for(const row of rows){
        const [step,subject,,excerpt]=row;assert.equal(row.length,4);
        const end=step==='END'||(step===subject&&/^topic\d+$/.test(subject));
        const bytes=snapshot(chain,end?n:+step,fork,record);
        assert(excerpt==='-'||bytes.includes(excerpt)||bytes.includes(JSON.stringify(excerpt).slice(1,-1)),`${folder} ${step} ${subject}`);
      }
      readings++;
    }
  }
}
assert.equal(readings,162);
if(replay)for(const script of ['duplicate','lookup-extra']){
  const raw=execFileSync(process.execPath,[path('checkpoint',script+'.mjs')]);
  assert.deepEqual(JSON.parse(raw),json('checkpoint',script+'.json'));
}
console.log({waves:waves.length/2,agents:agents.size,strict,distinct:valid.size,decisionRefs,readings,originals,probes,replay});
