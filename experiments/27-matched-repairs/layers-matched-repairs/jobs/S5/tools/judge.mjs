import {isDeepStrictEqual as equal} from 'node:util';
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
