import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
export const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
export const save=(file,data)=>writeFileSync(new URL(file,import.meta.url),typeof data==='string'?data:JSON.stringify(data,null,2)+'\n');
export const fmt=(m,f)=>`m${m}.${f==='calm'?'architecture.json':'md'}`;
export const pins=['b70ce4bd5681d42cc04d4585f9488ada1fd5d86d','12d88399601f8016bf2d5d56c5f15464237b486f','04356c23dccd20c469cad7559a4c0801c39d457a','04356c23dccd20c469cad7559a4c0801c39d457a','812cc00f70021ae6c60fdfbfaa366626fd4c2a5f','f5b26256d1b44e2ab3a62570b623b29086ddfc88'];
const meta='https://calm.finos.org/release/1.4/meta/';
function design(m){
  const nodes=[],edges=[],rules=[];
  function n(id,text,kind='part'){nodes.push({id,kind,text})}
  function e(from,...ids){for(const to of ids)edges.push([from,to])}
  function r(id,node,text,until=7){rules.push({id,node,state:m<until?'live':'retired',text})}
  n('detail','Document by id','entry');n('timeline','Implied history','entry');n('rest','Extension REST','entry');n('cli','Extension CLI','entry');n('tool','Extension MCP','entry');
  n('select','Present state');n('release','ResourceVersion');n('store','Ordered history');n('forward','Extension command bridge');n('proxy','ExtensionProxyService');n('backend','Operator service');n('audit','Audit record');
  e('detail','select');e('timeline','select');e('select','release');e('release','store');e('cli','rest');e('rest','proxy');e('tool','forward',m<5?'select':'outbound');e('forward','proxy');e('proxy','backend','audit');
  r('D1','store','Keep store order, including opaque commit IDs. Empty history has no version.');
  r('D2','release','Use ResourceVersion.latestRelease: last release, else last draft.');
  r('D3','select','Present state and every implicit extension preview use the complete ordered history.',3);
  r('D4','forward','All preview commands, including future ones, invoke forward with the original principal and chosen version. Only forward calls the proxy in the preview module. No version means no send.');
  r('D5','proxy','Pass the principal and the unmodified request to proxy.call. The proxy owns scope, read-only mode, limits and audit.');
  r('D6','tool','Only MCP observes enabled. An off switch returns no result. Interactive calls use caller.');
  r('D7','audit','Keep command and outcome. Never record document content.');
  r('D8','rest','The REST resource owns HTTP response headers. CLI does not reproduce that mapping.');
  if(m>=2){
    n('picker','Interactive revision chooser','entry');n('supply','Chooser provider');n('window','PageRequest');n('catalog','Catalogue','entry');n('summary','Summary projection');
    e('picker','supply');e('supply','store');e(m<6?'supply':'picker','window');e('catalog','summary');e('summary','store','window');
    r('D9','window','Apply PageRequest exactly once. Offsets count eligible rows. An offset without a limit is valid.');
    r('D10','supply','Provider owns paging in store order. The presenter returns those rows unchanged.',6);
    r('D11','summary','Catalogue has its own paging on the summary projection. Do not apply chooser rules to it.');
    r('D12','forward','A deferred command uses its recorded owner, never the current caller. No owner means no send. For deferred commands a non-null requested version is a deliberate pin and wins over any default.');
  }
  if(m>=3){
    n('archive','Archive metadata');n('visible','List visibility');n('counts','Namespace totals','entry');n('lookup','Exact version lookup','entry');
    e('select','archive');e('visible','archive','store');e('supply','visible');e('summary','archive');e('counts','summary');e('lookup','store');
    r('D13','select','By-id present state uses CurrentVersions.of before release selection. Ignore include. When all are hidden, fall back to all.');
    r('D14','tool','Implicit previews from any command use select(), just like a detail read.',5);
    r('D15','visible','Chooser lists use ArchivedItems.visibleVersions. Include hidden rows only on explicit include. Never fall back to hidden rows.',6);
    r('D16','lookup','Explicit version reads by ID include even hidden revisions.');
    r('D17','counts','Namespace totals omit archived documents, regardless of chooser flags.');
  }
  if(m>=4){
    n('reports','Reports','entry');n('export','Report assembler');n('search','Search','entry');
    e('reports','export');e('export','summary');e('search','visible','window');
    r('D18','export','Reports read all summary pages and show a total, never partial success.');
    r('D19','search','Search keeps oldest-first order and can opt into archives. A chooser is not a search.');
  }
  if(m>=5){
    n('nightly','Deferred extension job','entry');n('card','Live extension card','entry');n('outbound','Extension body version');n('panel','Inspector','entry');
    e('nightly','forward','outbound','lookup');e('card','outbound','forward');e('outbound','release','archive');e('panel','card');
    r('D20','outbound','Replace the implicit preview default for all extension dispatches. Share outbound(): always exclude hidden versions even with include. Use release selection on what remains. No visible row means no dispatch. Do not change by-id reads or explicit pins.');
    r('D21','card','Cards use caller, ignore MCP enablement and do not accept pins.');
    r('D22','nightly','Deferred previews still honour explicit pins including archived versions.');
  }
  if(m>=6){
    n('stream','Report stream','entry');e('stream','export');
    r('D23','visible','The chooser now feeds extension actions. Always exclude hidden versions, even on include. Drafts remain eligible.');
    r('D24','supply','Supply all eligible rows in original order, regardless of page.');
    r('D25','picker','Presentation owns paging. Reverse eligible rows first, then apply PageRequest. Actions on a displayed row use its exact version, through forward as caller.');
    r('D26','stream','Report streams keep their existing order.');
  }
  return {nodes,edges,rules};
}
export {render,parse};
function render(g,f,m){
  if(f==='guide')return `# Hub preview · proposed month ${m}\n\n## Index\n\n`+g.nodes.map(n=>`- ${n.id} [${n.kind}]: ${n.text}`).join('\n')+`\n\n## Dependencies\n\n| Reader | Uses |\n| --- | --- |\n`+g.edges.map(([a,b])=>`| ${a} | ${b} |`).join('\n')+'\n\n## Decisions\n\n'+g.rules.map(r=>`- ${r.id} [${r.state}] ${r.node}: ${r.text}`).join('\n')+'\n';
  const nodes=g.nodes.map(({id,kind,text})=>{
    const controls=Object.fromEntries(g.rules.filter(r=>r.node===id).map(r=>['decision-'+r.id.toLowerCase(),{description:r.text,requirements:[{'requirement-url':meta+'control-requirement.json',config:{'control-id':r.id,name:r.id,description:r.text,state:r.state}}]}]));
    return {'unique-id':id,'node-type':'service',name:text,description:text,metadata:{kind},...(Object.keys(controls).length?{controls}:{})};
  });
  const relationships=g.edges.map(([from,to])=>({'unique-id':from+'-uses-'+to,description:`${from} uses ${to}`,'relationship-type':{connects:{source:{node:from},destination:{node:to}}}}));
  return JSON.stringify({$schema:meta+'calm.json',metadata:{month:m,status:'proposed'},nodes,relationships},null,2)+'\n';
}
function parse(text,f){
  const nodes=[],edges=[],rules=[];
  if(f==='guide'){
    for(const [,id,kind,label] of text.matchAll(/^- (\w+) \[(entry|part)\]: (.+)$/gm))nodes.push({id,kind,text:label});
    for(const [,a,b] of text.matchAll(/^\| (\w+) \| (\w+) \|$/gm))if(a!=='Reader')edges.push([a,b]);
    for(const [,id,state,node,label] of text.matchAll(/^- (D\d+) \[(live|retired)\] (\w+): (.+)$/gm))rules.push({id,state,node,text:label});
  }else{
    const doc=JSON.parse(text);
    for(const n of doc.nodes){
      const node=n['unique-id'];nodes.push({id:node,kind:n.metadata.kind,text:n.name});
      for(const control of Object.values(n.controls??{})){
        const c=control.requirements[0].config;
        rules.push({id:c['control-id'],state:c.state,node,text:c.description});
      }
    }
    rules.sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)));
    for(const r of doc.relationships){const c=r['relationship-type'].connects;edges.push([c.source.node,c.destination.node])}
  }
  return {nodes,edges,rules};
}
export function load(m,f){
  const raw=read(fmt(m,f)),g=parse(raw,f);
  assert.deepEqual(g,design(m));
  return {g,raw:f==='guide'?raw:JSON.stringify(JSON.parse(raw))};
}
function closure(g,start,reverse){
  const ids=new Set([start]);
  for(const key of ids)for(const edge of g.edges)if(edge[+reverse]===key)ids.add(edge[1-reverse]);
  return [...ids].sort();
}
export function query(g,keys){
  const found=new Set(),responses=[];
  for(const key of keys){
    if(!g.nodes.some(n=>n.id===key)){responses.push(`${key}: unknown`);continue}
    const uses=closure(g,key,false),upstream=closure(g,key,true);
    for(const node of uses)found.add(node);
    responses.push(`${key}: entry points depending on it: ${g.nodes.filter(n=>n.kind==='entry'&&n.id!==key&&upstream.includes(n.id)).map(n=>n.id).sort().join(', ')||'none'}`);
  }
  for(const [a,b] of g.edges)if(found.has(a))responses.push(`${a} uses ${b}`);
  for(const r of g.rules)if(r.state==='live'&&found.has(r.node))responses.push(`${r.id} ${r.node}: ${r.text}`);
  return responses.join('\n')||'No matching nodes';
}
if(process.argv.includes('--books'))for(let m=1;m<=6;m++){
  const g=design(m);
  for(const f of ['calm','guide']){save(fmt(m,f),render(g,f,m));load(m,f)}
  console.log(m,g.nodes.length,g.edges.length,g.rules.length);
}
