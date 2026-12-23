// Select a reviewed model slice from both sides of a change. This is a local convention.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {cases} from './prepare.mjs';
export function match(model,changed){
  const [edge]=model.relationships;
  const {source,destination}=edge['relationship-type'].connects;
  const endpoints=[source,destination].map(e=>model.nodes.find(n=>n['unique-id']===e.node).metadata.source);
  const [rule]=Object.values(edge.controls),{config}=rule.requirements[0];
  const paths=[...endpoints,...(config.reference?[config.reference]:[])];
  const matched=changed.filter(file=>paths.some(p=>file===p||file.startsWith(p+'/')));
  return {matched,control:matched.length?config['control-id']:null,check:matched.length?config.check:null};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
const selected={};
for(const {model,change} of [...Object.values(cases),{model:'consumer',change:'d66b448f73241dde9729a3b8b055e4c4968f3105'}]){
  const doc=JSON.parse(readFileSync(new URL(model+'.architecture.json',import.meta.url)));
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
  const parent=git('rev-parse',change+'^');
  const changed=git('diff','--name-only','--no-renames',parent,change).split('\n');
  const result=match(doc,changed);
  assert(result.control);
  for(const n of doc.nodes){
    const path=n.metadata.source;
    git('cat-file','-e',parent+':'+path);
    assert.deepEqual(match(doc,[path]).control,result.control);
    assert.equal(match(doc,[path+'.old']).control,null);
  }
  assert.equal(match(doc,['README.md']).control,null);
  selected[model]={change,parent,changed,...result};
}
console.log(JSON.stringify(selected,null,2));
}
