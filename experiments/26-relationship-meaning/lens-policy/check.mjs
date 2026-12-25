import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual as equal} from 'node:util';

export const digest=file=>createHash('sha256').update(readFileSync(new URL(file,import.meta.url))).digest('hex');
export const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)));
export const spec=read('layers.spec.json');
const architecture=read('hub.architecture.json');
const boundary=architecture.relationships.filter(x=>x['unique-id']==='proxy-to-ea-layers');
assert.equal(boundary.length,1);
const connection=boundary[0]['relationship-type'].connects;
assert.equal(connection.source.node,'extension-proxy');
assert.equal(connection.destination.node,'ea-layers');
const requirements=boundary[0].controls['layers-meaning'].requirements;
assert.equal(requirements.length,1);
const rule=requirements[0];
assert.equal(rule['requirement-url'],read('layers.requirement.json').$id);
export const control={'unique-id':'layers-meaning','control-id':rule.config['control-id'],'attached-to':boundary[0]['unique-id'],'requirement-url':rule['requirement-url']};
assert.equal(rule.config.profile,'layers-meaning/v1');
assert.equal(spec.id,rule.config.profile);
assert.equal(rule.config.examples,'layers.spec.json');
assert.equal(rule.config['examples-sha256'],digest('layers.spec.json'));
assert.ok(Object.keys(spec.cases).length);

// The reviewed profile selects this adapter. Neither a model nor a provider supplies executable code.
export function checkIntent(intent){
  assert.deepEqual(intent.target,['hub.architecture.json']);
  const d=intent.data;
  assert.equal(d['baseline-sha256'],digest('hub.architecture.json'));
  assert.equal(d.spec.sha256,rule.config['examples-sha256']);
  assert.equal(d.spec.uri,rule.config.examples);
  assert.equal(d.spec.id,spec.id);
  assert.deepEqual(d.spec.clauses,Object.keys(spec.clauses).map(k=>'#/clauses/'+k));
  assert.deepEqual(d.modify,[connection.destination.node]);
  assert.deepEqual(d.preserve,[control['attached-to']]);
  assert.deepEqual(intent['applies-to'].toSorted(),[...d.modify,...d.preserve].sort());
  assert.equal(d.intent,'maintain');
  assert.deepEqual(d.add,[]);
  assert.deepEqual(d.requires,[]);
  assert.deepEqual(d.verify,{control:control['unique-id'],...spec.cases['call-layered']});
}

const ordered=edges=>edges.map(({type,source,target,relationship})=>[type,source,target,relationship]).sort();
export function judge(test,reply){
  const {expect}=test;
  if(reply.status!==200 || !reply.valid)return ['Missing or invalid graph'];
  const {nodes,groups=[],edges=[]}=reply.data.graph;
  const ids=new Map([...nodes,...groups].map(n=>[n.id,n.calm?.length===1?n.calm[0]:null]));
  const issues=[];
  if(ids.size!==nodes.length+groups.length)issues.push('Ambiguous diagram ID');
  const actual=edges.map(e=>{
    const types=e.tags?.filter(t=>['Serving','Access','Composition','Assignment'].includes(t))??[];
    return {type:types.length===1?types[0]:null,source:ids.get(e.source),target:ids.get(e.target),relationship:e.calm?.length===1?e.calm[0]:null};
  });
  if(!equal(ordered(actual),ordered(expect.edges)))issues.push(`Expected ${JSON.stringify(ordered(expect.edges))}, got ${JSON.stringify(ordered(actual))}`);
  for(const id of expect.visible??[])if(!nodes.some(n=>ids.get(n.id)===id))issues.push('Missing '+id);
  if(expect.group){
    const {parent,child}=expect.group;
    const group=groups.find(g=>ids.get(g.id)===parent);
    if(!group || !nodes.some(n=>n.group===group.id && ids.get(n.id)===child))issues.push(`Expected ${child} inside ${parent}`);
    if(!edges.some(e=>e.source===group?.id))issues.push('Expected the outside connection to start at the group');
  }
  return issues;
}
export function findings(report){
  return Object.entries(spec.cases).flatMap(([id,test])=>{
    const reply=report.responses[id];
    if(!reply)return [{subject:'ea-layers',check:id,description:'No observation',cause:'missing evidence'}];
    return judge(test,reply).map(description=>({subject:'ea-layers',check:id,description,cause:reply.valid?'meaning':'response'}));
  });
}
