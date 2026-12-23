// A narrow translator for the two observed Markdown dialects, not a Markdown specification.
import assert from 'node:assert/strict';
export function markdown(arm,body){
  const nodes=[],edges=[];
  for(const line of body.split('\n')){
    if(!line||line.startsWith('#'))continue;
    if(arm==='index'){
      if(/^\| (?:ID |Caller |---)/.test(line))continue;
      assert.match(line,/^\| .+ \|$/);
      const cells=line.slice(2,-2).split(' | ');
      if(cells.length===3)nodes.push(cells);
      else{assert.equal(cells.length,2);edges.push(cells.join('>'))}
    }else{
      const [,role,id,path,text]=line.match(/^The (entry|part) `([a-z]+)` lives in `([^`]+)`\. (.+)$/)??[];
      assert(id,line);nodes.push([id,role,path]);
      if(text==='It has no outgoing calls.')continue;
      const match=text.match(/\bcalls ((?:`[a-z]+` and )*`[a-z]+`) directly\.$/);
      assert(match,line);
      for(const [,to] of match[1].matchAll(/`([a-z]+)`/g))edges.push(id+'>'+to);
    }
  }
  return {nodes,edges};
}
export function projectCheck({nodes,edges}){
  return ['lists','counts'].every(id=>nodes.some(n=>n[0]===id)&&edges.includes(id+'>store'))&&nodes.some(n=>n[0]==='store');
}
export function compact(record){
  const d=JSON.parse(record);
  return {nodes:d.nodes.map(n=>[n['unique-id'],n.metadata.role,n.metadata.path]),edges:d.relationships.map(r=>{
    const c=r['relationship-type'].connects;return c.source.node+'>'+c.destination.node;
  })};
}
