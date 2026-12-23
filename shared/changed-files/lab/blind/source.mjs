import {execFileSync} from 'node:child_process';
import {graph,load,select} from './study.mjs';
import {parse,read,save} from './design.mjs';
import assert from 'node:assert/strict';
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:18000000});
const prefix='calm-hub/src/main/java/org/finos/calm/';
const cases=load('cases');
const guide=parse(read('hub.md'),'guide');
// Exploratory: follow calls in changed lines, looking at both sides of the edit.
function receivers(sha,paths){
  const refs=new Set();
  for(const [version,sign] of [[sha+'^','-'],[sha,'+']]){
    const all=git('ls-tree','-r','--name-only',version,'--',prefix).trim().split('\n');
    for(const p of paths.filter(p=>all.includes(p))){
      const text=git('show',version+':'+p);
      const types=new Map([...text.matchAll(/\b([A-Z]\w*)\s+([a-z]\w*)\s*[;=,)]/g)].map(m=>[m[2],m[1]]));
      const edits=git('diff','--no-color','--no-ext-diff','-U0',sha+'^',sha,'--',p).split('\n')
        .filter(l=>l.startsWith(sign)&&!l.startsWith(sign+sign)&&!/^\s*(?:[*/]|import )/.test(l.slice(1))).join('\n');
      for(const [,varName] of edits.matchAll(/\b(\w+)\.\w+\s*\(/g)){
        const name=types.get(varName)??varName;
        const matches=all.filter(a=>a.endsWith('/'+name+'.java'));
        if(matches.length===1&&!paths.includes(matches[0]))refs.add(matches[0]);
      }
    }
  }
  return [...refs].sort();
}
function direct(g,paths,refs){
  const main=select(g,paths,'local'),extra=select(g,refs,'local');
  const nodes=new Set([...main.roots,...extra.roots]);
  for(const node of nodes)for(const [from,to] of g.edges)if(to===node)nodes.add(from);
  const forward=select(g,paths,'forward');
  const expanded=main.unknown.length>0;
  const rules=g.rules.filter(r=>r.state==='live'&&(expanded||nodes.has(r.node)||forward.ids.includes(r.id)));
  return {roots:main.roots,refs,additional:extra.roots,unbound:extra.unknown,unknown:main.unknown,expanded,ids:rules.map(r=>r.id),text:rules.map(r=>r.id+' '+r.text).join('\n')};
}
const more=[['D','mcp/tools/ArchitectureTools',[2,3,6]],['B','resources/SearchResource',[5]],['F','store/mongo/MongoSearchStore',[15]],['E','domain/VersionStamps',[14]],['J','resources/FlowResource',[19]],['J','services/MappingControllerService',[19]]]
  .map(([id,p,nums])=>({id:p,sha:cases.find(c=>c.id===id).sha,paths:[prefix+p+'.java'],key:nums.map(n=>'D'+n)}));
const results=[...cases,...more].map(({id,sha,paths,key})=>{
  const refs=receivers(sha,paths),result=direct(graph,paths,refs);
  assert.deepEqual(result,direct(guide,paths,refs));
  const missing=key.filter(k=>!result.ids.includes(k));
  console.log(id,refs.map(f=>f.split('/').pop()).join(' '),result.ids.length,missing.join(','));
  return {id,sha,paths,key,...result,missing};
});
// Expand to entire production changes. An unbound file is a reason to widen, not proof of relevance.
const head='7b95b9d0b2769ab5069978201558c32632c6dcbd';
const since=cases[4].sha;
const changes=git('log','--first-parent','--format=%H',since+'..'+head,'--',prefix).trim().split('\n').reverse().map(sha=>{
  const paths=git('diff','--name-only','--no-renames',sha+'^',sha,'--',prefix).trim().split('\n');
  const s=select(graph,paths,'safe');assert.deepEqual(s,select(guide,paths,'safe'));
  return {sha,paths,unknown:s.unknown,roots:s.roots,expanded:s.expanded,count:s.ids.length};
});
console.log('Later changes',changes.length,'expanded',changes.filter(c=>c.expanded).length,'all rules',changes.filter(c=>c.count===18).length);
for(const [name,rows] of Object.entries({source:results,changes})){
  if(process.argv.includes('--save'))save(name+'.json',rows);else assert.deepEqual(load(name),rows);
}
