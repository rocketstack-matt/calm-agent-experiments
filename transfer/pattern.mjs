import {spawnSync} from 'node:child_process';
import {writeFileSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import assert from 'node:assert/strict';
import {load,save,here,read} from './study.mjs';
const required=['lists','counts'];
const group=properties=>({type:'object',properties,required:Object.keys(properties)});
const connects=caller=>group({connects:group({source:group({node:{const:caller}}),destination:group({node:{const:'store'}})})});
const requiredEdge=caller=>({contains:group({'relationship-type':{$ref:'#/$defs/'+caller}})});
const pattern={$schema:'https://calm.finos.org/release/1.4/meta/calm.json',$id:'https://example.org/discovery/patterns/direct-store',title:'Direct storage reads',description:'Keep both direct storage reads when archive metadata is added.',$defs:Object.fromEntries(required.map(id=>[id,connects(id)])),...group({nodes:{type:'array',allOf:[...required,'store'].map(id=>({contains:group({'unique-id':{const:id}})}))},relationships:{type:'array',allOf:required.map(requiredEdge)}})};
const file=here+'direct-store.pattern.json';
if(process.argv.includes('--save'))save('direct-store.pattern.json',pattern);else assert.deepEqual(load('direct-store.pattern.json'),pattern);
const work=mkdtempSync('.amp/in/orb-backup/pattern-');
function validate(doc,check){
  writeFileSync(work+'/input.json',JSON.stringify(doc));
  const r=spawnSync('node',['cli/dist/index.js','validate','-a',work+'/input.json',...check?['-p',file]:[],'--strict','-o',work+'/validation.json'],{encoding:'utf8'});
  const result=JSON.parse(readFileSync(work+'/validation.json'));
  assert.equal(r.status===0,!result.hasErrors&&!result.hasWarnings,r.stderr);
  return {ok:r.status===0,errors:[...result.jsonSchemaValidationOutputs,...result.spectralSchemaValidationOutputs].map(r=>r.message).filter(Boolean).slice(-4)};
}
function custom(md){
  const calls=[...md.matchAll(/^\| ([a-z]+) \| ([a-z]+) \|$/gm)].map(([,a,b])=>a+'-'+b);
  return required.every(c=>calls.includes(c+'-store'));
}
const rows=[];
try{
  for(const test of ['base','reordered','bothMissing','countsMissing','wrongTarget','textOnly']){
    const doc=load('calm0-7.architecture.json');let md=read('index0-7.md');
    if(test==='reordered'){doc.relationships.reverse();md=md.split('\n').reverse().join('\n')}
    if(test==='countsMissing'||test==='bothMissing')for(const key of test==='bothMissing'?required:['counts']){
      doc.relationships=doc.relationships.filter(edge=>edge['unique-id']!==key+'-store');md=md.replace(`| ${key} | store |`,'');
    }
    if(test==='wrongTarget'){
      doc.relationships.find(edge=>edge['unique-id']==='counts-store')['relationship-type'].connects.destination.node='mongo';
      md=md.replace('| counts | store |','| counts | mongo |');
    }
    if(test==='textOnly'){
      doc.nodes.find(n=>n['unique-id']==='nitrite').description='Sort numeric IDs for export only.';
      md=md.replace(/^- R\d+ \[nitrite\]: .+$/m,'- R12 [nitrite]: Sort numeric IDs for export only.');
    }
    const row={test,strict:validate(doc,false),pattern:validate(doc,true),custom:custom(md)};
    rows.push(row);console.log(row);assert(row.strict.ok);assert.equal(row.pattern.ok,row.custom);
  }
  if(process.argv.includes('--save'))save('pattern-results.json',rows);else assert.deepEqual(load('pattern-results.json'),rows);
}finally{rmSync(work,{recursive:true,force:true})}
