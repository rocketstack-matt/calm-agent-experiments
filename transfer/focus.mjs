// Experiment only. Accepts the Hub discovery profile, not arbitrary CALM architectures.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
export function focus(raw,roots=[]){
  const doc=JSON.parse(raw),nodes=new Map(),ids=new Set();
  const claim=id=>{if(!id||ids.has(id))throw Error('Missing or duplicate ID: '+id);ids.add(id)};
  if(doc.controls||doc.flows||doc.adrs||!doc.$schema.endsWith('/1.4/meta/calm.json'))throw Error('Expand the source: unsupported document');
  for(const node of doc.nodes){
    const id=node['unique-id'];claim(id);
    if(node.controls||node.interfaces||!['entry','part'].includes(node.metadata?.kind))throw Error('Expand the source: unsupported node '+id);
    nodes.set(id,{node,calls:[],callers:[]});
  }
  for(const r of doc.relationships){
    claim(r['unique-id']);const link=r['relationship-type'].connects;
    const a=link?.source.node,b=link?.destination.node;
    if(!nodes.has(a)||!nodes.has(b)||r.controls)throw Error('Unresolved or unsupported edge '+r['unique-id']);
    nodes.get(a).calls.push(b);nodes.get(b).callers.push(a);
  }
  function closure(start,dir){
    const seen=new Set(start);
    for(const id of seen){if(!nodes.has(id))throw Error('Unknown node: '+id);for(const next of nodes.get(id)[dir])seen.add(next)}
    return [...seen];
  }
  const keys=closure(roots.length?roots:[...nodes.keys()],'calls');
  const stamp=createHash('sha256').update(raw).digest('hex').slice(0,16);
  const lines=[`Source: ${doc.$id||'local'} @${stamp}. ${keys.length}/${nodes.size} nodes. Caller -> dependencies. Only node descriptions and direct calls in scope.`];
  for(const id of roots){
    const impact=closure([id],'callers').filter(k=>k!==id&&nodes.get(k).node.metadata.kind==='entry');
    lines.push(`Entry points depending on ${id}: ${impact.join(', ')||'none'}.`);
  }
  for(const id of keys){
    const {node,calls}=nodes.get(id);
    lines.push(`${id} [${node.metadata.kind}] -> ${calls.join(', ')||'none'}: ${node.description}`);
  }
  return lines.join('\n');
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  try{console.log(focus(readFileSync(process.argv[2],'utf8').trim(),process.argv.slice(3)))}catch(e){console.error(e.message);process.exitCode=1}
}
