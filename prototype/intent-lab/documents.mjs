import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import Ajv from 'ajv/dist/2020.js';
import formats from 'ajv-formats';

export const root=import.meta.dirname;
export const read=file=>JSON.parse(readFileSync(join(root,file),'utf8'));
export const write=(file,obj)=>writeFileSync(join(root,file),JSON.stringify(obj,null,2)+'\n');
export const digest=obj=>createHash('sha256').update(JSON.stringify(obj)).digest('hex');
const ajv=new Ajv({strict:false,allErrors:true});
formats(ajv);
for(const path of ['calm-schema-1.3/schema/decorators.json','@finos/calm-schema/schema/control-requirement.json']){
  ajv.addSchema(JSON.parse(readFileSync(resolve('node_modules',path))));
}
const entry=read('entry.requirement.json'),visibility=read('visibility.requirement.json');
const deployment=read('schemas/deployment.decorator.standard.json'),evaluation=read('schemas/control-evaluation.decorator.standard.json');
export const standards={deployment:deployment.$id,evaluation:evaluation.$id,entry:entry.$id,visibility:visibility.$id};
export const valid={entry:ajv.compile(entry),visibility:ajv.compile(visibility),deployment:ajv.compile(deployment),evaluation:ajv.compile(evaluation)};
function control(schema,config){
  return {description:config.description,requirements:[{'requirement-url':schema.$id,config}]};
}
function stage(activate){
  const config={
    'control-id':'ARCHIVE-ENTRY-1',name:'Enter this design',
    description:activate?'Change list and total together.':'Expose status without changing either reader.',
    intent:activate?'activate':'prepare','before-work':activate?'verified-status':'baseline',
    verify:'visibility','on-failure':'restore-predecessor'
  };
  assert(valid.entry(config));
  return control(entry,config);
}
function example(activate){
  const config={
    'control-id':'ARCHIVE-VISIBILITY-1',name:'Archive visibility',
    description:'Return the correct default list and total. Keep the opt-in list unchanged.',
    given:{records:['1','2','3'],archived:['2']},
    expect:{list:activate?['1','3']:['1','2','3'],count:activate?2:3,includingArchived:['1','2','3'],archived:['2']}
  };
  assert(valid.visibility(config));
  return control(visibility,config);
}
export const id=m=>m['unique-id'];
export const moment=(plan,key)=>plan.moments.find(m=>id(m)===key);
export const file=(plan,key)=>moment(plan,key).details['detailed-architecture'];
export const config=(doc,key)=>doc.controls[key].requirements[0].config;
export const calls=doc=>doc.relationships.map(r=>{
  const {source,destination}=r['relationship-type'].connects;
  return [source.node,destination.node];
}).sort();

// A replay creates only local files. External requirement URLs resolve to these two schemas.
export function documents(){
  write('mapping.json',{[entry.$id]:'entry.requirement.json',[visibility.$id]:'visibility.requirement.json'});
  const architectures={};
  for(const name of ['current','prepared','target']){
    const path=name+'.architecture.json',doc=read('original/'+path);
    if(name!=='current')doc.controls={visibility:example(name==='target')};
    write(path,doc);architectures[path]=doc;
  }
  const first=read('original/first.timeline.json'),later=read('original/later.timeline.json');
  for(const plan of [first,later]){
    for(const key of ['prepared','target']){
      const m=moment(plan,key);
      m.controls={enter:stage(key==='target')};
      m.details['required-pattern']='direct-store.pattern.json';
    }
  }
  const live=structuredClone(later);
  live['current-moment']='target';
  moment(live,'target')['valid-from']='2026-01-15';
  delete moment(live,'target')['decision-status'];
  delete moment(live,'target')['decision-reason'];
  // Keep real history first and the rejected alternative out of the active path.
  live.moments=['current','prepared','target','proxy'].map(key=>moment(live,key));
  const restored=structuredClone(live);
  restored['current-moment']='recovered';
  restored.moments.splice(3,0,{
    'unique-id':'recovered','node-type':'moment',name:'Restored after activation',
    description:'Both readers reverted together. The prepared service remains available.',
    'valid-from':'2026-01-16',predecessor:'target',details:moment(later,'prepared').details
  });
  const incomplete=structuredClone(later);
  delete config(moment(incomplete,'target'),'enter')['before-work'];
  assert(!valid.entry(config(moment(incomplete,'target'),'enter')));
  const conflict=structuredClone(later);
  conflict.moments.push({...structuredClone(moment(later,'target')),'unique-id':'alternative',name:'Another chosen route',details:{'detailed-architecture':'proxy.architecture.json'}});
  const plans={first,later,live,restored,incomplete,conflict};
  for(const [key,plan] of Object.entries(plans))write(key+'.timeline.json',plan);
  return {architectures,plans};
}
export function cliChecks({architectures,plans}){
  const cli=resolve('cli/dist/index.js');
  function run(name,args,exit=0){
    const output='proof/'+name+'.json';
    const p=spawnSync(process.execPath,[cli,...args,'-o',output],{cwd:root,encoding:'utf8'});
    assert.equal(p.status,exit,`${name}: ${p.stderr} ${p.stdout}`);
    return read(output);
  }
  const strict=['validate','--strict','-u','mapping.json'];
  for(const key of Object.keys(plans)){
    const r=run(key+'-strict',[...strict,'--timeline',key+'.timeline.json']);
    assert(!r.hasErrors&&!r.hasWarnings);
  }
  for(const path of Object.keys(architectures)){
    const r=run(path.split('.')[0]+'-pattern',[...strict,'-a',path,'-p','direct-store.pattern.json']);
    assert(!r.hasErrors&&!r.hasWarnings);
  }
  const incomplete=structuredClone(architectures['target.architecture.json']);
  incomplete.controls.enter=moment(plans.incomplete,'target').controls.enter;
  write('incomplete.architecture.json',incomplete);
  const bad=run('bad-control',[...strict,'-a','incomplete.architecture.json'],1);
  assert(bad.hasErrors&&bad.jsonSchemaValidationOutputs.some(e=>e.path==='/controls/enter/requirements/0/config'&&e.message.includes('before-work')));
  for(const [key,from,to,added] of [['first','current','prepared',['archive-store']],['later','prepared','target',['counts-archive','lists-archive']]]){
    const [pair]=run(key+'-diff',['diff','--timeline',key+'.timeline.json','--from',from,'--to',to]);
    assert.equal(pair.from,from);assert.equal(pair.to,to);
    assert.deepEqual(pair.diff.edgesAdded.map(id).sort(),added);
    assert.deepEqual(pair.diff.edgesRemoved,[]);
  }
  console.log('Strict validation: six timelines (including both negative controls), three designs with pattern. An incomplete architecture control was rejected. Both explicit diffs matched.');
}
if(process.argv[1]===import.meta.filename)cliChecks(documents());
