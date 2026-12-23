// Advisory source scan. An alternate implementation can be correct without matching a hint.
import {readFileSync,appendFileSync,existsSync} from 'node:fs';
const stage=Number(process.argv[2]);
const problems=[];
function get(path){
  const f=`calm-hub/src/main/java/org/finos/calm/${path}.java`;
  return existsSync(f)?readFileSync(f,'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,''):'';
}
function expect(ok,message){if(!ok)problems.push(message)}
for(const family of ['Architecture','Pattern','Standard','Interface','Timeline','Adr','Control','Convention','Search']){
  const file=get('mcp/tools/'+family+'Tools');
  const methods=family==='Search'?['searchHub']:[`list${family}s`,`list${family}${family==='Adr'?'Revisions':'Versions'}`];
  for(const name of methods){
    const sig=file.match(new RegExp(`public\\s+ToolResponse\\s+${name}\\s*\\(([^{}]*?)\\)\\s*\\{`))?.[1]??'';
    expect(/@ToolArg\([^)]*required\s*=\s*false[^)]*\)\s*(?:final\s+)?[Bb]oolean\s+includeArchived/.test(sig),`D6: verify ${name} publishes optional boolean includeArchived.`);
  }
  if(family!=='Search'){
    expect(file.includes('ArchivedItems')&&file.includes('hiddenVersions')&&file.includes('archivedDocumentIds'),`D2–3: trace ${family} through shared document and version policy, including any delegation.`);
  }else expect(/\.search\([^;]+includeArchived/s.test(file),'D5: verify SearchStore gets inclusion and both scopes.');
}
if(stage===2){
  for(const file of ['namespaces/NamespaceResourceSummary','interfaces/NamespaceInterfaceSummary','timeline/NamespaceTimelineSummary','adr/NamespaceAdrSummary','VersionStamps','search/SearchResult']){
    expect(/archiv/i.test(get('domain/'+file)),`D14: check the wire projection for ${file} when including archived rows. Check delegated projections too.`);
  }
  for(const file of ['controls/ControlDetail','controls/ControlConfigDetail','ResourceMappingView']){
    expect(!/archiv/i.test(get('domain/'+file)),`D17: keep the archive flag off the ${file} list.`);
  }
  for(const mode of ['mongo/Mongo','nitrite/Nitrite']){
    const source=get('store/'+mode+'SearchStore');
    expect((source.match(/new SearchResult\([^;]*archiv/gi)??[]).length>=2,`D15: check both ADRs and ordinary search hits in ${mode}.`);
  }
  expect(!/Comparator\.comparing\(NamespaceResourceSummary::getId/.test(get('store/util/NitriteVersionDocumentStore')),'D16: check for string sorting before paging.');
}
const report={stage,problems};
console.log(problems.join('\n')||'No source warnings. Check behaviour separately.');
if(existsSync('sandbox'))appendFileSync(`sandbox/audit-${stage}.jsonl`,JSON.stringify(report)+'\n');
