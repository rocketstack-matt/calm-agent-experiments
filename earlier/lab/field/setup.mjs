import {render,parse,query} from '../hub/design.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const here=fileURLToPath(new URL('.',import.meta.url));
export const pin='25c5f14b3781e5cdb12a725b27cac5e7209d700b';
export const models=['Haiku','Sonnet','Sol'];
export const arms=['Indexed prose','Full CALM','Query CALM','Checked CALM','Checked prose','Repo only'];
export const paths=Array.from({length:arms.length*models.length},(_,i)=>({id:'t'+String(i+1).padStart(2,'0'),model:models[i%3],arm:arms[Math.floor(i/3)]}));
const tasks=[`Hub's MCP users see archived items that the REST lists already hide. Bring every existing MCP document list, version or revision list, and search into line: omit archived items by default and support optional includeArchived=true to see them. Preserve other operations and existing clients.`,
`A REST caller that opts in to archived items cannot tell them apart. Mark archived entries with archived: true on document summaries, detailed version lists and search hits across Hub. Omit the field otherwise. Keep simple version lists and the MCP text format compatible. Users have also reported that standalone pages put ID 10 before ID 9. Make numeric ordering consistent with MongoDB. Preserve the previous change, including its MCP behaviour.`];
function graph(stage){
  const nodes=[],edges=[],rules=[];
  for(const [id,text] of Object.entries({mcp:'MCP discovery tools',rest:'REST list resources',find:'Search endpoints',read:'Explicit reads and named lookups',counts:'Namespace counts',writes:'Metadata updates',guard:'Request gates',visible:'Shared list policy',metadata:'Archive state',store:'Versioned document storage',search:'Search projection',mongo:'MongoDB',nitrite:'Standalone and read-only Nitrite',github:'GitHub mode',format:'Wire representations'}))nodes.push({id,text,kind:nodes.length<6?'entry':'part'});
  for(const [a,bs] of Object.entries({mcp:'guard visible search format',rest:'guard visible format',find:'guard search format',read:'guard store',counts:'metadata',writes:'guard metadata',visible:'metadata store',metadata:'store',store:'mongo nitrite github',search:'mongo nitrite github'}))for(const b of bs.split(' '))edges.push([a,b]);
  function rule(node,text,retire=false){rules.push({id:'D'+(1+rules.length),node,text,state:retire&&stage===2?'retired':'live'})}
  rule('guard','Preserve MCP enablement, validation, permissions and readable namespace and domain filters. Keep domain controls separate from namespaces.');
  rule('visible','Use ArchivedItems for list and version visibility in both transports. Exclude archived documents and hidden versions unless explicitly included. Never fall back to hidden rows for a list.');
  rule('metadata','ResourceMetadataStore owns archivedDocumentIds and hiddenVersions. Use the stamped family, discriminator and resolved identifier of the request. A hidden parent hides every version.');
  rule('store','Keep raw document reads complete. Do not change an explicit read or internal named lookup to follow default list visibility. Preserve GitHub paths and variants.');
  rule('search','SearchStore owns inclusion before the cap. Forward both readable scopes and the inclusion flag. Do not filter the truncated page.');
  rule('mcp','Publish optional typed tool arguments. Maintain numeric convenience methods, response formatting and write stamps. Controls use the domain; ADR revisions are numeric; conventions use the convention type.');
  rule('visible','An inclusive list can skip the archive metadata lookup because every row is returned.',true);
  rule('rest','Page visible rows once. Use provider paging when possible and keep all write and restore paths usable.');
  rule('counts','Counts exclude archived items. Namespace deletion must still account for archived content.');
  rule('writes','Metadata updates never change content stamps.');
  rule('github','File-backed content has no archive and commit IDs are opaque.');
  rule('format','JSON-B governs REST. Keep the existing fields, shape and order. The MCP text formatter is separate.');
  if(stage===2){
    rule('visible','Inclusive lists now need metadata. Share the decision at the list boundary, including paged results and the hidden set for detailed versions.');
    rule('format','For an included archived entry expose only true. The flag is absent on active entries. Detailed versions keep stamps; simple versions keep scalar IDs.');
    rule('search','Both search backends project the archive state already present in the header, including ADRs. No per-result metadata lookup.');
    rule('nitrite','Compare stored numeric identifiers before paging the summary. Preserve null ordering and leave textual keys alone.');
    rule('format','Apply the summary flag to namespace documents. Keep it off the name-based mapping lists, domain control and configuration lists and MCP text. Control search hits and detailed version lists are not exceptions.');
  }
  return {nodes,edges,rules};
}
const save=(name,s)=>writeFileSync(resolve(here,name),s);
export function books(stage){
  const g=graph(stage), guide=render(g,'guide',stage).replace('Hub preview · proposed month','Hub discovery · revision'),calm=render(g,'calm',stage);
  const a=parse(guide,'guide'),b=parse(calm,'calm');assert.deepEqual(a,g);assert.deepEqual(a,b);
  for(const {id} of g.nodes)assert.equal(query(a,[id]),query(b,[id]));
  return {guide,calm,a,b};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [root,rev,...only]=process.argv.slice(2),stage=Number(rev);
  assert([1,2].includes(stage));const {guide,calm,a,b}=books(stage);
  save(`r${stage}.md`,guide);save(`r${stage}.architecture.json`,calm);
  for(const {id,arm} of paths){
    if(only.length&&!only.includes(id))continue;
    const dir=resolve(root,id,'sandbox');mkdirSync(dir,{recursive:true});
    const put=(name,text)=>writeFileSync(resolve(dir,name),text);
    const graph=arm==='Checked prose'?a:b;
    let direction;
    if(arm==='Repo only')direction='Use the existing repository as your guide.';
    else if(arm===arms[0]||arm===arms[1]){
      const file=arm===arms[0]?'direction.md':'direction.json';put(file,arm===arms[0]?guide:calm);
      direction=`Read the standing architecture in sandbox/${file} before editing.`;
    }else{
      const keys=stage===1?['mcp']:['rest','find'];
      put('direction.txt',query(graph,keys)+'\n');
      put('query.mjs',`import {appendFileSync} from 'node:fs';\nconst answers=${JSON.stringify(Object.fromEntries(graph.nodes.map(({id})=>[id,query(graph,[id])]))) };\nfor(const k of process.argv.slice(2)){console.log(answers[k]??'Unknown entry');appendFileSync('sandbox/queries-${stage}.txt',k+'\\n')}\n`);
      direction=`Read sandbox/direction.txt, the standing architecture selected from ${keys.join(' and ')}, before editing. Query other entry points with node sandbox/query.mjs NAME ... (${graph.nodes.map(n=>n.id).join(', ')}).`;
      if(arm.startsWith('Checked')){
        put('check.mjs',readFileSync(resolve(here,stage===1?'check-r1.mjs':'check.mjs')));
        direction+=` After implementing, run node sandbox/check.mjs ${stage} for architectural feedback. Fix any real issues and rerun it.`;
      }
    }
    const brief=`${tasks[stage-1]}\n\n${direction}\n\nYou have the entire repository. Choose the design, files and tests. Follow the local guides, add regression tests and update relevant documentation. Run bash sandbox/test.sh from this checkout root; you can also pass a quoted Surefire test selector. It uses Java 21, the cached Maven build and an isolated test port. Test output is in sandbox/tests.log. Do not start services or use the network. Leave all source changes in the working tree. Do not commit or push.\n`;
    put('brief.md',brief);save(`${id}-r${stage}.txt`,brief);
    put('test.sh',`set -eu\nexport JAVA_HOME=\${FIELD_JDK:-$(realpath ../../infer/jdk)}\nexport PATH="$JAVA_HOME/bin:$PATH" JAVA_TOOL_OPTIONS='-XX:ActiveProcessorCount=2 -Xmx1024m'\nrc=0\n./mvnw -o -B -pl calm-hub -am -Pserver-only -Dquarkus.http.test-port=${18300+Number(id.slice(1))} -Dquarkus.http.test-ssl-port=0 -Dsurefire.failIfNoSpecifiedTests=false "-Dtest=\${1:-Test*ToolsShould,TestArchivedItemsShould,TestNitriteVersionDocumentStoreShould,Test*SearchStoreShould,TestWriteStampEndpointsShould}" test >sandbox/tests.log 2>&1 || rc=$?\ngrep -E 'ERROR|Tests run:|BUILD ' sandbox/tests.log | tail -45 || tail -12 sandbox/tests.log\nexit "$rc"\n`);
  }
}
