// Offline, dependency-free replay of recorded decisions. Add --schemas with Ajv 8 and ajv-formats installed.
import assert from 'node:assert/strict';
import {checkIntent,control,digest,findings,judge,read,spec} from './check.mjs';
const intent=read('repair.intent.json');
checkIntent(intent);
let ajv;
if(process.argv.includes('--schemas')){
  const {default:Ajv}=await import('ajv/dist/2020.js');
  ajv=new Ajv({strict:false,allErrors:true});
  (await import('ajv-formats')).default(ajv);
  for(const file of ['decorators-1.3','decorators','core','control','control-requirement','interface','flow','units','change-intent.decorator.standard','control-evaluation.decorator.standard','v2-blocks.schema','v2-lens.schema'])ajv.addSchema(read('schemas/'+file+'.json'));
  const architecture=read('hub.architecture.json');
  const requirement=architecture.relationships.find(r=>r['unique-id']===control['attached-to']).controls[control['unique-id']].requirements[0];
  ajv.addSchema(read('layers.requirement.json'));
  const validate=(id,obj)=>assert.ok(ajv.validate(id,obj),ajv.errorsText());
  validate(requirement['requirement-url'],requirement.config);
  assert.ok(!ajv.validate(requirement['requirement-url'],{...requirement.config,profile:'unregistered'}));
  validate(intent.$schema,intent);
  const core=read('schemas/core.json').$id;
  validate(core,architecture);
  for(const {given} of Object.values(spec.cases))validate(core,given.document);
}
const names=['reference','E','C','A','F'];
const rows=[];
for(const name of names){
  const report=read(`results/${name}.json`),evaluation=read(name+'.evaluation.json'),data=evaluation.data;
  assert.equal(report.name,name);
  assert.equal(report.architecture,digest('hub.architecture.json'));
  assert.equal(report.suite,digest('layers.spec.json'));
  assert.deepEqual(evaluation.target,intent.target);
  assert.deepEqual(evaluation['applies-to'],intent['applies-to']);
  assert.equal(data['report-uri'],`results/${name}.json`);
  assert.equal(data['report-sha256'],digest(data['report-uri']));
  assert.equal(data.engine['policy-sha256'],digest('check.mjs'));
  assert.deepEqual(data.control,control);
  if(ajv){
    assert.ok(ajv.validate(evaluation.$schema,evaluation),ajv.errorsText());
    assert.ok(ajv.validate(read('schemas/decorators.json').$id+'#/defs/decorator',evaluation),ajv.errorsText());
    for(const row of Object.values(report.responses))assert.equal(ajv.validate(read('schemas/v2-lens.schema.json').$id,row.data),row.valid);
  }
  const issues=findings(report);
  assert.deepEqual(data.findings??[],issues);
  assert.equal(data.status,issues.length?'not-met':'met');
  rows.push({name,status:data.status,valid:Object.values(report.responses).filter(x=>x.valid).length,
    matched:Object.keys(spec.cases).length-new Set(issues.map(i=>i.check)).size});
}
console.table(rows);
const original=read('results/reference.json');
const test=spec.cases['call-layered'];
const altered=fn=>{const reply=structuredClone(original.responses['call-layered']);fn(reply.data.graph);return judge(test,reply)};
assert.equal(findings(original).length,0);
for(const change of [g=>g.edges.reverse(),g=>{g.nodes.reverse();for(const n of g.nodes)n.label='Same'},g=>{
  for(const n of g.nodes)n.id='new-'+n.id;
  for(const e of g.edges){e.id='changed';e.source='new-'+e.source;e.target='new-'+e.target}
}])assert.equal(altered(change).length,0);
for(const change of [g=>g.edges.pop(),g=>g.edges.push(g.edges[0]),g=>g.edges[0].calm=['other'],g=>g.edges[0].tags=['Access'],
  g=>g.nodes[0].calm=['wrong'],g=>g.edges[0].target='absent',g=>{const e=g.edges[0];[e.source,e.target]=[e.target,e.source]}])assert.ok(altered(change).length);
const missing=structuredClone(original);delete missing.responses['call-layered'];
assert.equal(findings(missing)[0].cause,'missing evidence');
for(const change of [d=>d.spec.sha256='0'.repeat(64),d=>d['baseline-sha256']='0'.repeat(64),d=>d.verify.control='typo',d=>d.verify.expect.edges[0].source='quote',d=>d.preserve=[]]){
  const copy=structuredClone(intent);change(copy.data);assert.throws(()=>checkIntent(copy));
}
console.log('Reproduced all evaluations. Checked response mutations, missing evidence and intent mismatches.');
