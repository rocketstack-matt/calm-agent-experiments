import {read,save,root,models} from './coding.mjs';
import {mkdirSync,readFileSync,writeFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const here=join(root,'../../teams');
const ext={notes:'md',index:'md',calm:'architecture.json'};
export const teams=Object.keys(ext).flatMap(arm=>[0,1,2].map(lane=>({arm,lane,id:arm+lane})));
const file=id=>`src/${id}.mjs`;
const unchanged='rest>lists rest>search mcp>lists mcp>search counts>store read>store lists>store store>mongo store>nitrite export>lists store>github search>projection projection>mongo projection>nitrite digest>projection alerts>projection alerts>read rest>window mcp>window mirror>lists mirror>window'.split(' ');
const baseNodes='rest mcp counts read lists search store mongo nitrite github export projection digest alerts window mirror'.split(' ');
export const versions=[
  ['archive','lists>archive counts>archive read>archive archive>store'],
  ['visibility','lists>visibility counts>visibility read>visibility visibility>store'],
  ['visibility live history','lists>live counts>visibility read>history visibility>live live>store history>store'],
  ['live history','lists>live counts>live read>history live>store history>store']
].map(([services,edges])=>({services:services.split(' '),edges:edges.split(' ')}));
const roles={rest:'entry',mcp:'entry',counts:'entry',read:'entry',export:'entry',alerts:'entry',digest:'entry',mirror:'entry'};
const orders=[null,
  'Rename the service with ID archive to visibility. Rename its source file and update all service IDs, call endpoints and references. Remove the old identity completely. Keep its responsibilities and all other dependencies.',
  'Split status lookup. Add live for current list and count visibility, and history for revision status. Both read store directly. Move lists directly to live. Move read directly to history. Counts cannot migrate in this release. Keep visibility as a compatibility adapter for that remaining client only. The adapter delegates to live instead of store. Keep other dependencies and all existing direct reads.',
  'Finish the migration. Retire the visibility adapter and its source file completely. Move every remaining caller to its replacement. Keep all other direct dependencies. Remove all obsolete references.'
];
export const format={
  notes:'Maintain one plain English Markdown narrative with no index or tables. Keep the current component IDs, roles, source paths and direct calls explicit in prose.',
  index:'Maintain the existing Markdown tables: one component row per ID, and one row per direct call. Keep columns and headings unchanged.',
  calm:'Maintain a CALM 1.4 architecture in the existing JSON format, using connects from caller to dependency and metadata for role and path. Use caller-dependency for relationship IDs and describe the endpoints in each relationship.'
};
export function ticket(arm,i){return `Maintain the current design of the Hub teaching example for release ${i}. ${orders[i]}\n\n${format[arm]} Every component has a lowercase ID, a role (entry for public entry points, part for internal services) and one source path src/<id>.mjs. New services are internal. Use the existing document as the baseline. Keep only the current design, since prior releases are stored separately. No code change is requested. Check the edited record locally. No network or package installs.`}
export const reference=i=>{
  const ids=baseNodes.concat(versions[i].services),edges=unchanged.concat(versions[i].edges);
  return {nodes:ids.map(id=>[id,roles[id]||'part',file(id)]),edges};
};
export function arch({nodes,edges}){return {$schema:'https://calm.finos.org/release/1.4/meta/calm.json',name:'Hub discovery',description:'A direct call points from caller to dependency.',nodes:nodes.map(([id,role,path])=>({'unique-id':id,'node-type':'service',name:id,description:`Implementation of ${id}.`,metadata:{role,path}})),relationships:edges.map(e=>{
  const [x,y]=e.split('>');return {'unique-id':x+'-'+y,description:`${x} calls ${y}`,'relationship-type':{connects:{source:{node:x},destination:{node:y}}}};
})}}
export function initial(arm){
  const data=reference(0);
  if(arm==='calm')return JSON.stringify(arch(data),null,2)+'\n';
  if(arm==='index')return ['# Hub discovery','## Components','| ID | Role | Path |','| --- | --- | --- |',...data.nodes.map(n=>'| '+n.join(' | ')+' |'),'## Direct calls','| Caller | Dependency |','| --- | --- |',...data.edges.map(e=>'| '+e.replace('>',' | ')+' |'),''].join('\n');
  return '# Hub discovery\n\n'+data.nodes.map(([id,role,path])=>{
    const links=data.edges.filter(e=>e.startsWith(id+'>')).map(e=>e.split('>')[1]);
    return 'The '+role+' `'+id+'` lives in `'+path+'`. It '+(links.length?'calls '+links.map(k=>'`'+k+'`').join(' and ')+' directly.':'has no outgoing calls.');
  }).join('\n\n')+'\n';
}
export const review=`Review the Hub team's release sequence. The four files v0 through v3 are the approved records, oldest first. Reconstruct the diagram of archive status over time. For each release return the set of direct calls with at least one endpoint in {archive, visibility, live, history}. Include incoming clients and outgoing dependencies, but no unrelated calls. Use caller>dependency in lowercase, as in api>db.

Next, trace the final release. For each of live and history give ALL entry IDs that depend on it, directly or transitively. List the source paths of all direct callers of either service in the final release (not the implementation of the services themselves). Finally review these independent candidate source traces for v3. Each trace is one observed direct dependency; flag its label only if it is inconsistent with v3. An absent component is inconsistent.
A. counts calls visibility
B. read calls history
C. lists calls history
D. counts calls store
E. alerts calls live
F. live calls store

Write review.json with exactly these keys: {"diagrams":[["a>b"],[],[],[]],"live":["entryId"],"history":["entryId"],"files":["src/path.mjs"],"flag":["A"]}. Arrays are sets except for the four diagrams in version order. Check the review locally. The source paths refer to a simulated product; there are no code files to inspect. No network or package installs.`;
export const gold={diagrams:versions.map(v=>v.edges),live:['rest','mcp','counts','export','mirror'],history:['read','alerts'],files:['src/lists.mjs','src/counts.mjs','src/read.mjs'],flag:['A','C','E']};
export const delta=(a,b)=>({missing:a.filter(x=>!b.includes(x)),extra:b.filter((x,i)=>!a.includes(x)||b.indexOf(x)!==i)});
export const exact=d=>!(d.missing.length+d.extra.length);
export function judgeReview(result){
  const fields=Object.fromEntries(['live','history','files','flag'].map(field=>[field,delta(gold[field],result[field]??[])]));
  const graphs=gold.diagrams.map((v,i)=>delta(v,result.diagrams?.[i]??[]));
  return {graphs,fields,pass:graphs.every(exact)&&result.diagrams?.length===4&&Object.values(fields).every(exact)};
}
export const modelFor=(lane,release)=>(lane+release-1)%3;
export const pathFor=(id,i)=>join(root,'records',id+'-v'+i+'.'+ext[id.slice(0,-1)]);
export const doc=(id,i)=>readFileSync(pathFor(id,i),'utf8');
function start(i){
  mkdirSync(join(root,'records'),{recursive:true});mkdirSync(here,{recursive:true});
  if(i===1)for(const {id,arm} of teams)writeFileSync(pathFor(id,0),initial(arm),{flag:'wx'});
  for(const [j,{id,arm,lane}] of teams.entries()){
    const key='w'+i+j,dir=join(here,key);mkdirSync(dir);
    const put=(name,v)=>writeFileSync(join(dir,name),v,{flag:'wx'});
    if(i===4)for(let t=0;t<4;t++)put('v'+t+'.'+ext[arm],doc(id,t));
    else put('record.'+ext[arm],doc(id,i-1));
    put('ticket.txt',i===4?review:ticket(arm,i));
    console.log(key,id,models[modelFor(lane,i)]);
  }
}
function finish(i){
  const rows=teams.map(({id,lane,arm},j)=>{
    const key='w'+i+j,dir=join(here,key),out=join(dir,i===4?'review.json':'record.'+ext[arm]);
    const ms=Math.round(statSync(out).mtimeMs-statSync(join(dir,'ticket.txt')).mtimeMs);
    const record=readFileSync(out,'utf8');
    if(i!==4)writeFileSync(pathFor(id,i),record,{flag:'wx'});
    return {id,key,model:modelFor(lane,i),ms,...(i===4?{record,score:judgeReview(JSON.parse(record))}:{})};
  });save('stage'+i,rows);console.table(rows.map(({id,ms,score})=>({id,ms,pass:score?.pass})));
}
if(process.argv[1]===import.meta.filename){
  assert(judgeReview(gold).pass);assert(!judgeReview({...gold,live:['counts']}).pass);
  assert(!judgeReview({...gold,diagrams:[...gold.diagrams.slice(0,3),versions[2].edges]}).pass);
  const [, ,op,n]=process.argv;if(op==='start')start(+n);if(op==='finish')finish(+n);
}
