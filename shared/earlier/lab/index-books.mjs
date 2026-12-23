import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

const description='Record every package that imports or re-exports a named symbol from a public Models subpath, including tests. Index each consumer root and subpath once. Check names against the provider, including type-only imports. Refer changes to these relationships for review.';
const rule='MODELS-01',check='named-exports',provider='@finos/calm-models';
export const formats=['prose','calm'];
export const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
export const store=(name,content)=>writeFileSync(new URL(name,import.meta.url),content);
export const filename=(id,format)=>`index-${id}.${format==='prose'?'md':'architecture.json'}`;
const id=path=>path.replaceAll('/','--');
export function render(edges,format){
  const pairs=edges.map(k=>k.split(' '));
  if(format==='prose')return `# ${rule} · ${provider}\n\n${description}\n\nCheck: ${check}\n\n| Consumer root | Models subpath |\n| --- | --- |\n`+pairs.map(([path,entry])=>`| ${path} | ${entry} |\n`).join('');
  const roots=[...new Set(pairs.map(([path])=>path))];
  const doc={
    $schema:'https://calm.finos.org/release/1.4/meta/calm.json',metadata:{rule,description,check},
    nodes:[{'unique-id':'models','node-type':'library',name:provider,description:'Exports the public Models subpaths.',metadata:{source:'calm-models'}},
      ...roots.map(path=>({'unique-id':id(path),'node-type':'system',name:path.split('/').at(-1),description:'Direct consumer of Models.',metadata:{source:path}}))],
    relationships:pairs.map(([path,entry])=>({'unique-id':id(path)+'-uses-'+entry,description:`Uses the ${entry} entry.`,
      'relationship-type':{connects:{source:{node:id(path)},destination:{node:'models'}}},metadata:{entry}}))
  };
  return JSON.stringify(doc,null,2)+'\n';
}
export function decode(text,format){
  let rows;
  if(format==='prose'){
    const [title,summary,checker,table]=text.trim().split('\n\n');
    assert.equal(title,`# ${rule} · ${provider}`);assert.equal(checker,`Check: ${check}`);assert.equal(summary,description);
    rows=table.split('\n').slice(2).map(row=>{
      const match=/^\| (\S+) \| (\w+) \|$/.exec(row);assert(match,'Malformed index');return match[1]+' '+match[2];
    });
  }else{
    const {nodes,relationships,metadata}=JSON.parse(text);
    assert.deepEqual(metadata,{rule,description,check});
    const byID=new Map(nodes.map(n=>[n['unique-id'],n]));assert.equal(nodes.length,byID.size);
    rows=relationships.map(r=>{
      const {source,destination}=r['relationship-type'].connects;
      assert.equal(byID.get(destination.node)?.name,provider);
      const path=byID.get(source.node)?.metadata.source;
      assert(path&&r.metadata.entry,'Missing endpoint or subpath');return path+' '+r.metadata.entry;
    });
  }
  assert(rows.length&&rows.length===new Set(rows).size,'Empty or duplicate index');
  return rows.sort();
}
