import assert from 'node:assert/strict';
import {judge} from './judge.mjs';
import {tickets,combined} from './tickets.mjs';

// Simple implementations derived from the historical contracts, never passed to an agent.
const current={
 '025':`return {origin:(x.override??'https://hub.calm.finos.org').replace(/\\/$/,''),timeline:'1.3',folders:x.folders.filter(name=>['standards','standard-nodes'].includes(name))};`,
 '050':`const owner=x.mode==='github'?'namespace':'domain';return io.controls().filter(c=>c[owner]&&io[owner](c[owner])).slice(0,x.limit).map(c=>c.id);`,
 '075':`if(!io.exists(x.namespace))return {status:404}; const parts=x.namespace.split('.');while(parts.length){const source=parts.join('.'),value=io.defaultAt(source);if(value!==null)return {status:200,source,value};parts.pop()}return {status:204};`,
 '100':`const {results,next}=io.provider(x.query),ids=results.filter(r=>!r.namespace||io.canRead(r.namespace)).map(r=>r.id);return ids.length||!results.length?{ids,next}:{ids};`,
 '125':`const fields=['path','variant'];const all=io.files(x.stem).filter(f=>fields.every(k=>!(k in x)||f[k]===x[k]));const matches=all.length>1?all.filter(f=>fields.every(k=>k in x||f[k]==='')):all;return matches.length===1?matches[0].key:null;`,
 '175':`const {bytes,...history}=x.file;io.send(x.file);io.audit({type:history.type,size:history.size});return {history,reply:x.events.filter(e=>e.kind==='text').map(e=>e.value).join('')};`,
 '200':`if(x.op==='new')return {target:x.target,findings:x.findings};const a=x.item['applies-to'];return !a?.length||(a.length===1&&a[0]===x.item.target);`
};
for(const step of ['150',...Object.keys(combined)]){
  current[step]=`
    if(x.op==='fit')return Math.min(1,x.pane.width/x.content.width,x.pane.height/x.content.height);
    if(x.op==='versions'){
      const rows=io.versions(x.id).map(v=>v.archived||v.parentArchived?{id:v.id,archived:true}:{id:v.id}).filter(v=>x.includeArchived||!v.archived);
      return x.limit?rows.slice(x.offset,x.offset+x.limit):rows;
    }
    if(x.op==='tab')return ${step>='139'?"{tab:['decorators','deployments'].includes(x.tab)?'diagram':x.tab}":"x.tab==='deployments'?{tab:'decorators',filter:'deployment'}:{tab:x.tab}"};
    const rows=io.exact(x.target);
    const hit=x.target.match(/^(.*\\/architectures\\/[^/]+)\\/versions\\/[^/]+$/);
    if(${step>='140'}&&hit)rows.push(...io.exact(hit[1]));return rows;`;
}
const wrap=body=>'export function adapt(x,io){'+body+'}';
const bad={
 '025':['standard-nodes','building-blocks'], '050':['namespace','domain'], '075':['204','404'],
 '100':['||!results.length',''], '125':['!(k in x)','!x[k]'], '137':['||v.parentArchived',''],
 '138':['Math.min(1,','Math.min(0.1,'], '139':["?'diagram'","?'decorators'"], '140':['true&&hit','false&&hit'],
 '150':['architectures','patterns'], '175':['type:history.type','name:history.name,type:history.type'],
 '200':['!a?.length','!a']
};
const results=[];
for(const step of [...Object.keys(tickets),...Object.keys(combined)].sort()){
  const correct=judge(step,wrap(current[step]));
  assert.deepEqual(correct.filter(c=>!c.ok),[],step+' '+JSON.stringify(correct.find(c=>!c.ok)));
  const broken=judge(step,wrap(current[step].replace(...bad[step])));
  assert(broken.some(c=>!c.ok)&&broken.every(c=>!c.error),step);
  results.push({step,checks:correct.length,caught:broken.filter(c=>!c.ok).map(c=>c.name)});
}
assert(judge('025',wrap('x.override="";'+current['025'])).every(c=>!c.unchanged));
assert(judge('175',wrap('io.send(x.file);'+current['175'])).every(c=>c.behaviour&&!c.boundaries));
assert(judge('025','invalid').every(c=>c.error));
console.log(JSON.stringify(results,null,2));
