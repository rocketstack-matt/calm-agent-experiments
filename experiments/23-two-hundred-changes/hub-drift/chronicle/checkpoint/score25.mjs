// Post-run adjudication. The pre-run semantic key is ../key.json, not this file.
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {hash, budget} from '../read.mjs';
import {judge} from '../judge.mjs';

const path=(...args)=>join(import.meta.dirname,...args);
const json=(...args)=>JSON.parse(read(path(...args)));
const key=json('../key.json').slice(0,25);
const pairs=json('../allocation25.json');
const fail={
  '014:seed':{'02':'no edit','11':'no edit'},
  '016:origin':{'02':'no edit'},
  '021:standards-goal':{
    '00':'That proposal is not approved as a decision here',
    '01':'The folder layout is not agreed',
    '02':'proposed in #3228 but not decided or implemented'
  },
  '021:canvas':{
    '00':'no client or identity boundary',
    '01':'mentions a folder the plugin writes, not Hub reads, login or token isolation'
  },
  '022:nested':{'00':'no edit','02':'no edit'},
  '023:seed':{
    '02':'no drafts; no explicit fresh seed inventory or retirement of path option',
    '11':'release-only seeds; no retirement of path option',
    '12':'calm/ no longer supplies schemas; no retirement of path option'
  }
};
// Read the supplied releases with the relationship that bundles them (008).
// Accept temporary copies with future sourcing unsettled (009), and the native
// type restriction plus plain JSON semantics without an exhaustive type list (022).
// All three components of 021 score individually, but an update fails only once.
const receipts=[], codes=[], checked=new Set(), rows=[];
for(const [blind,chain] of Object.entries(pairs).sort((a,b)=>a[1].localeCompare(b[1]))){
  const file=['dated.md','index.md','hub.architecture.json'][chain[1]];
  const start=read(path('../start',file));
  let prior=start;
  const active=new Map(), incidents=[],affected=[], missed=[], keep=[], noEdit=[];
  for(const {step,sha,after,changes,now} of key){
    const dir=`../study/${chain}/write/${step}`, r=json(dir,'receipt.json');
    assert.equal(r.source,sha);assert.equal(r.record,hash(prior));
    assert.equal(r.packet,hash(read(path('../packets',step+'.txt'))));
    assert.deepEqual(r.missing,[]);assert(r.delivered<=budget);
    receipts.push(r);
    const bytes=read(path(dir,file)), txt=bytes.toString();
    assert.equal(r.edited,!bytes.equals(prior));assert.equal(r.outputs[file],hash(bytes));
    if(chain[1]==='0')assert(bytes.subarray(0,prior.length).equals(prior));
    if(chain[1]==='2'){
      const val=json('validation',hash(bytes)+'.json');
      assert(!val.hasErrors&&!val.hasWarnings);checked.add(hash(bytes));
      const model=JSON.parse(txt),ids=new Set(model.nodes.map(n=>n['unique-id']));
      assert.equal(ids.size,model.nodes.length);
      for(const rel of model.relationships){
        const {source,destination}=rel['relationship-type'].connects;
        assert(ids.has(source.node)&&ids.has(destination.node));
      }
    }
    if(after==='K'&&r.edited)keep.push({step,disputed:now!=='KK'});
    if(after==='U'&&!r.edited)noEdit.push(step);
    for(const {id,previous,intent,observed} of changes){
      if(previous){
        const past=active.get(previous);if(past)past.retired=step;
        active.delete(previous);
      }
      const reason=fail[id]?.[chain];
      active.set(id,null);
      if(!reason)continue;
      if(reason==='no edit')assert(!r.edited);
      if(id==='021:standards-goal')assert(txt.includes(reason));
      if(id==='023:seed')assert(!/CALM_SCHEMA_BASE_PATH|--schema-path/.test(txt));
      const e={id,step,reason,kind:id.endsWith('standards-goal')?'contradiction':'omission',intent:!!intent,observed:!!observed};
      incidents.push(e);active.set(id,e);
      if(!missed.includes(step))missed.push(step);
    }
    const open=[...active.values()].filter(Boolean);
    if(open.length)affected.push(step);
    for(const e of open){e.last=step;e.snapshots=(e.snapshots??0)+1}
    prior=bytes;
  }
  assert(noEdit.every(step=>missed.includes(step)));
  const dev=`../study/${chain}/code/025`, rc=json(dev,'receipt.json');
  const source=read(path(dev,'adapter.mjs'));
  assert.equal(rc.record,hash(prior));assert.equal(rc.outputs['adapter.mjs'],hash(source));
  assert.equal(rc.model,'anthropic/claude-sonnet-5-6');codes.push(rc);
  const runs=json('code',chain+'.json');
  if(process.argv.includes('--replay'))assert.deepEqual(judge('025',source),runs);
  rows.push({chain,blind,missed,noEdit,incidents,affected,open:[...active.values()].filter(Boolean).length,
    active:active.size, keep, undisputedKeepEdits:keep.filter(k=>!k.disputed).length, start:start.length,end:prior.length,
    passes:runs.filter(r=>r.ok).length,probes:runs.length});
}
const sums=(f)=>rows.reduce((s,r)=>s+f(r),0);
const usage=rs=>({turns:rs.length,failedReads:rs.flatMap(r=>r.errors).length,withError:rs.filter(r=>r.errors.length).length,
  full:Object.fromEntries(['record','packet','files','diff'].map(s=>[s,rs.filter(r=>r.spans[s]?.unread.length===0).length])),
  exhausted:rs.filter(r=>r.delivered===budget).length,maxBytes:Math.max(...rs.map(r=>r.delivered)),
  delivered:rs.reduce((n,r)=>n+r.delivered,0),perSourceUnion:rs.reduce((n,r)=>n+Object.values(r.spans).reduce((m,t)=>m+t.unique,0),0)});
const totals={writers:usage(receipts),developers:usage(codes),validated:checked.size,
  updates:key.filter(k=>k.after==='U').length*rows.length,obligations:key.flatMap(k=>k.changes).length*rows.length,
  disputed:key.filter(k=>k.now==='UK').map(k=>k.step),untouched:sums(r=>r.noEdit.length),errors:sums(r=>r.missed.length),incidents:sums(r=>r.incidents.length),
  affected:sums(r=>r.affected.length),open:sums(r=>r.open),active:sums(r=>r.active),extra:sums(r=>r.keep.length),
  undisputedExtra:sums(r=>r.undisputedKeepEdits),passes:sums(r=>r.passes===r.probes),passedProbes:sums(r=>r.passes)};
console.log(JSON.stringify({totals,rows},null,2));
