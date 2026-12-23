import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {join,dirname,resolve as absolute,relative} from 'node:path';
import {mkdirSync,rmSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import {lab,read} from './later.mjs';
import {models} from './named.mjs';
import {book,prose,prepare,grade} from './growth.mjs';
import {files,formats} from './scope.mjs';
import {setup,apply,merge,compile,load,cwd,filename,write,december,gitFile,pattern,all} from './score-scope.mjs';
import {check} from './scope-checks.mjs';

const pin='7b95b9d0b2769ab5069978201558c32632c6dcbd';
const ui='calm-hub-ui/src';
const history=ui+'/hub/components/diagram-section/timeline/perVersionChanges.ts';
const newRules=[
  ['Minimum','Report each changed minimum in its own row: Nodes minItems: from -> to or Relationships minItems: from -> to. A change to zero still counts.'],
  ['Obligations','Include the before and after obligation on the affected item, even if only its obligation changed. Use (from -> to) after the ID.'],
  ['Cardinality','Each reported category has at most one summary row per comparison. Each changed ID appears only once within its category.'],
  ['Renames','When an item changes both ID and obligation, put the obligation on the rename, not on a second line.'],
  ['Boundary','All Hub UI comparison consumers, including tests, must use types that the public diff entry exports. Mixed views accept node and relationship results from both patterns and architectures. Do not require architecture-only fields.'],
  ['History','In Hub version history append one row per changed flow, using the ID: add = Added flow ID, del = Removed flow ID, mod = Modified flow ID. Do not list unchanged flows.'],
  ['Skipped','If any flow occurrences were skipped, append a single mod row reading Invalid flows: N. Omit their IDs. Use the count from the comparison result.'],
  ['Compatibility','Keep all existing history rows. Preserve the old behaviour for patterns and missing documents.']
];
function direction(step){
  const doc=book(step===1?40:136);
  const add=(id,label,path,start,source,destination)=>{
    doc.nodes.push({'unique-id':id,'node-type':'service',name:label,description:`${label} in tools.`,metadata:{source:path}});
    const controls={};
    for(const [i,[name,description]] of newRules.slice(start,start+4).entries()){
      controls[name.toLowerCase()]={description:name,requirements:[{'requirement-url':'https://calm.finos.org/release/1.3/meta/control-requirement.json',config:{'control-id':`tools-${9+start+i}`,name,description}}]};
    }
    doc.relationships.push({'unique-id':`${source}-uses-${destination}`,description:`${source} consumes ${destination}.`,'relationship-type':{connects:{source:{node:source},destination:{node:destination}}},controls});
  };
  add('pattern','Pattern comparison',pattern,0,'entry','pattern');
  if(step===2)add('hub','Hub UI',ui,4,'hub','entry');
  return doc;
}
function select(doc){
  const nodes=doc.nodes.filter(n=>!n.metadata.source.startsWith('integrations/'));
  const ids=nodes.map(n=>n['unique-id']);
  const relationships=doc.relationships.filter(r=>Object.values(r['relationship-type'].connects).every(x=>ids.includes(x.node)));
  return {...doc,nodes,relationships};
}
const controls=doc=>doc.relationships.flatMap(r=>Object.values(r.controls).map(c=>c.requirements[0].config));
const policies=[direction(1),direction(2)];
for(const [idx,doc] of policies.entries()){
  const old=idx?policies[0]:book(8);
  assert(controls(old).every(c=>controls(doc).some(d=>JSON.stringify(c)===JSON.stringify(d))));
  assert.equal(controls(doc).length,idx?144:44);
  assert.equal(controls(select(doc)).length,idx?16:12);
  for(const [ext,value] of [['architecture.json',JSON.stringify(doc,null,2)],['md',prose(doc)],['selected.md',prose(select(doc))]]){
    const path=join(lab,`handoff-${idx+1}.${ext}`);
    if(process.argv[2]==='prepare')writeFileSync(path,value);else assert.equal(read(path),value);
  }
}
const candidates=execFileSync('git',['grep','-l','@finos/calm-models/diff',pin,'--',ui],{encoding:'utf8'}).trim().split('\n').map((row,i)=>{
  const path=row.slice(pin.length+1),source=gitFile(pin,path);
  const imp=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true).statements.filter(s=>ts.isImportDeclaration(s)&&s.moduleSpecifier.text==='@finos/calm-models/diff');
  assert.equal(imp.length,1);
  return {id:i+1,path,source,line:imp[0].getText()};
});
const manifest=candidates.map(c=>`${c.id} ${c.path} ${c.line.replace(/\s+/g,' ')}`).join('\n');
const affected=candidates.filter(c=>/\bDiffResult\b/.test(c.line)).map(c=>c.id);
assert.equal(affected.length,12);
const oldUI=gitFile(pin,history);
const seed=all.find(r=>r.model==='sol'&&r.level===3&&r.format==='selected');
const hunk=/^<<<<<<< [^\n]*\n[\s\S]*?^=======\n([\s\S]*?)^>>>>>>> [^\n]*\n/gm;
function requests(conflict,step,prior){
  const doc=policies[step-1];
  const result=[];
  for(const format of formats)for(const [model,name] of Object.entries(models)){
    const guide=format==='text'?prose(doc):format==='calm'?JSON.stringify(doc):prose(select(doc));
    const intro='Work on the tools integration. Use the standing direction for tools, not the policies of other integrations. Supply only the requested blocks in order, starting each with @@ LABEL on a line of its own. No Markdown fences. The runner inserts each block literally. Use strict TypeScript, no any, type suppressions, new dependencies or IO.';
    const brief=step===1?`Integrate the incoming pattern change into Shared without losing the earlier flow feature. Git left two conflicts in formatDiff. Supply @@ FIRST and @@ SECOND, each containing the TypeScript to replace that conflict including its markers. Everything else stays as shown.\n\n${conflict.slice(conflict.indexOf('export function formatDiff'),conflict.indexOf('\n}',conflict.indexOf('    return lines.join'))+2)}`:
      `Upgrade the Hub UI to this Models version and include flow changes in version history. The reporter and the UI share the Models result. These are the earlier reporter edits, already applied:\n${prior[result.length].answer}\n\nPublic entry:\n${read(filename(files.entry))}\nResult declarations:\n${read(filename(files.types))}\n\nCurrent import sites:\n${manifest}\n\nCurrent version history:\n${oldUI}\n\nSupply three blocks headed @@ SITES, @@ TYPE and @@ HISTORY.\nSITES: the space-separated site numbers that need the obsolete DiffResult binding repaired.\nTYPE: just the public type name to import as DiffResult at those sites. The runner makes this a type-only import and preserves other bindings.\nHISTORY: replace the computeChanges function in full, including its export and signature. The runner also makes FlowDiffResult and ArchitectureDiffResult available as type imports. Reuse the existing helpers above that function. Do not change any other code.`;
    result.push({model,format,step,request:{model:name,reasoningEffort:'medium',maxTokens:6000,prompt:[intro,guide,brief].join('\n\n')}});
  }
  return result;
}
function blocks(answer,labels){
  const split=answer?.trim().split(/^@@ (\w+)[ \t]*$/m)??[];
  if(split.shift()!==''||split.filter((_,i)=>i%2===0).join()!==labels.join())return null;
  return split.filter((_,i)=>i%2===1).map(s=>s.trim());
}
const doc=flows=>({nodes:[],relationships:[],flows});
const flow=(id,name='same')=>({'unique-id':id,name,description:name,transitions:[]});
const patternDoc=(key,n,id='cache')=>({properties:{[key]:{type:'array',prefixItems:[{properties:{'unique-id':{const:id}}}],minItems:n}}});
const once=(s,re)=>s.match(re)?.length===1;
const a=flow('invoice'),b=flow('invoice','changed'),c=flow('keep');
function reportTests(api){
  const report=(l,r)=>api.diffDocuments(l,r,{format:'summary'}).formatted;
  const sample=report(doc([]),doc([a]));
  const nodes=report(patternDoc('nodes',0),patternDoc('nodes',1));
  const edges=report(patternDoc('relationships',1),patternDoc('relationships',0));
  const renamed=report(patternDoc('relationships',1),patternDoc('relationships',0,'next'));
  return {
    'One summary':once(sample,/^Flows:/gm),'One detail':once(sample,/invoice/g),
    'Node minimum':once(nodes,/Nodes minItems:\s*0 -> 1/g),'Relationship minimum':once(edges,/Relationships minItems:\s*1 -> 0/g),
    'Obligation only':once(edges,/cache \(required -> optional-beyond-minimum\)/g),
    'Rename once':once(renamed,/cache -> next \(required -> optional-beyond-minimum\)/g)&&once(renamed,/next/g)
  };
}
function historyTests(api){
  const run=(l,r)=>api.computeChanges('Architectures',doc(l),doc(r));
  const checkRows=(rows,...expected)=>rows.length===expected.length&&expected.every(([kind,text])=>rows.some(r=>r.kind===kind&&r.text===text));
  const invalid=['mod','Invalid flows: 3'];
  return {
    'New':checkRows(run([],[a]),['add','Added flow invoice']),
    'Remove':checkRows(run([a],[]),['del','Removed flow invoice']),
    'Edit and unchanged':checkRows(run([a,c],[b,c]),['mod','Modified flow invoice']),
    'Duplicate':checkRows(run([a],[a,b]),invalid),
    'Mixed':checkRows(run([a,b,c],[a,flow('keep','different')]),invalid,['mod','Modified flow keep']),
    'Missing ID':checkRows(run([{}],[]),['mod','Invalid flows: 1']),
    'Keep nodes':checkRows(api.computeChanges('Architectures',doc([]),{...doc([a]),nodes:[{'unique-id':'api',name:'API'}]}),['add','Added node API'],['add','Added flow invoice']),
    'Patterns':checkRows(api.computeChanges('Patterns',patternDoc('nodes',1),patternDoc('nodes',0)),['mod','Modified node cache (required → optional-beyond-minimum)'],['mod','Changed nodes minItems 1 → 0']),
    'Missing document':checkRows(api.computeChanges('Architectures',null,doc([a])))
  };
}
function updateUI([ids,type,code]){
  const list=ids.split(/\s+/).map(Number);
  const named=/^[a-zA-Z]+$/.test(type)&&list.length===affected.length&&affected.every(i=>list.includes(i));
  const stems=[];
  for(const site of candidates){
    const changed=named&&list.includes(site.id);
    const imp=changed?site.line.replace('DiffResult',`${type} as DiffResult`).replace(/^import \{/,'import type {'):site.line;
    const source=site.source.replace(site.line,()=>imp);
    if(changed){write(site.path,source);stems.push(imp);}
  }
  write('sites.ts',stems.map((s,i)=>s.replace('as DiffResult',`as D${i}`).replace(', ObligationChange','')+`\ndeclare const p${i}: import('@finos/calm-models/diff').NodesAndRelationshipsDiffResult;const d${i}: D${i}=p${i};`).join('\n'));
  write(history,`import type {ArchitectureDiffResult,FlowDiffResult} from '@finos/calm-models/diff';\n`+oldUI.slice(0,oldUI.indexOf('export function computeChanges'))+code+'\n');
  return {list,type,named};
}
function resolve(conflict,replacements){
  let j=0;
  write(files.report,conflict.replace(hunk,()=>replacements[j++]+'\n'));
  assert.equal(j,2);
}
// Follow-up: do the migrated imports also work inside the actual calling files?
function audit(useEdits){
  const project=absolute('calm-hub-ui/tsconfig.json');
  const config=ts.readConfigFile(project,ts.sys.readFile);
  const {options,fileNames}=ts.parseJsonConfigFileContent(config.config,ts.sys,dirname(project),{noEmit:true});
  options.paths={'@finos/calm-models/diff':[filename(files.entry)],'@finos/calm-models/types':[filename('calm-models/src/types/index.ts')]};
  const host=ts.createCompilerHost(options),readSource=host.readFile;
  const paths=candidates.filter(s=>affected.includes(s.id)||s.path===history).map(s=>s.path);
  if(useEdits)host.readFile=path=>{
    const file=relative(process.cwd(),path);
    return paths.includes(file)?read(filename(file)):readSource(path);
  };
  const program=ts.createProgram(fileNames,options,host);
  const diagnostics=[];
  for(const path of paths){
    const source=program.getSourceFile(absolute(path));
    assert.equal(source.text,useEdits?read(filename(path)):gitFile(pin,path));
    for(const d of program.getSemanticDiagnostics(source))diagnostics.push({path,line:source.getLineAndCharacterOfPosition(d.start).line+1,code:d.code,message:ts.flattenDiagnosticMessageText(d.messageText,' ').slice(0,165)});
  }
  return diagnostics;
}
const good=rows=>Object.values(rows).every(Boolean);
async function score(conflict,first,last){
  const results=[];
  for(const r of first){
    const rec={model:r.model,format:r.format,merge:false,consumer:false};results.push(rec);
    const edits=blocks(r.answer,['FIRST','SECOND']);
    if(!edits){rec.issue=r.issue??'Merge format';continue;}
    resolve(conflict,edits);
    rec.errors=compile(3);
    if(rec.errors.length)continue;
    const api=load(3),old=await check(api,3);
    rec.previous=old.filter(t=>t.pass).length;rec.report=reportTests(api);
    rec.merge=rec.previous===25&&good(rec.report);
    const response=last.find(x=>x.model===r.model&&x.format===r.format);
    const follow=blocks(response.answer,['SITES','TYPE','HISTORY']);
    if(!follow){rec.issue=response.issue??'Consumer format';continue;}
    rec.sites=updateUI(follow);
    rec.uiErrors=compile(3,[history,'sites.ts']);
    if(rec.uiErrors.length)continue;
    const linked=load(3,[history]);
    rec.history=historyTests(linked);
    rec.consumer=rec.sites.named&&good(rec.history);
    if(process.argv[2]==='audit')rec.audit=audit(true);
  }
  return results;
}
if(process.argv[1]===fileURLToPath(import.meta.url))try{
  setup();apply(seed.answer,3);
  const {conflictText}=merge();
  for(const {path} of candidates)mkdirSync(dirname(filename(path)),{recursive:true});
  write(history,oldUI);
  const incoming=Array.from(conflictText.matchAll(hunk),m=>m[1]);
  resolve(conflictText,incoming);
  const duplicate=reportTests(load(3));
  assert(!duplicate['One summary']&&!duplicate['One detail']);
  resolve(conflictText,incoming.map(s=>s.split(/    (?:const flows = |list\('Flows added:')/)[0]));
  const reference=load(3,[history]);
  const combined=reportTests(reference),original=historyTests(reference);
  assert(good(combined),JSON.stringify(combined));
  assert(!original.New&&original.Patterns,JSON.stringify(original));
  const first=requests(conflictText,1);
  if(process.argv[2]==='prepare')prepare(first,500,'merge',[506]);
  else{
    const prior=grade(first,'merge');
    const last=requests(conflictText,2,prior).filter((_,i)=>prior[i].answer);
    if(process.argv[2]==='follow')prepare(last,520,'upgrade',process.argv.slice(3).map(Number));
    else{
      const results=await score(conflictText,prior,grade(last,'upgrade'));
      if(process.argv[2]==='audit'){
        const before=audit(false),after=results.find(r=>r.audit).audit;
        const evaluated=results.filter(r=>r.audit).map(r=>{assert.deepEqual(r.audit,after);return [r.model,r.format]});
        console.log(JSON.stringify({evaluated,before,after},null,2));
      }else console.log(JSON.stringify({december,pin,history,manifest,affected,duplicate,combined,original,results},null,2));
    }
  }
}finally{rmSync(cwd,{recursive:true});}
