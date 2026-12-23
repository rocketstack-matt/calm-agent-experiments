import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {read,save,parse} from './design.mjs';
export const load=name=>JSON.parse(read(name+'.json'));
const cases=load('cases');
const d19='For latest reads and generated timelines, skip archived versions unless explicitly included. If none are visible, use the full history. This fallback never applies to ordinary lists.';
const doc=load('proposal.architecture');
doc.nodes.find(n=>n['unique-id']==='read').controls={'decision-d19':{description:d19,requirements:[{'requirement-url':'https://calm.finos.org/release/1.4/meta/control-requirement.json',config:{'control-id':'D19',name:'D19',description:d19,state:'live'}}]}};
doc.metadata={status:'proposed',revision:5};
const calm=JSON.stringify(doc,null,2)+'\n';
const guide=read('proposal.md').replace('revision 4','revision 5').replace('\n\n## Checks',`\n- D19 [live] read: ${d19}\n\n## Checks`);
export const graph=parse(calm,'calm');
assert.deepEqual(graph,parse(guide,'guide'));
const prose=graph.rules.map(r=>`${r.id} [${r.state}] ${r.text}`).join('\n\n');
const init=process.argv.includes('--init');
for(const [name,content] of Object.entries({'hub.architecture.json':calm,'hub.md':guide,'notes.md':prose+'\n'})){
  if(init)save(name,content);else assert.equal(read(name),content);
}
// The mapping is project-specific. It records code ownership, never a target decision ID.
const bindings={
  mcp:'mcp/tools/(?:\\w+Tools|McpResponseFormatter)',
  rest:'resources/(?:Architecture|Pattern|Control|Standard|Document|Timeline|Interface|Adr|Convention|Flow|MappingController)Resource',
  find:'resources/SearchResource',read:'services/(?:ArchitectureTimeline|MappingController)Service',
  counts:'services/(?:Counts|NamespaceContent)Service',writes:'resources/MetadataResponses',
  guard:'security/\\w+|mcp/tools/McpValidationHelper',visible:'resources/ArchivedItems',
  metadata:'store/(?:\\w+/)?\\w*ResourceMetadataStore',store:'store/(?:PageRequest|\\w+Store|util/\\w+VersionDocumentStore)',
  search:'store/(?:\\w+/)?\\w*SearchStore',mongo:'store/(?:mongo/\\w+|util/Mongo\\w+)',
  nitrite:'store/(?:nitrite/\\w+|util/Nitrite\\w+)',github:'store/github/\\w+',
  format:'resources/WriteStampResponses|domain/(?:VersionStamps|\\w+/\\w*(?:Summary|Detail|SearchResult))'
};
export const ids=graph.rules.filter(r=>r.state==='live').map(r=>r.id);
export function select(g,paths,mode){
  const roots=new Set(),unknown=[];
  for(const path of paths){
    const names=g.nodes.filter(n=>new RegExp('^calm-hub/src/main/java/org/finos/calm/(?:'+bindings[n.id]+')\\.java$').test(path));
    if(!names.length)unknown.push(path);
    for(const n of names)roots.add(n.id);
  }
  const seen=new Set(roots);
  if(['callers','safe'].includes(mode))for(const id of seen)for(const [from,to] of g.edges)if(to===id)seen.add(from);
  if(mode!=='local')for(const id of seen)for(const [from,to] of g.edges)if(from===id)seen.add(to);
  const expanded=mode==='safe'&&unknown.length>0;
  const rules=g.rules.filter(r=>r.state==='live'&&(seen.has(r.node)||expanded||mode==='all'));
  return {roots:[...roots],unknown,expanded,ids:rules.map(r=>r.id),text:rules.map(r=>r.id+' '+r.text).join('\n')};
}
export const modes=['local','forward','callers','safe','all'];
export function run(){
  const routes=cases.map(c=>Object.fromEntries(modes.map(mode=>{
    const route=select(graph,c.paths,mode);
    assert.deepEqual(route,select(parse(guide,'guide'),c.paths,mode));
    return [mode,route];
  })));
  assert.deepEqual(routes[0],routes[9]);
  if(init)save('routes.json',routes);else assert.deepEqual(routes,load('routes'));
  return routes;
}
export const models=['anthropic/claude-haiku-5-5','anthropic/claude-sonnet-5-6','openai/gpt-6.2-sol'];
export const forms={paths:prose,notes:prose,index:guide.trim(),calm:JSON.stringify(doc)};
const brief=`Which standing decisions should a reviewer check for each separate change below? Use the supplied record. Pick up to four live IDs per change, most important first. Consider effects beyond the edited file. Return an empty array if none apply. Return only a JSON array of arrays of IDs, in input order.`;
// One path-only prediction is shared by both edits to the same file.
export function requests(){
  const entries=[];
  for(const [form,record] of Object.entries(forms)){
    const batches=[['A','F','K'],['I','B','G'],['L','E','D'],['M','H','C','J']];
    for(const [i,batch] of batches.entries()){
      const keys=batch.filter(k=>form!=='paths'||k!=='J');
      const inputs=keys.map((k,j)=>{
        const c=cases.find(c=>c.id===k);
        return `Change ${j+1}\n`+(form==='paths'?c.paths.join('\n'):c.patch.trim());
      });
      const prompt=[brief,record,...inputs].join('\n\n');
      for(const [m,model] of models.entries())entries.push({id:`blind-${form}-${i}-${m}`,keys,form,m,request:{model,prompt,maxTokens:2500}});
    }
  }
  return entries;
}
export function wave(entries,file){
  const dir='.amp/in/orb-backup/waves/';
  if(process.argv.includes('--queue')){
    const missing=entries.filter(e=>!existsSync(dir+e.id+'.json'));
    writeFileSync(dir+'queue.json',JSON.stringify(missing));console.log('Queued',missing.length);return;
  }
  const capture=process.argv.includes('--capture');
  const saved=capture?{}:load(file);
  for(const {id,request} of entries){
    if(capture)saved[id]=JSON.parse(readFileSync(dir+id+'.json'));
    assert.deepEqual(saved[id].request,request);
  }
  if(capture)save(file+'.json',saved);
  return saved;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const routes=run();
  for(const [i,c] of cases.entries())console.log(c.id,c.title,c.key.join(','),routes[i].local.roots.join(','),...modes.map(mode=>c.key.filter(k=>!routes[i][mode].ids.includes(k)).join(',')||'✓'));
  const hash=createHash('sha256').update(JSON.stringify([cases,routes,requests()])).digest('hex');
  console.log(hash);if(init)save('frozen.sha256',hash+'\n');else assert.equal(hash,read('frozen.sha256').trim());
  if(!init)wave(requests(),'answers');
}
