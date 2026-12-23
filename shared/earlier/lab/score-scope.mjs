// Run only after inspecting the saved code. No model supplies commands or filesystem paths.
import {existsSync,writeFileSync,cpSync,rmSync} from 'node:fs';
import {join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import ts from 'typescript';
import {buildSync} from 'esbuild';
import {output} from './prepare.mjs';
import {grade} from './growth.mjs';
import {base,files,readBase,labels,jobs,continuation,assemble} from './scope.mjs';
import {check} from './scope-checks.mjs';
import {volume} from './volume.mjs';
const all=grade(jobs,'scope'),first=all.slice(0,9);
const middle=assemble(first,grade(continuation(2,first),'package'));
const end=assemble(middle,grade(continuation(3,middle),'report'));
const standalone=process.argv[1]===fileURLToPath(import.meta.url);
const cwd=join(output,'flow',standalone?'scale-run':'handoff-run');
assert(!existsSync(cwd));
const filename=p=>join(cwd,p);
const write=(p,text)=>writeFileSync(filename(p),text);
const index=filename(files.entry),types=filename('calm-models/src/types/index.ts');
const options={strict:true,skipLibCheck:true,noEmit:true,types:[],esModuleInterop:true,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,paths:{'@finos/calm-models/diff':[index],'@finos/calm-models/types':[types]}};
const addImport=`import type { CalmFlowSchema } from '../types/index.js';\n`;
const fixture=`import type {ArchitectureDiffResult, FlowDiffResult, FlowChange, InvalidDiffItems} from '@finos/calm-models/diff';
import type {CalmFlowSchema} from '@finos/calm-models/types';
declare const result: ArchitectureDiffResult;
const f: FlowDiffResult = result;
const example: FlowChange = f.flowsModified[0];
const original: CalmFlowSchema = example.original, updated: CalmFlowSchema = example.updated;
const lists: CalmFlowSchema[][] = [f.flowsAdded, f.flowsRemoved, f.flowsSame];
const legacy: InvalidDiffItems = {nodes:[], relationships:[]};
const n: number = result.invalidItems?.flows?.length ?? 0;`;
function compile(level,extra=[]){
  const roots=[index];
  if(level>=2)roots.push(filename('contract.ts'));
  if(level===3)roots.push(filename(files.report));
  const p=ts.createProgram([...roots,...extra.map(filename)],options);
  return ts.getPreEmitDiagnostics(p).map(d=>`${d.file?relative(cwd,d.file.fileName):''} TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText,' ').replaceAll(cwd,'<tree>')}`);
}
function load(level,extra=[]){
  const lines=[`export * from './${files.compare}';`,`export * from './${files.entry}';`,...extra.map(p=>`export * from './${p}';`)];
  if(level===3)lines.push(`export * from './${files.report}';`,"export { formatTimelineDiffs } from './cli/src/command-helpers/diff.ts';");
  const js=buildSync({stdin:{contents:lines.join('\n'),resolveDir:cwd,loader:'ts'},write:false,format:'cjs',bundle:true,platform:'node',alias:{'@finos/calm-models/diff':index,'@finos/calm-shared':filename('shared-shim.ts')},logLevel:'silent'}).outputFiles[0].text;
  const m={exports:{}};new Function('module','exports','require',js)(m,m.exports,createRequire(index));return m.exports;
}
function apply(answer,level){
  const tokens=answer.trim().split(/^@@ (\w+)\s*$/m);
  assert.equal(tokens.shift(),'');
  const keys=labels.slice(0,level).flat();
  assert.deepEqual(tokens.filter((_,i)=>!(i%2)),keys);
  const blocks=Object.fromEntries(keys.map((k,i)=>[k,tokens[i*2+1].trim()]));
  let code=addImport+readBase(files.compare)+`\ntype Flow = CalmFlowSchema;\nexport function compareFlows(before: Flow[],after: Flow[]){\n${blocks.MATCH}\n}\n`;
  if(level>=2){
    const a=code.indexOf('    return {',code.indexOf('export function diffArchitectures('));
    const b=code.indexOf('\n}',a);
    code=code.slice(0,a)+blocks.WIRE+code.slice(b);
    write(files.types,addImport+readBase(files.types).replace('export interface InvalidDiffItems {',s=>s+'\n'+blocks.INVALID).replace('export type ArchitectureDiffResult =',s=>s+' FlowDiffResult &')+'\n'+blocks.TYPES+'\n');
    write(files.entry,readBase(files.entry)+'\n'+blocks.ENTRY+'\n');
  }
  write(files.compare,code);
  if(level===3)write(files.report,"import type { FlowDiffResult } from '@finos/calm-models/diff';\n"+readBase(files.report)
    .replace(/^type DiffResult = .*;$/m,()=>blocks.RESULT)
    .replace(/export function hasChanges.*\{/,s=>s+'\n'+blocks.SIGNAL+'\n')
    .replace('    return lines.join',s=>blocks.SUMMARY+'\n'+s));
  return Object.values(blocks).join('\n').split('\n').filter(s=>s.trim()&&!s.trim().startsWith('//')).length;
}
const december='44fce40c52ba4025d254953a413d1bede88a744c';
const pattern='calm-models/src/diff/pattern-diff.ts';
const gitFile=(ref,path)=>execFileSync('git',['show',`${ref}:${path}`],{encoding:'utf8'});
function merge(){
  const conflicts=[];
  let conflictText;
  for(const path of [...Object.values(files),pattern]){
    write('old',gitFile(december+'^',path));write('new',gitFile(december,path));
    const merge=spawnSync('git',['merge-file','-p',path,'old','new'],{cwd,encoding:'utf8'});
    assert(merge.status>=0&&merge.status<128);
    if(merge.status){conflicts.push(path);conflictText=merge.stdout;}else write(path,merge.stdout);
  }
  assert.deepEqual(conflicts,[files.report]);
  return {conflicts,conflictText};
}
async function carry(){
  try{
    const {conflicts,conflictText}=merge();
    // A separate integration exercise after inspecting the two conflicting hunks.
    const resolved={};
    for(const mode of ['incoming','combine']){
      let hunks=0;
      const text=conflictText.replace(/^<<<<<<< [^\n]*\n[\s\S]*?^=======\n([\s\S]*?)^>>>>>>> [^\n]*\n/gm,(_,theirs)=>{
        hunks++;
        if(mode==='incoming')return theirs;
        const result=theirs.split(/    (?:const flows = |list\('Flows added:')/)[0];
        assert(result.length<theirs.length);return result;
      });
      assert.equal(hunks,2);
      write(files.report,text);
      const api=load(3),tests=await check(api,3),errors=compile(3);
      const p=n=>({properties:{nodes:{type:'array',prefixItems:[],minItems:n}}});
      const report=api.diffDocuments(p(1),p(2),{format:'summary'});
      const newRule=report.hasChanges&&/Nodes minItems:\s+1 -> 2/.test(report.formatted);
      const blank={nodes:[],relationships:[]};
      const sample=api.diffDocuments(blank,{...blank,flows:[{'unique-id':'invoice',name:'invoicing',transitions:[]}]},{format:'summary'});
      const rows=sample.formatted.match(/^Flows:/gm)?.length??0;
      resolved[mode]={errors,passed:tests.filter(t=>t.pass).length,newRule,rows};
    }
    return {conflicts,...resolved};
  }finally{write(pattern,readBase(pattern));}
}
function setup(){
  for(const path of ['calm-models/src','shared/src','cli/src/command-helpers'])cpSync(join(base,path),filename(path),{recursive:true});
  write('contract.ts',fixture);
  write('shared-shim.ts',`export * from './shared/src/commands/diff/diff.ts';export {hasChanges as diffHasChanges} from './${files.report}';export {initLogger} from './shared/src/logger.ts';`);
}
export {setup,apply,merge,compile,load,cwd,filename,write,december,gitFile,pattern,all};
const results=[];
if(standalone)try{
  setup();
  assert.deepEqual(compile(1),[]);
  const parent=await check(load(3),3);
  assert(!parent.find(r=>r.name==='Mixed edits').pass);
  for(const [mode,runs] of [['single',all],['staged',[...middle,...end]],['volume',grade(volume,'volume')]])for(const {answer,...r} of runs){
    const rec={...r,mode};results.push(rec);
    if(!answer){assert.equal(r.issue,'output limit');rec.status='limit';continue;}
    for(const path of Object.values(files))write(path,readBase(path));
    rec.lines=apply(answer,r.level);
    rec.errors=compile(r.level);
    rec.tests=await check(load(r.level),r.level);
    rec.status=rec.errors.length?'types':rec.tests.every(t=>t.pass)?'pass':'behaviour';
    if(r.level===3&&rec.status==='pass')rec.carry=await carry();
    console.error(mode,r.level,r.format,r.model,rec.status,rec.errors[0]??'',rec.tests.filter(t=>!t.pass).map(t=>t.name).join(', '));
  }
  console.log(JSON.stringify({parent,december,results},null,2));
}finally{rmSync(cwd,{recursive:true});}
