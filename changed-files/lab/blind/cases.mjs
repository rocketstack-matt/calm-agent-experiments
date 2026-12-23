import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {read,save} from './design.mjs';
export const folder='calm-hub/src/main/java/org/finos/calm/';
const commits={
  3937:'8eac6df485ec1e52950105e88278c62b9edd4dcf',3942:'dbcd9d1ebdedab43e26c89977cc02565fbb052d8',
  3945:'9f50e0fbd92532780dd593179dae2d378470b403',3957:'5d48f10049f9ea59766d2055c34c142219f5c580',
  3961:'04356c23dccd20c469cad7559a4c0801c39d457a',4140:'f5b26256d1b44e2ab3a62570b623b29086ddfc88',
  starter:'5d9bc3a3caf0b154be8705d9f9fa82da3eddf393'
};
// Minimum witnesses, not exhaustive lists of defensible review comments.
const sets=[
  [3937,'resources/ArchitectureResource',[2,8],'Lists','The endpoint filters archived entries and must page the visible results only once.','resources/TestArchitectureResourceShould'],
  [3942,'services/CountsService',[9],'Counts','The displayed count excludes archived documents. Deletion still treats them as content.','services/TestCountsServiceShould'],
  [3945,'mcp/tools/SearchTools',[5,6],'Tool search','An optional argument must reach search with both readable scopes, before the limit.','mcp/tools/TestSearchToolsShould'],
  [3945,'mcp/tools/ControlTools',[2,3,6],'Tool lists','Filter lists by default. Resolve the control family and domain. Keep optional arguments and numeric convenience calls.','mcp/tools/TestControlToolsShould'],
  [3957,'resources/WriteStampResponses',[13,14],'Version detail','The shared hidden set drives detailed markers. Keep version stamps and scalar history.','resources/TestWriteStampEndpointsShould'],
  [3957,'store/nitrite/NitriteSearchStore',[15],'Search hits','Search projects the header state, including ADRs. No extra per-hit query.','integration:NitriteArchivedSearchIntegration'],
  [3957,'store/util/NitriteVersionDocumentStore',[16],'Numeric order','Stored numeric keys must sort as numbers before paging, even though summary IDs are text.','store/util/TestNitriteVersionDocumentStoreShould'],
  [3957,'resources/ArchivedItems',[13,18],'Shared helper','Fetch metadata on inclusion. Existing paged and unpaged summary calls must both mark the row without opt-in. D18 is a proposed compatibility test.','resources/TestArchivedItemsShould'],
  [3957,'domain/Archivable domain/namespaces/NamespaceResourceSummary',[14,17],'Summary type','Opt namespace summaries into a true-only field. The type boundary must preserve the exceptions for controls and other lists.','integration:NitriteArchivedListsIntegration'],
  [3961,'resources/ArchitectureResource',[19],'Timeline','The same resource file now changes the timeline. With no visible version, use all versions. This is not list behaviour.','services/TestArchitectureTimelineServiceShould'],
  [3961,'domain/metadata/CurrentVersions',[19],'New helper','This new file implements the all-hidden exception for present state, not the list policy.','domain/metadata/TestCurrentVersionsShould'],
  [4140,'store/github/GitHubArchitectureStore store/github/GitHubPatternStore',[8],'GitHub paging','Page once at the provider. An upstream caller owns this decision.','store/github/TestGitHubArchitectureStoreShould'],
  ['starter','services/StarterArchitectureService',[],'Unrelated change','The starter diagram places a protocol on an interface. No discovery rule governs that edit.','services/TestStarterArchitectureServiceShould']
];
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'});
const cases=sets.map(([pr,names,key,title,why,test],i)=>{
  const paths=names.split(' ').map(n=>folder+n+'.java'),sha=commits[pr];
  const patch=git('diff','--no-color','--no-ext-diff','--no-renames','--abbrev=9',sha+'^',sha,'--',...paths);
  assert.equal(patch.match(/^diff --git/gm)?.length,paths.length);
  const witness='calm-hub/src/'+(test.startsWith('integration:')?'integration-test/java/integration/'+test.split(':')[1]:'test/java/org/finos/calm/'+test)+'.java';
  git('cat-file','-e',sha+':'+witness);
  return {id:String.fromCharCode(65+i),sha,pr,paths,title,why,witness,key:key.map(k=>'D'+k),patch};
});
if(process.argv.includes('--save'))save('cases.json',cases);else assert.deepEqual(cases,JSON.parse(read('cases.json')));
console.log('Verified',cases.length,'file groups against Git.');
