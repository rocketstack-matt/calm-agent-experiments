import {load,query} from './design.mjs';
import assert from 'node:assert/strict';
export const models={haiku:'anthropic/claude-haiku-5-5',sonnet:'anthropic/claude-sonnet-5-5',sol:'openai/gpt-6.2-sol'};
export const arms=['guide','calm','lookup','checked','twin'];
export const tracks=[];
for(let rep=1;rep<=3;rep++)for(const model of Object.keys(models))for(const arm of arms)tracks.push({rep,model,arm});
export const initial={select:'ResourceVersion.latestRelease(versions)'};
export const jobs=[
  [[['forward','tool'],'Add an MCP command that previews the current document with an extension. Implement the reusable dispatch bridge and the MCP handler.','audit','cli rest tool']],
  [[['supply'],'Build the provider half of a paged version chooser. The presenter is being built separately.','store','catalog detail picker timeline tool'],
   [['picker'],'Build the presentation half of a paged version chooser. rows comes from a provider being built separately.','window','catalog picker']],
  [[['select','supply','picker'],'Roll out archiving. Update the current document read and the paged chooser to respect the new defaults. Keep existing previews working.','archive','catalog counts detail picker timeline tool']],
  [[['nightly'],'Add a nightly extension preview for saved subscriptions. Some subscriptions name a revision, others follow the current document. The timer runs separately from interactive requests.','audit','cli rest tool']],
  [[['outbound','card','tool','nightly'],'Add a live preview card and migrate every implicit preview to the new extension body policy. Preserve saved pins and the details page.','release','card detail nightly panel timeline tool']],
  [[['supply'],'Migrate the provider half of the chooser for newest-first browsing and extension actions. Another team owns the presentation change.','archive','card catalog counts detail nightly panel picker reports search stream timeline tool'],
   [['picker','tile'],'Migrate the presentation half of the chooser for newest-first browsing. Add an extension action on the first displayed row. Another team is changing the provider in parallel.','window','catalog counts picker reports search stream']]
];
export const signatures={select:'String select()',forward:'String forward(String actor, String version)',tool:'String tool()',supply:'List<String> supply()',picker:'List<String> picker(List<String> rows)',nightly:'String nightly()',outbound:'String outbound()',card:'String card()',tile:'String tile()'};
export const fields=m=>[...new Set(['select',...jobs.slice(0,m).flatMap(teams=>teams.flatMap(t=>t[0]))])];
export const oracle=m=>({select:m<3?initial.select:'ResourceVersion.latestRelease(CurrentVersions.of(versions,hidden))',forward:'version == null ? null : proxy.call(actor, request(version))',tool:`enabled ? forward(caller, ${m<5?'select':'outbound'}()) : null`,supply:m<3?'page.apply(versions)':m<6?'page.apply(ArchivedItems.visibleVersions(versions,include,() -> hidden))':'ArchivedItems.visibleVersions(versions,false,() -> hidden)',picker:m<6?'rows':'page.apply(rows.reversed())',nightly:`owner == null ? null : forward(owner,requested == null ? ${m<5?'select':'outbound'}() : requested)`,outbound:'ResourceVersion.latestRelease(ArchivedItems.visibleVersions(versions,false,() -> hidden))',card:'forward(caller,outbound())',tile:'picker(supply()).isEmpty() ? null : forward(caller,picker(supply()).getFirst())'});
const environment=m=>`Java 21 preview module. Fields: List<String> versions (store order, non-null); String caller; boolean enabled (MCP).${m>=2?' PageRequest page.':''}${m>=3?' Set<String> hidden; boolean include.':''}${m>=4?' String owner, requested (both nullable, set only for subscriptions; a specified version exists).':''}
Available: ResourceVersion.latestRelease(list).${m>=2?' page.apply(list) returns a List; rows is the parameter of picker only.':''}${m>=3?' CurrentVersions.of(list, hidden); ArchivedItems.visibleVersions(list, boolean, () -> hidden).':''} request(String version) makes an ExtensionProxyRequest. Both proxy.call(String principal, ExtensionProxyRequest req) and the legacy transport legacy.call with the same signature return the preview String. Return null for no result. ${m>=6?'tile() gets its rows from picker(supply()).':''}`;
const impactText=target=>`Which published entry IDs depend on ${target}, directly or transitively? Follow reader to dependency. Count only nodes marked entry in this month's published graph, not new code.`;
const direction=(g,task)=>`Hub preview change: ${task[1]}\n${impactText(task[2])}\nIndex: ${g.nodes.map(n=>n.id+'='+n.text+(n.kind==='entry'?' [entry]':'')).join('; ')}.`;
export function packet(m,arm,state,job,answer){
  const fmt=['twin','guide'].includes(arm)?'guide':'calm';
  const {raw,g}=load(m,fmt);
  const [methods,brief,target,expected]=job;
  const impact=query(g,[target]).split('\n')[0].split(': ').at(-1).replaceAll(', ',' ');
  assert.equal(impact,expected);
  const tool=!['guide','calm'].includes(arm);
  const plan=tool?`Only select query keys. Do not implement the change or answer the impact question yet. A separate service will run the query. Choose up to four node IDs from the index. Each returns the live decisions on that node and all downstream dependencies, plus the complete list of entry IDs depending on that node. For a new component, use existing roles.\n${direction(g,job)}\nReturn only the space-separated IDs to query.`:null;
  if(tool&&answer==null)return {plan};
  const keys=tool&&/^[a-z]+(?:\s+[a-z]+){0,3}$/.test(answer.trim())?[...new Set(answer.trim().split(/\s+/))]:[];
  const rules=tool?`Graph query ${keys.join(' ')}:\n${query(g,keys)}`:raw;
  const code=fields(m).filter(k=>state[k]!=null).map(k=>`${signatures[k]} { return ${state[k]}; }`).join('\n');
  const prompt=`Implement the change in a disposable CALM Hub Java adapter. Use the live architecture; ignore retired decisions. Keep all unrelated behaviour.\n${brief}\n${impactText(target)}\n\n${rules}\n\n${environment(m)}\nInherited code before this change:\n${code}\n\nSupply one Java return expression per method below, using only the listed API, fields, parameters and module methods. Only conditional expressions, null, booleans, comparisons, method calls, list operations and the hidden supplier are supported. No statements, literals other than booleans and null, new types or comments. Use existing implementations where they still apply.\n${methods.map(k=>signatures[k]).join('\n')}\nReply with one JSON object. Keys ${methods.join(', ')} hold expression strings without return or semicolon. The extra key impact holds an array of entry IDs. No Markdown.`;
  return {plan,keys,prompt};
}
export function repair(m,state,arm,issues){
  const {g}=load(m,arm==='checked'?'calm':'guide');
  const affected=[...new Set(issues.flatMap(issue=>issue.scope))];
  const roots=[...new Set(affected.map(k=>k==='nightly'&&m===4?'forward':k==='tile'?'picker':k))];
  const brief=jobs[m-1].map(t=>t[1]).join(' ');
  return `Repair this integrated preview patch after an independent conformance check. ${brief}\n${environment(m)}\n${fields(m).map(k=>`${signatures[k]} { return ${state[k]}; }`).join('\n')}\nChecks:\n${issues.map(x=>x.label).join('\n')}\nStanding rules for affected methods:\n${query(g,roots)}\nReply with one JSON object with these keys only: ${affected.join(', ')}. Each value is a Java 21 return expression string without return or semicolon. Keep correct expressions. Use only the listed methods and fields, ternaries, comparisons, null, booleans, list operations and the hidden supplier. No comments or Markdown.`;
}
