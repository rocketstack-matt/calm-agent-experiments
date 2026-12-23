import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {isDeepStrictEqual as equal} from 'node:util';
import {root,read,write,digest,valid,standards,documents,cliChecks,id,moment,file,config,calls} from './documents.mjs';

const docs=documents();
cliChecks(docs);
const {plans,architectures}=docs;
const design=key=>architectures[file(plans.later,key)];
const target=key=>`/api/calm/namespaces/example/architectures/1/versions/${{current:'1-0-0',prepared:'1-1-0',target:'2-0-0'}[key]}`;
const bundle=plan=>digest([plan,architectures,read('proxy.architecture.json'),read('direct-store.pattern.json'),read('entry.requirement.json'),read('visibility.requirement.json')]);
const modules=['storage','lists','counts','archive'];
const source=(dir,name)=>readFileSync(join(root,dir,name+'.mjs'),'utf8');
const build=dir=>digest((dir==='original'?modules.slice(0,3):modules).map(name=>[name,source(dir==='original'?'r11':dir,name)]));

// Negative control: all five imports remain, but the total still counts every record.
mkdirSync(join(root,'mutant'),{recursive:true});
for(const name of modules){
  const text=source('s11',name);
  writeFileSync(join(root,'mutant',name+'.mjs'),name==='counts'?text.replace('!archive(id)','!archive(id) || archive(id)'):text);
}
const observed={};
function probe(dir,key){
  const rule=config(design(key),'visibility');
  assert(valid.visibility(rule));
  const result=JSON.parse(execFileSync(process.execPath,['--permission','--allow-fs-read='+root,'probe.mjs',dir,JSON.stringify(rule.given)],{cwd:root,env:{},timeout:5000}));
  const issues=[];
  if(!equal(result.imports,calls(design(key))))issues.push('imports');
  for(const name of Object.keys(rule.expect))if(!equal(result.observed[name],rule.expect[name]))issues.push(name);
  observed[dir]={build:build(dir),...result,issues};
}
for(const [dir,key] of [['r11','prepared'],['s11','target'],['s12','target'],['mutant','target']])probe(dir,key);
assert.deepEqual(Object.values(observed).map(r=>r.issues),[[],[],['imports','count'],['count']]);
assert.deepEqual(Object.values(observed).map(r=>r.observed.count),[3,2,3,3]);
assert.deepEqual(observed.s11.imports,observed.mutant.imports);

// The probes run real code. The identities, dates and environments are fixtures.
const spec=read('spec.json');
function order(intent,plan=plans.later,to={prepare:'prepared',activate:'target',maintain:'prepared'}[intent]){
  const from=plan['current-moment'];
  return {spec:spec.id,'spec-sha256':digest(spec),intent,environment:'pilot',plan:bundle(plan),from,to,baseline:build(from==='current'?'original':'r11')};
}
function envelope(type,key,name,data){
  const doc={$schema:standards[type==='deployment'?'deployment':'evaluation'],'unique-id':name,type,'target-type':['architecture'],target:[target(key)],'applies-to':['lists','counts','archive'],data};
  assert((type==='deployment'?valid.deployment:valid.evaluation)(doc));
  return doc;
}
function evaluation(ticket,dir,phase){
  const row=observed[dir],key=phase==='baseline'?ticket.from:ticket.to;
  const rule=design(key).controls.visibility.requirements[0];
  const issues=[...row.issues];
  return envelope('control-evaluation',key,phase+'-'+dir,{
    control:{'unique-id':'visibility','control-id':rule.config['control-id'],'requirement-url':rule['requirement-url']},
    status:issues.length?'not-met':'met','evaluated-at':`2026-01-${phase==='baseline'?'08':'15'}T${phase==='after'?'13':'09'}:00:00Z`,
    engine:{name:'archive-example',version:'1'},phase,environment:ticket.environment,build:row.build,order:digest(ticket),
    ...(issues.length?{findings:issues.map(key=>({subject:key,description:`Observed ${key} differs from the approved example.`}))}:{})
  });
}
function deployment(ticket,dir){
  return envelope('deployment',ticket.to,'deployment-'+dir,{
    'start-time':'2026-01-15T12:00:00Z','end-time':'2026-01-15T12:15:00Z',status:'completed',
    environment:ticket.environment,order:digest(ticket),build:build(dir)
  });
}
function inputs(ticket,dir){
  return {ticket,baseline:{environment:'pilot',moment:ticket.from,build:ticket.baseline},
    approval:{by:'change-owner',order:digest(ticket),action:'implement'},
    readiness:ticket.from==='prepared'?evaluation(ticket,'r11','baseline'):null,
    candidate:dir&&{build:build(dir),evaluation:evaluation(ticket,dir,'candidate')}};
}
function evidence(doc,ticket,key,revision,phase){
  if(!doc||doc.type!==(phase==='deploy'?'deployment':'control-evaluation'))return false;
  const {data}=doc,kind=phase==='deploy'?'deployment':'evaluation';
  if(doc.$schema!==standards[kind]||!valid[kind](doc)||!equal(doc.target,[target(key)])||!equal(doc['applies-to'],['lists','counts','archive']))return false;
  if(data.build!==revision||data.environment!==ticket.environment||data.order!==digest(ticket))return false;
  if(phase==='deploy')return data.status==='completed'&&!!data['end-time'];
  return data.phase===phase&&data.control['unique-id']==='visibility'&&data.control['requirement-url']===standards.visibility&&data.status==='met';
}
function assess(plan,input){
  const {ticket:t,approval,baseline,readiness,candidate,release,receipt,after}=input;
  if(t.spec!==spec.id||t['spec-sha256']!==digest(spec)||!Object.hasOwn(spec.scope,t.intent))return 'scope';
  if(t.plan!==bundle(plan)||t.from!==plan['current-moment']||!equal(baseline,{environment:t.environment,moment:t.from,build:t.baseline}))return 'reconcile';
  if(t.intent==='maintain'&&t.to!==t.from)return 'scope';
  if(t.intent!=='maintain'){
    const next=plan.moments.filter(m=>m.predecessor===t.from&&m['decision-status']==='chosen');
    if(next.length!==1||id(next[0])!==t.to)return 'route';
    const rules=next[0].controls?.enter?.requirements;
    if(rules?.length!==1||rules[0]['requirement-url']!==standards.entry||!valid.entry(rules[0].config))return 'invalid';
    const rule=rules[0].config;
    if(rule.intent!==t.intent||rule.verify!=='visibility')return 'scope';
    if(rule['before-work']==='verified-status'&&!evidence(readiness,t,t.from,t.baseline,'baseline'))return 'readiness';
  }
  if(!equal(approval,{by:'change-owner',order:digest(t),action:'implement'}))return 'permission';
  if(!candidate)return t.intent==='maintain'?'stay':'implement';
  const b=candidate.build;
  if(!evidence(candidate.evaluation,t,t.to,b,'candidate'))return 'repair';
  if(t.intent==='maintain')return 'stay';
  if(!equal(release,{by:'release-owner',order:digest(t),build:b}))return 'review';
  if(!evidence(receipt,t,t.to,b,'deploy'))return 'deployment';
  if(!after)return 'observe';
  if(!evidence(after,t,t.to,b,'after')||Date.parse(after.data['evaluated-at'])<=Date.parse(receipt.data['end-time']))return 'investigate';
  return 'record';
}

const ticket=order('activate'),base=inputs(ticket,'s11');
const release={by:'release-owner',order:digest(ticket),build:build('s11')};
const receipt=deployment(ticket,'s11'),after=evaluation(ticket,'s11','after');
const deployed={...base,release,receipt},success={...deployed,after};
const entry=config(moment(plans.later,ticket.to),'enter');
const report={entry:Object.fromEntries(read('entry.requirement.json').required.map(k=>[k,entry[k]])),observed,rows:[]};
function check(key,expected,values,plan=plans.later){
  const outcome=assess(plan,values);
  assert.equal(outcome,expected,key);
  report.rows.push({key,outcome,intent:values.ticket.intent,from:values.ticket.from,to:values.ticket.to});
}
check('prepare','implement',inputs(order('prepare',plans.first)),plans.first);
check('prepared','review',inputs(order('prepare',plans.first),'r11'),plans.first);
check('skip','route',inputs(order('activate',plans.first)),plans.first);
check('maintenance','stay',inputs(order('maintain'),'r11'));
check('extra','scope',inputs(order('maintain',plans.later,'target')));
check('go','implement',inputs(ticket));
check('no-approval','permission',{...base,approval:null});
check('other-order','permission',{...base,approval:inputs(order('maintain')).approval});
check('new-spec','scope',{...base,ticket:{...ticket,'spec-sha256':digest({...spec,outcome:'Keep all records visible.'})}});
check('stale-plan','reconcile',{...base,ticket:{...ticket,plan:bundle(plans.first)}});
check('changed-source','reconcile',{...base,baseline:{...base.baseline,build:build('original')}});
check('bad-control','invalid',inputs(order('activate',plans.incomplete)),plans.incomplete);
check('fork','route',inputs(order('activate',plans.conflict)),plans.conflict);
check('no-sample','readiness',{...base,readiness:null});
const stale=structuredClone(base);stale.readiness.data.build=build('original');
check('old-sample','readiness',stale);
const partial=inputs(ticket,'s12');
check('partial','repair',partial);
check('same-shape','repair',inputs(ticket,'mutant'));
check('passed','review',base);
check('old-release','review',{...success,release:{...release,build:build('s12')}});
check('not-live','deployment',{...base,release});
const wrong=structuredClone(success);wrong.receipt.data.environment='test';
check('wrong-place','deployment',wrong);
const another=structuredClone(success);another.receipt.data.build=build('s12');
check('other-build','deployment',another);
const unversioned=structuredClone(success);unversioned.receipt.target=[target('target').split('/versions/')[0]];
check('unversioned','deployment',unversioned);
check('waiting','observe',deployed);
const old=structuredClone(success);old.after.data['evaluated-at']='2026-01-15T12:00:00Z';
check('early-check','investigate',old);
const failed=structuredClone(success);failed.after.data.status='not-met';
failed.after.data.findings=[{subject:'count',description:'Simulated live check: total returned 3 instead of 2.'}];
assert(valid.evaluation(failed.after));
check('failed','investigate',failed);
check('verified','record',success);
assert.equal(plans.live['current-moment'],ticket.to);
assert.equal(moment(plans.restored,'recovered').predecessor,ticket.to);
assert.equal(file(plans.restored,'recovered'),file(plans.later,ticket.from));
assert.deepEqual(plans.restored.moments.filter(m=>id(m)!=='recovered'),plans.live.moments);
const example=config(design(ticket.to),'visibility');
const step={spec:ticket.spec,task:spec.scope[ticket.intent],environment:ticket.environment,from:ticket.from,to:ticket.to,
  intent:ticket.intent,plan:ticket.plan,baseline:ticket.baseline,
  preserve:calls(design(ticket.from)),add:calls(design(ticket.to)).filter(pair=>!calls(design(ticket.from)).some(old=>equal(pair,old))),
  given:example.given,expect:example.expect,stop:'Submit for review. Do not release or update the timeline.'};
assert.deepEqual(step.add,[['counts','archive'],['lists','archive']]);
for(const [name,value] of Object.entries({ticket,step,approval:base.approval,baseline:base.baseline,readiness:base.readiness,
  partial:partial.candidate.evaluation,passing:base.candidate.evaluation,release,receipt,after,failed:failed.after,
  success,report}))write(name+'.json',value);
console.log(report.rows.length,'policy checks passed. Verified candidate, three saved agent implementations, one synthetic variant and two possible histories.');
