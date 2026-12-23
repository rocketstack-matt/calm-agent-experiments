import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync,writeFileSync} from 'node:fs';
import {read,lab} from './later.mjs';
import {models,settings} from './named.mjs';

// Proposed contract for the CALM flow change. The other consumers are synthetic.
const nodes=[
  ['models','Comparison','calm-models/src/diff/diff.ts'],
  ['entry','Public types','calm-models/src/diff/index.ts'],
  ['report','Reporter','shared/src/commands/diff/diff-core.ts'],
  ['cli','CLI','cli/src/command-helpers/diff.ts']
];
const edges=[['entry','models'],['report','entry'],['cli','report'],['cli','entry']];
const choices=[
  ['Identity','Return every flow without a unique-id, and every occurrence of an ID repeated on either side, in invalidItems.flows. Exclude that ID on both sides. Continue comparing unrelated flows.', 'Skip missing IDs. Match repeated IDs by their position within the group. Report unpaired occurrences as additions or removals.'],
  ['Equality','Compare complete flow content recursively, ignoring object key order but respecting array order.','Compare complete flow content recursively, ignoring both key and array order.'],
  ['Surface','Expose FlowChange and FlowDiffResult at the public diff entry. Require the four arrays on ArchitectureDiffResult. Invalid flows must not require pattern producers to add a field.','Keep both flow types private. Return optional arrays on architecture results only when flows exist.'],
  ['Composition','Preserve invalid nodes and relationships alongside invalid flows. Keep the same flow accounting for timeline moments.','Only include the first non-empty invalid category, in node then relationship then flow order. Ignore flows when comparing moments.'],
  ['Signal','Any added, removed, modified or invalid flow sets hasChanges. Unchanged flows alone do not.','Only additions and removals set hasChanges for flows. Ignore modifications and skipped items.'],
  ['Visibility','When either architecture supplies flows, include a Flows: summary row with +added -removed ~modified =same counts, including zeroes. Omit the row for patterns and when neither side supplies any flows.','Only show the Flows: row on additions and removals. Omit zero counts.'],
  ['Details','Include IDs for added, removed and modified flows in the summary. Never list unchanged or skipped IDs. Report the invalid flow count separately as Invalid flows: N if positive.','Summary output gives counts only. Never show invalid flow counts or IDs.'],
  ['Wire format','Keep complete original and updated flows in modified pairs. Keep invalid occurrences in JSON. Serialize the same shape for each timeline comparison.','Show only the changed fields in modified pairs. Suppress invalid occurrences in JSON and omit flows in timeline reports.']
];
const schema='https://calm.finos.org/release/1.3/meta/';
const pathOf=id=>nodes.find(n=>n[0]===id)[2];
const main='tools';
const groups=['studio','audit','partner','preview','catalogue','batch','compare','release','review','explorer','sandbox','docs','quality','registry','mobile','exporter'];
export const widths=[8,40,136];
const variants=['proposed','alternate'];
const required={proposed:'ABBABAAB',alternate:'BAABABBA'};
export function book(count,variant='proposed'){
  const doc={$schema:schema+'calm.json',nodes:[],relationships:[]};
  const scopes=[main,...groups.slice(0,count/8-1)];
  for(const [j,scope] of scopes.entries()){
    const prefix=scope===main?'':scope+'-';
    for(const [key,name,path] of nodes)doc.nodes.push({'unique-id':prefix+key,'node-type':'service',name:scope+' '+name,description:`${name} for ${scope} comparisons.`,metadata:{source:prefix?`integrations/${scope}/${path}`:path}});
    for(const [i,[from,to]] of edges.entries()){
      const controls={};
      for(const k of [2*i,2*i+1]){
        const [title,first,second]=choices[k];
        const flip=j?((j*37+13)>>(k%7))&1:variant==='alternate';
        const id=`${scope}-${k+1}`;
        controls[title.toLowerCase()]={description:title,requirements:[{'requirement-url':schema+'control-requirement.json',config:{'control-id':id,name:title,description:flip?second:first}}]};
      }
      doc.relationships.push({'unique-id':`${prefix}${from}-uses-${to}`,description:`${prefix}${from} consumes ${prefix}${to}.`,'relationship-type':{connects:{source:{node:prefix+from},destination:{node:prefix+to}}},controls});
    }
  }
  // Keep the same relative order as the book grows. Spread the live edges through the book.
  const order=r=>edges.findIndex(([a,b])=>r['unique-id'].endsWith(a+'-uses-'+b));
  doc.relationships.sort((a,b)=>order(a)-order(b));
  return doc;
}
export function select(doc,files=nodes.map(n=>n[2])){
  const selected=doc.nodes.filter(n=>files.includes(n.metadata.source));
  assert.equal(selected.length,files.length,'Unmapped path');
  const ids=selected.map(n=>n['unique-id']);
  const relationships=doc.relationships.filter(r=>Object.values(r['relationship-type'].connects).every(end=>ids.includes(end.node)));
  for(const [from,to] of edges)if(files.includes(pathOf(from))&&files.includes(pathOf(to))){
    const found=relationships.filter(r=>{const c=r['relationship-type'].connects;return c.source.node===from&&c.destination.node===to});
    assert.equal(found.length,1,'Missing or ambiguous edge');
    assert.equal(Object.keys(found[0].controls).length,2,'Missing control');
  }
  return {...doc,nodes:selected,relationships};
}
export function prose(doc){
  return doc.nodes.map(n=>`${n['unique-id']}: ${n.name} (${n.metadata.source}). ${n.description}`).join('\n')+'\n\n'+doc.relationships.map(r=>`## ${r.description}\n`+Object.values(r.controls).map(c=>{
    const k=c.requirements[0].config;return `${k['control-id']} · ${k.name}: ${k.description}`;
  }).join('\n')).join('\n\n');
}
const brief=`Review the flow comparison migration for tools (models, entry, report and cli). Use only the contracts binding these four components. Other integrations ship independently. Which behaviour should each acceptance test expect? Reply with eight A/B letters in order, with no other text.`;
const probes=[
  'One invoice flow before and two with that ID after, plus an unrelated edit: A three invalid invoice occurrences and a modification; B one matched invoice and one addition, plus the modification.',
  'Swap the order of two transitions without changing their properties: A unchanged; B modified.',
  'A consumer imports FlowChange from the public diff entry and uses the length of flowsSame without a guard on ArchitectureDiffResult: A reject; B support.',
  'Two adjacent moments have a node with no ID and a flow addition: A keep both findings; B keep only the node finding.',
  'Only a flow description changes: A hasChanges is false; B hasChanges is true.',
  'The two input flows are identical: A include a row with all counts; B no flow row.',
  'One invalid flow and a removed payment flow: A show the invalid count and the payment ID; B omit both.',
  'In a timeline, a flow keeps its name but changes a transition: A omit flows; B serialize the name in both versions.'
];
export function prompt(doc,format){return `${brief}\n\n${format==='calm'?JSON.stringify(doc):prose(doc)}\n\n${probes.join('\n')}\n${brief}`;}
export const jobs=[];
for(const count of widths)for(const variant of variants)for(const format of ['text','calm'])for(const model of Object.keys(models)){
  const doc=book(count,variant);
  assert.deepEqual(select(doc),book(8,variant));
  jobs.push({count,variant,format,model,request:{model:models[model],...settings,prompt:prompt(doc,format)}});
}
export function prepare(list,offset,name,limits=[]){
  const root=resolve('.amp/in/orb-backup/named');
  const queue=[],answers=[];
  for(const [index,{request,...meta}] of list.entries()){
    const id=`${index+offset}-0`,file=join(root,id+'.json');
    if(limits.includes(index+offset)){
      assert(!existsSync(file));
      answers.push({...meta,answer:null,issue:'output limit'});
      continue;
    }
    if(!existsSync(file)){queue.push({id,request});continue;}
    const record=JSON.parse(read(file));
    assert.deepEqual(record.request,request);
    answers.push({...meta,answer:record.answer});
  }
  writeFileSync(join(root,'queue.json'),JSON.stringify(queue));
  if(!queue.length)writeFileSync(join(lab,name+'-answers.json'),JSON.stringify(answers,null,2));
  console.error(name,answers.length,'complete,',queue.length,'pending');
}
export function grade(jobs,name){
  const data=JSON.parse(read(join(lab,name+'-answers.json')));
  assert.deepEqual(data.map(({answer,issue,...meta})=>meta),jobs.map(({request,...meta})=>meta));
  return data;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(process.argv[2]==='prepare'){
    for(const count of widths)for(const variant of variants){
      const doc=book(count,variant);
      writeFileSync(join(lab,`${variant}-${count}.architecture.json`),JSON.stringify(doc,null,2));
      writeFileSync(join(lab,`${variant}-${count}.md`),prose(doc));
    }
    prepare(jobs,100,'growth');
  }else{
    for(const count of widths)for(const variant of variants){
      const doc=JSON.parse(read(join(lab,`${variant}-${count}.architecture.json`)));
      assert.deepEqual(doc,book(count,variant));assert.equal(prose(doc),read(join(lab,`${variant}-${count}.md`)));
      for(const format of ['text','calm'])assert.equal(prompt(select(doc),format),prompt(book(8,variant),format));
    }
    const broken=book(136);broken.relationships.shift();assert.throws(()=>select(broken),/Missing/);
    const results=grade(jobs,'growth').map((r,i)=>{
      const got=r.answer.replace(/[\s,`.]/g,'').toUpperCase();
      const expected=required[r.variant];
      const correct=probes.map((_,j)=>got.length===8&&got[j]===expected[j]);
      return {...r,expected,correct,chars:jobs[i].request.prompt.length};
    });
    console.log(JSON.stringify({brief,probes,results},null,2));
  }
}
