import ts from 'typescript';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {output} from './prepare.mjs';
import assert from 'node:assert/strict';
const doc=JSON.parse(readFileSync(new URL('./consumer.architecture.json',import.meta.url)));
const [r]=doc.relationships;
const node=side=>doc.nodes.find(n=>n['unique-id']===r['relationship-type'].connects[side].node).metadata.source;
const {entry,check}=r.controls['public-names'].requirements[0].config;
assert.equal(check,'named-exports');
export function scan(run){
  const root=join(output,'june',run);
  const parse=path=>ts.createSourceFile(path,readFileSync(join(root,path),'utf8'),ts.ScriptTarget.Latest,true);
  const names=new Set();
  for(const s of parse(node('destination')).statements){
    assert(ts.isExportDeclaration(s)&&s.exportClause&&ts.isNamedExports(s.exportClause),'Unsupported barrel');
    for(const el of s.exportClause.elements)names.add(el.name.text);
  }
  const src=node('source'),imports=[];
  for(const file of readdirSync(join(root,src),{recursive:true}).sort()){
    if(!/\.tsx?$/.test(file))continue;
    const path=src+'/'+file,f=parse(path);
    for(const s of f.statements){
      if(!ts.isImportDeclaration(s)||s.moduleSpecifier.text!==entry)continue;
      const bindings=s.importClause?.namedBindings;
      assert(bindings&&ts.isNamedImports(bindings),'Unsupported consumer');
      for(const el of bindings.elements){
        const name=(el.propertyName??el.name).text;
        imports.push({path,name,line:f.getLineAndCharacterOfPosition(el.getStart()).line+1,exists:names.has(name)});
      }
    }
  }
  assert(imports.length>0&&names.size>0,'No evidence');
  return {names:[...names],imports,missing:imports.filter(i=>!i.exists)};
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify({base:scan('base'),merged:scan('merged')},null,2));
