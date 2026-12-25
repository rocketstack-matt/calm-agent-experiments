import {readFileSync,writeFileSync} from 'node:fs';
import {isDeepStrictEqual as equal} from 'node:util';
import {observe} from './tools/transport.mjs';
import {judge} from './tools/judge.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const pub=read('layers.spec.json').cases;
const held=read('holdouts.json');
const sectionCases=key=>Object.fromEntries(Object.entries(held[key]).map(([id,value])=>[key+'-'+id,value]));
const unseen=sectionCases('unseen'), next=sectionCases('next');
const all={...pub,...unseen,...next};
if(Object.keys(all).length!==39)throw Error('Case IDs must be distinct');
const [dir,path,stage]=process.argv.slice(2);
const replies=dir==='offline'?JSON.parse(readFileSync(path)).replies:await observe(dir,all);
const failures={public:{},unseen:{},next:{}};
for(const [id,test] of Object.entries(all)){
 const row=replies[id];const section=pub[id]?'public':unseen[id]?'unseen':'next';
 let errors=[];
 if(!row?.valid||row.status!==200) errors.push('Invalid response');
 else if(section!=='next')errors=judge(test,row);
 if(row?.valid && section!=='public'){
  const {nodes,groups=[],edges=[]}=row.data.graph;
  const ids=new Map([...nodes,...groups].map(n=>[n.id,n.calm?.length===1?n.calm[0]:null]));
  for(const name of test.expect.elements)if(![...ids.values()].includes(name))errors.push('Missing element '+name);
  if(new Set(edges.map(e=>e.id)).size!==edges.length)errors.push('Duplicate edge identity');
  if(section==='next'){
   const order=rows=>rows.map(r=>JSON.stringify(r)).sort();
   const expected=order(test.expect.edges.map(e=>[e.type,e.source,e.target,e.relationship]));
   const actual=order(edges.map(e=>[e.tags?.filter(t=>['Serving','Access','Composition','Assignment'].includes(t)).join(','),ids.get(e.source),ids.get(e.target),e.calm]));
   if(!equal(actual,expected))errors.push({expected,actual});
   if(test.expect.group){const {parent,child}=test.expect.group;const group=groups.find(g=>ids.get(g.id)===parent);if(!group||!nodes.some(n=>ids.get(n.id)===child&&n.group===group.id)||!edges.some(e=>e.source===group.id))errors.push('Group boundary lost')}
  }
 }
 if(errors.length)failures[section][id]=errors;
}
const matches=Object.fromEntries([['public',pub],['unseen',unseen],['next',next]].map(([k,list])=>[k,Object.keys(list).length-Object.keys(failures[k]).length]));
console.log(stage,matches,Object.keys(failures.unseen),Object.keys(failures.next));
if(dir==='offline'){
 const prev=JSON.parse(readFileSync(path));if(!equal(failures,prev.failures)||!equal(matches,prev.matches))throw Error('Replay mismatch');
}else writeFileSync(path,JSON.stringify({matches,failures,replies})+'\n');
