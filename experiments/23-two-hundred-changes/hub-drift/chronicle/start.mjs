import fs from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const dir=join(import.meta.dirname,'start');
const revision='8394ce9158b94e87e80d9cdd61924dd6da892237';
const get=path=>execFileSync('git',['show',`${revision}:${path}`],{encoding:'utf8'});
const r='calm-hub/src/main/';
assert.equal(get(r+'resources/META-INF/calm-schemas/versions.txt').trim(),'1.0\n1.1\n1.2');
assert.match(get(r+'java/org/finos/calm/services/ArchitectureTimelineService.java'),/1\.2\/meta\/calm-timeline.json/);
assert.match(get(r+'java/org/finos/calm/store/github/registry/CalmContentDetector.java'),/"standards", "building-blocks"/);
assert.match(get('calm-hub/decisions/README.md'),/Decorator still deferred/);
assert.match(get('calm-hub/PERMISSIONS.md'),/every ancestor level/i);
assert.equal(JSON.parse(get('package.json')).engines.node,'>=26.0.0');
assert.match(get('calm-hub/pom.xml'),/compiler.release>21</);

// Only the initial records share source text. No later record is constructed from the answer key.
const nodes=[
  ['browser','Hub web app','webclient','The Hub web app shows diagrams. Saved node positions use an internal Hub format, outside the CALM specification.'],
  ['server','Hub','service','Hub runs on Quarkus. Its Java build targets 21 and the project needs Node 26.0.0 or newer.'],
  ['mcp','MCP tools','service','The MCP tools are experimental. Their HTTP endpoint is POST /mcp, off unless the operator enables it.'],
  ['permissions','Permissions','service','Permissions distinguish namespaces from flat control domains. The usual deployment requires authentication.'],
  ['storage','Store interfaces','service','Store interfaces let Hub choose a backend at runtime.'],
  ['mongo','MongoDB','database','MongoDB is the default.'],
  ['local','Nitrite','database','Standalone uses an embedded Nitrite database. The read-only distribution opens a preloaded one without writes.'],
  ['repos','GitHub registry','database','The GitHub registry rebuilds from clones on sync. Each namespace maps to a repository and branch. Versions are commit hashes, never latest. It treats standards/ and building-blocks/ as standards.'],
  ['schemas','Schema packages','system','The npm packages supply releases 1.0, 1.1 and 1.2.']
];
const edges=[
  ['browser','server','The web app uses Hub’s REST API.'],
  ['server','permissions','Hub checks resource permissions on REST requests.'],
  ['server','storage','Hub reads and writes through the stores.'],
  ['mcp','storage','The tools also use the stores. MCP requests do not pass through the REST filters.'],
  ['permissions','storage','The permission checker uses stored grants.'],
  ['storage','mongo','In that mode the stores need an external database.'],
  ['storage','local','The same store interfaces work without a database server.'],
  ['storage','repos','GitHub mode reads the registry without a database. Unsupported writes return 501.'],
  ['server','schemas','The Hub build bundles the released schemas with a hand-maintained file index. Generated architecture timelines refer to CALM 1.2.']
];
const decisions=[
  ['read','permissions','For a namespace read, check every level including the namespace. A write or admin grant at any ancestor or the namespace itself covers that action. Write includes read. Admin includes both. A deployment can bypass namespace read checks by enabling public read.'],
  ['grants','permissions','Ordinary namespace creation gives everyone read access there. A named user or the wildcard can receive read or write, but only a named user can be an admin. Global admins bypass the checks. Deleting content requires global admin.'],
  ['audit','server','The REST audit filter records successful and unauthorised or forbidden POST, PUT and DELETE requests after routing. Database audit entries are append-only. No REST endpoint exposes the log.'],
  ['versions','storage','Both databases now use shared helpers to separate headers from versions for architectures, patterns, flows, standards, interfaces, timelines and decision records. Store semantic versions with dots. Decision revisions stay numeric and their titles are on the headers.'],
  ['controls','storage','Control requirements and configurations now use two such helpers. That closes the deferral for controls only. Decorators still share a namespace document and updates overwrite in place. The team agreed to defer the redesign of decorator storage.'],
  ['implements','server','To find implementations of a pattern, Hub checks each readable architecture’s $schema when queried. Compare the path to that pattern version, ignoring host and normalising version spellings. A missing pattern version gives 404. Do not infer a match from similar shapes.']
];
const architecture={
  $schema:'https://calm.finos.org/release/1.2/meta/calm.json',
  metadata:{revision,decisions:Object.fromEntries(decisions.map(([id,node,text])=>[id,{node,text}]))},
  nodes:nodes.map(([id,name,type,description])=>({'unique-id':id,'node-type':type,name,description})),
  relationships:edges.map(([source,destination,description])=>({'unique-id':`${source}-to-${destination}`,description,'relationship-type':{connects:{source:{node:source},destination:{node:destination}}}}))
};
const heading=`# Hub before the next release\n\n22 October 2026, before the first integration. Source: ${revision}.`;
const index=[heading,...nodes.map(([id,name,,text])=>[
  `## ${name} (${id})`,text,
  ...edges.filter(([source])=>source===id).map(([,target,description])=>`- ${id} → ${target}: ${description}`),
  ...decisions.filter(([,owner])=>owner===id).map(([key,,description])=>`- ${key}: ${description}`)
].join('\n\n'))].join('\n\n')+'\n';
const n=nodes.map(row=>row[3]),e=edges.map(row=>row[2]),d=decisions.map(row=>row[2]);
const notes=[heading,[n[1],n[0],e[0],e[1],d[2]],[n[2],e[3]],[n[3],e[4],d[0]],[d[1]],
  [e[2],n[4],n[5],e[5],n[6],e[6]],[n[7],e[7]],[d[3],d[4]],[n[8],e[8],d[5]]
].map(row=>typeof row==='string'?row:row.join(' ')).join('\n\n')+'\n';
assert(!/^(?:\||\d+\.|[-*] |##)|→/m.test(notes));
for(const text of [...n,...e,...d]) for(const view of [notes,index,JSON.stringify(architecture)])assert.equal(view.split(text).length,2,text);
const views={'dated.md':notes,'index.md':index,'hub.architecture.json':JSON.stringify(architecture,null,2)+'\n'};
fs.mkdirSync(dir,{recursive:true});
for(const [name,text] of Object.entries(views)){
  const path=join(dir,name);
  if(process.argv.includes('--create'))fs.writeFileSync(path,text,{flag:'wx'});
  assert.equal(fs.readFileSync(path,'utf8'),text);
  console.log(name,Buffer.byteLength(text),'bytes');
}
