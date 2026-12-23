import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
export const here=fileURLToPath(new URL('.',import.meta.url));
export const read=name=>fs.readFileSync(here+name,'utf8');
export const save=(name,item)=>fs.writeFileSync(here+name,typeof item==='string'?item:JSON.stringify(item,null,2)+'\n');
export const load=name=>JSON.parse(read(name));
export const models=['anthropic/claude-haiku-5-5','anthropic/claude-sonnet-5-6','openai/gpt-6.2-sol'];
export const formats=['journal','manual','index','calm'];
export const paths=Array.from({length:12},(_,i)=>({arm:formats[i%4],lane:Math.floor(i/4),id:formats[i%4]+Math.floor(i/4)}));
const plain=`# Hub discovery

The REST API (rest) and the MCP tools (mcp) each call both the list service (lists) and search (search). Counts (counts) and explicit reads (read) each go straight to storage (store), as do lists and search. Storage uses the MongoDB (mongo) and standalone (nitrite) backends. These are all the direct calls. The public entry points are rest, mcp, counts and read.

All lists and search results include archived records, with no archive marker on the wire. Lists page once in provider order. Counts include archives. An exact read always returns the requested revision even if hidden. To select the current revision, read uses the entire history in store order, choosing the last release or, if none, the last snapshot. Storage preserves opaque identifiers verbatim.`;
const index=`# Hub discovery
## Components
- rest [entry]: REST API
- mcp [entry]: MCP tools
- counts [entry]: Counts
- read [entry]: Explicit reads
- lists [part]: List service
- search [part]: Search
- store [part]: Storage
- mongo [part]: MongoDB
- nitrite [part]: Standalone
## Direct calls
| Caller | Dependency |
| --- | --- |
| rest | lists |
| rest | search |
| mcp | lists |
| mcp | search |
| counts | store |
| read | store |
| lists | store |
| search | store |
| store | mongo |
| store | nitrite |
## Rules
- R1 [lists]: All lists include archived records. No archive marker on the wire. Page once in provider order.
- R2 [search]: Include archived records. No archive marker on the wire.
- R3 [counts]: Include archives.
- R4 [read]: An exact read always returns the requested revision even if hidden. Select the current revision using the entire history in store order, choosing the last release or, if none, the last snapshot.
- R5 [store]: Preserve opaque identifiers verbatim.`;
// The starting documents are authored here. Subsequent versions are exclusively the maintainers' edits.
const startCalm={
  $schema:'https://calm.finos.org/release/1.4/meta/calm.json',
  name:'Hub discovery',description:'Proposed design. Connects runs from caller to direct dependency.',
  nodes:[['rest','REST API'],['mcp','MCP tools'],['counts','Counts','Include archives.'],['read','Explicit reads','An exact read always returns the requested revision even if hidden. Select the current revision using the entire history in store order, choosing the last release or, if none, the last snapshot.'],['lists','List service','All lists include archived records. No archive marker on the wire. Page once in provider order.'],['search','Search','Include archived records. No archive marker on the wire.'],['store','Storage','Preserve opaque identifiers verbatim.'],['mongo','MongoDB'],['nitrite','Standalone']].map(([id,name,description],i)=>({'unique-id':id,'node-type':'service',name,description:description||name,metadata:{kind:i<4?'entry':'part'}})),
  relationships:'rest-lists rest-search mcp-lists mcp-search counts-store read-store lists-store search-store store-mongo store-nitrite'.split(' ').map(id=>{const [a,b]=id.split('-');return {'unique-id':id,description:`${a} calls ${b}`,'relationship-type':{connects:{source:{node:a},destination:{node:b}}}}})
};
export const orders={
  1:'Discovery team: Hide archived records by default in lists and search, including MCP. Both accept an explicit includeArchived override. Filter before paging or capping. Counts always omit archived records. Introduce archive, the shared archive metadata service called directly by lists and counts. It calls store. Move search off store onto a new component, index, which calls mongo and nitrite directly. The index filters using its own headers, never archive. An inclusive request need not flag archived rows.',
  2:'API team: Retire the no-marker optimisation. When archives are requested, REST must emit archived:true only for hidden rows, never false. Apply it to namespace summaries, detailed versions (including inherited hiding from the parent) and all search hits, including controls. Exceptions: no marker on name mappings, domain control and configuration lists, simple versions or MCP text. Keep filtering for these. A direct read still works. For current reads only, use visible history, falling back to the complete history when everything is hidden. Add a direct read to archive dependency alongside store. Keep the existing release preference.',
  3:'Storage team: Add github, a read-only backend for store only. Opaque IDs remain unchanged and GitHub has no archive metadata. Add a public export entry calling lists only. Export every page, never partial results, always excluding archived records regardless of the include flag. Nitrite sorts numeric IDs numerically before paging. Keep provider order for other IDs.',
  4:'Search branch: Replace index with projection, retaining both of its backend calls and all its duties. Retire index completely. Route search solely through projection. Add a public digest endpoint which calls projection directly and excludes archived results even on request. No search result should trigger another metadata fetch.',
  5:'Subscriptions branch: Add an alerts entry for scheduled notifications. Use index directly for candidates and read directly for an exact pin, even when hidden. Always use the recorded owner. No owner means no send. Without a pin, exclude archives regardless of the include flag. Never use the MCP switch for this job.',
  6:'Release team: Publish both branch changes together. Use the replacement dependency for every caller of the retired component. The two teams worked from the same base. Preserve all unrelated rules. This is the first shared release of the two proposals.',
  7:'Consumer team: Split paging out of lists into window, a new component called directly by rest and mcp. Both still call lists and search. Lists returns all eligible rows in provider order. Only window pages interactive lists, once, after filtering. Export now consumes one complete unpaged result; keep its visibility and completeness guarantees. Add a public mirror entry calling lists and window directly. Mirror ignores include, excludes archives and reverses eligible rows before paging. Nothing else changes.'
};
export const seeds={journal:'## 0 · Initial design\n'+plain,manual:plain,index,calm:JSON.stringify(startCalm)};
const rules={
  journal:'Write a new, standalone Markdown note to add to the chronological collection. Headings and ordinary prose are welcome. Record what changes and what it replaces. Readers keep the earlier notes, latest decisions win. No index, table, formal records or rewritten handbook. Return just the note.',
  manual:'Return the complete, up-to-date Markdown handbook, replacing the previous one. Edit ordinary prose and headings in place. No index, table or formal records. Do not keep obsolete directions.',
  index:'Edit the indexed Markdown. Return one JSON object {"remove":[...],"add":[...]}. Both arrays contain individual Markdown lines. Remove exact old lines when superseded. Add complete lines using the existing syntax: - id [entry]: Name or - id [part]: Name, | caller | dependency |, - Rnumber [id]: text (use unique rule numbers). The editor puts each line in its section. Omitted lines stay. Keep only current rules.',
  calm:'Edit this CALM 1.4 JSON. Return one JSON object {"remove":[...],"nodes":[...],"relationships":[...]}. Remove retired nodes or calls by unique-id string. The other arrays contain complete CALM records to add or replace by unique-id. Omitted records stay. Follow the examples in the file: service nodes, metadata.kind entry or part, current rules in the node description, connects from caller to dependency. Do not leave obsolete rules or references.'
};
export const clean=a=>a.trim().replace(/^```(?:json|markdown|md)?\s*\n?/i,'').replace(/\s*```$/,'').trim();
export const filename=(p,t)=>`${p.id}-${t}.${p.arm==='calm'?'architecture.json':'md'}`;
export function edit(arm,base,t,answer){
  const a=clean(answer);
  if(!a)throw Error('empty');
  if(arm==='journal')return base+'\n\n## '+t+' · '+orders[t].split(':')[0]+'\n'+a;
  if(arm==='manual')return a;
  const ops=JSON.parse(a);
  if(arm==='index'){
    const rows=base.split('\n');
    for(const line of ops.remove||[]){const i=rows.indexOf(line.trim());if(i<0)throw Error('No matching row: '+line);rows.splice(i,1)}
    for(const line of ops.add||[]){const s=line.trim(),end=s.startsWith('|')?'## Rules':/^- R\d+ /.test(s)?null:'## Direct calls';rows.splice(end?rows.indexOf(end):rows.length,0,s)}
    return rows.join('\n');
  }
  const doc=JSON.parse(base),id=o=>o['unique-id'];
  for(const key of ops.remove||[])if(![...doc.nodes,...doc.relationships].some(o=>id(o)===key))throw Error('No such id '+key);
  for(const collection of ['nodes','relationships']){
    const map=new Map(doc[collection].map(o=>[id(o),o]));
    for(const key of ops.remove||[])map.delete(key);
    for(const record of ops[collection]||[]){if(!id(record))throw Error('Missing unique-id');map.set(id(record),record)}
    doc[collection]=[...map.values()];
  }
  return JSON.stringify(doc);
}
export function writePrompt(arm,t,base,branches){
  const prior=branches?`\nThe following two candidate documents have not yet been published. Integrate both into the base above. Apply edits against the base. For a chronological collection write the combined release note only, since the two drafts will not be retained.\nSearch draft:\n${branches[0]}\nSubscriptions draft:\n${branches[1]}`:'';
  return `You are maintaining architecture guidance for a CALM Hub design exercise. A different engineer must implement from your published documents alone. Preserve exact component names, every direct dependency, public entry points, exceptions and still-applicable decisions. The approved change is the only authority for new behaviour. Keep it concise.\n\nPublished base:\n${base}${prior}\n\nApproved change:\n${orders[t]}\n\n${rules[arm]} No commentary or code fences.`;
}
export const writer=(p,t)=>(p.lane+t-1)%3;
export const dir='.amp/in/orb-backup/waves/';
export const queue=[],used={};
export const prep=process.argv.includes('--prepare');
const records=prep?null:load(process.argv[1]?.endsWith('/short.mjs')?'short-answers.json':'answers.json');
export function turn(id,m,prompt){
  const request={model:models[m],maxTokens:8000,prompt};
  const file=dir+id+'.json';
  if(prep&&!fs.existsSync(file)){queue.push({id,request});return null}
  const rec=prep?JSON.parse(fs.readFileSync(file)):records[id];
  assert.deepEqual(rec.request,request,id);used[id]=rec;return rec.answer;
}
export function publish(){
  if(!prep)return;
  let x=7423+Object.keys(used).length;
  for(let j=queue.length-1;j>0;j--){x=x*48271%2147483647;const k=x%(j+1);[queue[j],queue[k]]=[queue[k],queue[j]]}
  fs.writeFileSync(dir+'queue.json',JSON.stringify(queue));
  console.log('Saved',Object.keys(used).length,'pending',queue.length);
}
export function histories(){
  const docs={},log=[];
  for(const p of paths){
    const {arm,id}=p,d=docs[id]=[seeds[arm]];
    for(let t=1;t<=7;t++){
      const base=d[t>=4&&t<=6?3:t-1];if(!base||t===6&&(!d[4]||!d[5]))continue;
      const prompt=writePrompt(arm,t,base,t===6?[d[4],d[5]]:null),model=writer(p,t);
      const a=turn(`w-${id}-${t}`,model,prompt);if(a===null)continue;
      const row={id,t,model};
      try{d[t]=edit(arm,base,t,a)}catch(e){
        row.failure=e.message;
        const retry=turn(`fix-${id}-${t}`,model,prompt+`\n\nThe editor rejected your patch: ${e.message}. Nothing was applied. Return the corrected edit against the published base.\nRejected response:\n${a}`);
        if(retry===null)continue;
        try{d[t]=edit(arm,base,t,retry)}catch(e){row.secondFailure=e.message;d[t]=base}
      }
      log.push(row);
    }
    d.forEach((text,t)=>{const f=filename(p,t);if(prep)save(f,text+'\n');else assert.equal(read(f),text+'\n')});
  }
  return {docs,log};
}
if(process.argv[1]===here+'study.mjs'){const {log}=histories();publish();if(prep)save('authors.json',log);else assert.deepEqual(log,load('authors.json'))}
