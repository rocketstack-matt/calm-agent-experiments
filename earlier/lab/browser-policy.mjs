import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {read} from './index-books.mjs';

const sha='7b95b9d0b2769ab5069978201558c32632c6dcbd';
const model=JSON.parse(read('browser.architecture.json'));
const edge=model.relationships[0];
const node=side=>model.nodes.find(n=>n['unique-id']===edge['relationship-type'].connects[side].node).metadata;
const calm={root:node('source').source,pkg:node('destination').package,entry:edge.metadata.entry};
const [root,pkg,entry]=read('browser.md').split('\n').find(line=>line.startsWith('| calm-')).split('|').slice(1,4).map(x=>x.trim());
const prose={root,pkg,entry};
assert.deepEqual(prose,calm);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
const caller='calm-lab/src/cli/generate.ts';
const source=git('show',sha+':'+caller);
const original=source.split('\n')[0];
assert.equal(original,"import { extractOptions } from '@finos/calm-shared/browser';");
const paths=git('ls-tree','-r','--name-only',sha,'--',root).split('\n').filter(p=>/\.tsx?$/.test(p));
const sources=paths.map(p=>[p,git('show',sha+':'+p)]);
const parse=(p,text)=>ts.createSourceFile(p,text,ts.ScriptTarget.Latest,true).statements.filter(ts.isImportDeclaration).map(s=>s.moduleSpecifier.text);
const baseline=sources.flatMap(([p,text])=>parse(p,text).filter(name=>name===pkg||name.startsWith(pkg+'/')).map(name=>({p,name})));
assert.equal(baseline.length,8);
const violations=(refs,policy)=>refs.filter(r=>r.p.startsWith(policy.root)&&(r.name===policy.pkg||r.name.startsWith(policy.pkg+'/'))&&r.name!==policy.entry).map(r=>r.p);
const configs={[pkg]:resolve('shared/src/index.ts'),[entry]:resolve('shared/src/browser.ts')};
for(const p of ['shared/src/index.ts','shared/src/browser.ts','shared/src/commands/generate/components/options.ts'])assert.equal(readFileSync(p,'utf8'),git('show',sha+':'+p));
function typeCheck(line){
  const probe=resolve('calm-lab/src/cli/policy-probe.ts');
  const options={noEmit:true,strict:true,skipLibCheck:true,types:[],module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,target:ts.ScriptTarget.ESNext,paths:Object.fromEntries(Object.entries(configs).map(([id,p])=>[id,[p]]))};
  const host=ts.createCompilerHost(options),get=host.getSourceFile;
  host.getSourceFile=(p,...args)=>p===probe?ts.createSourceFile(p,line+'\nexport const hasOptions = (pattern: object) => extractOptions(pattern).length > 0;',ts.ScriptTarget.Latest,true):get(p,...args);
  const program=ts.createProgram([probe],options,host);
  return program.getSemanticDiagnostics(program.getSourceFile(probe)).map(d=>d.code);
}
const results=[];
for(const [title,line] of [['Upstream',original],['Root entry',original.replace('/browser','')],['Typo',original.replace('extractOptions','extractOpts as extractOptions')]]){
  const refs=baseline.filter(r=>r.p!==caller).concat(parse(caller,line).map(name=>({p:caller,name})));
  const diagnostics=typeCheck(line),a=violations(refs,prose),b=violations(refs,calm);
  assert.deepEqual(a,b);assert.deepEqual(a,title==='Root entry'?[caller]:[]);
  if(title==='Typo')assert([2305,2724].includes(diagnostics[0]));else assert.deepEqual(diagnostics,[]);
  results.push({title,line,diagnostics,prose:a,calm:b});
}
console.log(JSON.stringify({sha,caller,baseline,results},null,2));
