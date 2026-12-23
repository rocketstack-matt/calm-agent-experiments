// Run from a built FINOS architecture-as-code checkout with Node 26.
// This is a local decision rule for the teaching example, not part of the CALM CLI.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';

const here=import.meta.dirname;
const read=name=>JSON.parse(readFileSync(join(here,name+'.json')));
function cli(name,args,expected=0){
  const proc=spawnSync(process.execPath,[resolve('cli/dist/index.js'),...args,'-o',name+'.json'],{cwd:here,encoding:'utf8'});
  assert.equal(proc.status,expected,proc.stderr+proc.stdout);
  return read(name);
}
const plans={};
for(const key of ['first','later']){
  const check=cli(key+'-validation',['validate','--strict','--timeline',key+'.timeline.json']);
  assert(!check.hasErrors&&!check.hasWarnings);
  plans[key]=read(key+'.timeline');
}
const designs={};
for(const key of ['current','prepared','target','partial','proxy','wrongCount']){
  const args=['validate','--strict','-a',key+'.architecture.json'];
  const valid=cli(key+'-format',args);
  const rule=cli(key+'-rule',[...args,'-p','direct-store.pattern.json'],key==='proxy'?1:0);
  assert(!valid.hasErrors&&!valid.hasWarnings);
  assert.equal(rule.hasErrors,key==='proxy');
  const calls=topology(read(key+'.architecture')).calls.map(pair=>pair.join('-'));
  designs[key]={valid:!valid.hasErrors,direct:!rule.hasErrors,calls};
}
const policyChange=cli('policy-diff',['diff','-a','target.architecture.json','-b','wrongCount.architecture.json']);
assert.equal(policyChange.nodesModified.length,1);
assert.deepEqual(policyChange.edgesModified,[]);
const adjacent=cli('adjacent',['diff','--timeline','first.timeline.json']).map(({from,to})=>({from,to}));
assert.deepEqual(adjacent.map(({from,to})=>`${from}/${to}`),['current/prepared','prepared/proxy','proxy/target']);
const transitions={};
for(const [key,version,from,to,added] of [
  ['prepare','first','current','prepared',['archive-store']],
  ['switch','later','prepared','target',['counts-archive','lists-archive']],
  ['skip','first','current','target',['archive-store','counts-archive','lists-archive']]
]){
  const [pair]=cli(key,['diff','--timeline',version+'.timeline.json','--from',from,'--to',to]);
  assert.equal(pair.from,from);assert.equal(pair.to,to);
  const {nodesAdded,edgesAdded,edgesRemoved}=pair.diff;
  const ids=rows=>rows.map(r=>r['unique-id']).sort();
  assert.deepEqual(ids(edgesAdded),added);
  assert.deepEqual(ids(edgesRemoved),[]);
  transitions[key]={from,to,nodes:ids(nodesAdded),calls:ids(edgesAdded)};
}

// Only for the four-component exercise. Compare directed endpoints, including the
// node set, independently of ordering, prose and the names of relationships.
function topology(doc){
  return {
    nodes:doc.nodes.map(n=>[n['unique-id'],n['node-type']]).sort(),
    calls:doc.relationships.map(r=>{
      const c=r['relationship-type'].connects;
      return [c.source.node,c.destination.node];
    }).sort()
  };
}
function evaluate(plan,{intent,observed,approved,proof,candidate}){
  if(plan['current-moment']!==observed)return 'stale';
  if(!designs[candidate].direct)return 'invariant';
  const chosen=plan.moments.filter(m=>intent==='maintain'
    ?m['unique-id']===observed
    :m.predecessor===observed&&m['decision-status']==='chosen');
  if(chosen.length!==1)return 'ask';
  if(chosen[0]['unique-id']!==approved)return 'permission';
  if(!proof)return 'wait';
  const next=JSON.parse(readFileSync(join(here,chosen[0].details['detailed-architecture'])));
  return isDeepStrictEqual(topology(read(candidate+'.architecture')),topology(next))?'match':'scope';
}
const first={intent:'prepare',version:'first',observed:'current',approved:'prepared',proof:true,candidate:'prepared'};
const later={intent:'activate',version:'later',observed:'prepared',approved:'target',proof:true,candidate:'target'};
const fix={...first,intent:'maintain',approved:'current',candidate:'current'};
const scenarios={};
for(const [id,request,expected] of [
  ['prepare',first,'match'],['early',{...first,candidate:'target'},'scope'],
  ['switch',later,'match'],['half',{...later,candidate:'partial'},'scope'],
  ['fix',fix,'match'],['extra',{...fix,candidate:'prepared'},'scope'],
  ['wording',{...later,candidate:'wrongCount'},'match'],
  ['missing',{...later,proof:false},'wait'],['stale',{...later,observed:'current'},'stale'],
  ['unapproved',{...later,approved:null},'permission'],['proxy',{...first,candidate:'proxy'},'invariant']
]){
  const verdict=evaluate(plans[request.version],request);
  assert.equal(verdict,expected,id);
  scenarios[id]={...request,verdict};
}
const shuffled=structuredClone(plans.first);
shuffled.moments.reverse();
assert.equal(evaluate(shuffled,first),'match');
for(const status of ['proposed','chosen']){
  const conflict=structuredClone(plans.first);
  if(status==='proposed')conflict.moments[1]['decision-status']=status;
  else conflict.moments[2]['decision-status']=status;
  assert.equal(evaluate(conflict,first),'ask');
}
const results={designs,adjacent,transitions,scenarios};
writeFileSync(join(here,'results.json'),JSON.stringify(results,null,2)+'\n');
console.log({designs,adjacent,transitions,scenarios:Object.keys(scenarios).length});
