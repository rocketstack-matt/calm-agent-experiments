// Direct, named imports and re-exports only. No architecture document participates in discovery.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {posix as path} from 'node:path';
import ts from 'typescript';

export const start='b020bbd3e960edd5b3f8e1040918b0fd7b979eb1',end='7b95b9d0b2769ab5069978201558c32632c6dcbd';
const root='calm-models',pkg=root+'/package.json',prefix='@finos/calm-models/';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64e6}).trimEnd();
const relevant=p=>p.endsWith('/package.json')||/\.tsx?$/.test(p);
const tree=sha=>new Map(git('ls-tree','-r',sha).split('\n').map(s=>{
  const [meta,file]=s.split('\t');return [file,meta.split(' ')[2]];
}).filter(([p])=>relevant(p)));
const revs=git('log','--first-parent','--reverse','--diff-merges=first-parent','--raw','--no-renames','--no-abbrev','--format=%x1e%H %cs',start+'..'+end).split('\x1e').slice(1).map(block=>{
  const [label,...lines]=block.trim().split('\n');
  const [sha,date]=label.split(' ');
  const edits=lines.filter(Boolean).map(line=>{
    const [meta,file]=line.split('\t'),[,,before,after,op]=meta.split(' ');
    assert(file&&!file.startsWith('"')||!relevant(file));
    return {file,before,after,op};
  }).filter(e=>relevant(e.file));
  return {sha,date,edits};
});
assert.equal(revs.length,Number(git('rev-list','--first-parent','--count',start+'..'+end)));
const init=tree(start);
const ids=[...new Set([...init.values(),...revs.flatMap(c=>c.edits.filter(e=>e.op!=='D').map(e=>e.after))])];
const buffer=execFileSync('git',['cat-file','--batch'],{input:ids.join('\n')+'\n',maxBuffer:256e6});
const content=new Map();
let pos=0;
for(const id of ids){
  const mark=buffer.indexOf(10,pos),[oid,kind,length]=buffer.toString('ascii',pos,mark).split(' ');
  assert.equal(oid,id);assert.equal(kind,'blob');pos=mark+1;
  content.set(id,buffer.toString('utf8',pos,pos+Number(length)));pos+=Number(length)+1;
}
assert.equal(pos,buffer.length);
export const initial=()=>new Map([...init].map(([p,id])=>[p,content.get(id)]));
export const unique=items=>[...new Set(items)].sort();
export const minus=(xs,ys)=>xs.filter(x=>!ys.includes(x));
export const edgeOf=({owner,entry})=>owner+' '+entry;
export const keyOf=({file,entry,name})=>file+' '+entry+' '+name;
function ownerOf(file,files){
  for(let d=path.dirname(file);d!=='.';d=path.dirname(d))if(files.has(d+'/package.json'))return d;
  return '.';
}
function inspect(file,text){
  if(!/\.tsx?$/.test(file))return [];
  const src=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true);
  const refs=[];
  for(const s of src.statements){
    if(!ts.isImportDeclaration(s)&&!ts.isExportDeclaration(s))continue;
    const key=s.moduleSpecifier?.text;
    if(!key?.startsWith(prefix))continue;
    const clause=ts.isImportDeclaration(s)?s.importClause?.namedBindings:s.exportClause;
    assert(clause&&(ts.isNamedImports(clause)||ts.isNamedExports(clause))&&!s.importClause?.name,`Outside named scope: ${file}`);
    for(const n of clause.elements)refs.push({file,entry:key.slice(prefix.length),name:(n.propertyName??n.name).text,line:src.getLineAndCharacterOfPosition(n.getStart()).line+1});
  }
  return refs;
}
function discover(files,byFile=new Map(),changed=files.keys()){
  for(const file of changed){
    const rows=files.has(file)?inspect(file,files.get(file)):[];
    if(rows.length)byFile.set(file,rows);else byFile.delete(file);
  }
  return [...byFile].sort(([a],[b])=>a<b?-1:a>b?1:0).flatMap(([p,rows])=>{
    const owner=ownerOf(p,files);return rows.map(r=>({...r,owner}));
  });
}

// Use a virtual checkout, never the installed Models package. Ask the compiler about each
// distinct public name. A second check queries the export table, including export * chains.
function compiler(files,refs){
  const sources=new Map([...files].filter(([p])=>p.startsWith(root+'/src/')).map(([p,s])=>['/'+p,s]));
  const paths={},entries=JSON.parse(files.get(pkg)).exports;
  for(const [key,manifest] of Object.entries(entries)){
    const src='/'+root+'/'+manifest.types.replace(/^\.\/dist\//,'src/').replace(/\.d\.ts$/,'.ts');
    assert(sources.has(src),'Unresolved provider: '+src);
    paths[prefix+key.slice(2)]=[src];
  }
  const pairs=unique(refs.map(r=>r.entry+' '+r.name));
  sources.set('/check.ts',pairs.map((pair,i)=>{
    const [entry,name]=pair.split(' ');return `export type {${name} as X${i}} from '${prefix+entry}';`;
  }).join('\n'));
  const opts={module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,target:ts.ScriptTarget.ESNext,noEmit:true,noLib:true,types:[],paths};
  const host={...ts.createCompilerHost(opts),fileExists:p=>sources.has(p),readFile:p=>sources.get(p),directoryExists:()=>true,getCurrentDirectory:()=>'/',realpath:p=>p,getDirectories:()=>[],getSourceFile:(p,target)=>sources.has(p)?ts.createSourceFile(p,sources.get(p),target,true):undefined};
  const program=ts.createProgram(['/check.ts',...Object.values(paths).flat()],opts,host),probe=program.getSourceFile('/check.ts');
  assert.equal(program.getSyntacticDiagnostics(probe).length,0);
  const errors=program.getSemanticDiagnostics(probe).map(d=>{
    assert([2305,2724,2459,2460,2614,2307].includes(d.code),`Unexpected TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText,' ')}`);
    return pairs[probe.getLineAndCharacterOfPosition(d.start).line];
  });
  const checker=program.getTypeChecker();
  const api=Object.fromEntries(Object.entries(paths).map(([key,[p]])=>{
    const mod=program.getSourceFile(p);
    assert(mod&&mod.symbol&&program.getSyntacticDiagnostics(mod).length===0,'Invalid provider: '+p);
    return [key.slice(prefix.length),unique(checker.getExportsOfModule(mod.symbol).map(x=>x.name))];
  }));
  assert.deepEqual(unique(errors),pairs.filter(pair=>{const [entry,name]=pair.split(' ');return !api[entry]?.includes(name)}));
  return {api,errors};
}
function evidence(refs,{api,errors}){
  const missing=unique(refs.filter(r=>errors.includes(r.entry+' '+r.name)).map(keyOf));
  return {refs,api,missing,edges:unique(refs.map(edgeOf))};
}
export function full(files){const refs=discover(files);return evidence(refs,compiler(files,refs))}
export function* history(){
  const files=initial(),byFile=new Map(),state=new Map(init);
  let refs=discover(files,byFile),result=compiler(files,refs),last=JSON.stringify(unique(refs.map(keyOf)));
  yield {sha:start,date:git('show','-s','--format=%cs',start),...evidence(refs,result)};
  for(const {sha,date,edits} of revs){
    const changed=edits.map(e=>e.file);
    for(const {file,before,after,op} of edits){
      assert.equal(state.get(file),op==='A'?undefined:before,sha+' '+file);
      if(op==='D'){files.delete(file);state.delete(file)}else{files.set(file,content.get(after));state.set(file,after)}
    }
    refs=discover(files,byFile,changed);
    const key=JSON.stringify(unique(refs.map(keyOf)));
    if(key!==last||changed.some(p=>p.startsWith(root+'/'))){result=compiler(files,refs);last=key;}
    const current=evidence(refs,result);
    if(sha===end){assert.deepEqual(state,tree(end));assert.deepEqual(current,full(files));}
    yield {sha,date,...current};
  }
}
