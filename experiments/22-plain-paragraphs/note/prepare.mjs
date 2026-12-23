import fs from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {sha,compile} from './plan.mjs';
const lab=import.meta.dirname,root=process.env.CANVAS_RUNS;
const read=f=>fs.readFileSync(join(lab,f),'utf8'),json=f=>JSON.parse(read(f));
const freeze=(f,v)=>{const text=JSON.stringify(v,null,2)+'\n';if(fs.existsSync(join(lab,f)))assert.equal(read(f),text,f);else fs.writeFileSync(join(lab,f),text,{flag:'wx'})};
const allocation=['w','s'].flatMap(route=>['Haiku','Sonnet','Sol'].flatMap(model=>['plain','indexed','calm','plain'].map((arm,i)=>({route,model,arm,repeat:i===3?2:1}))).sort((a,b)=>sha(JSON.stringify(a)).localeCompare(sha(JSON.stringify(b)))).map((r,i)=>({...r,id:route+String(i+1).padStart(2,'0')})));
const earlier=join(lab,'../../../links/lab/links');
if(process.argv.includes('--freeze')){
  const prior=read(join('../../../links/lab/links','freeze.json'));
  assert.equal(sha(prior),'40e9a725c8651577889bec17f3c06f9571050d776df6bda71095fd961e5db2ac');
  const files=['allocation.json','protocol.md','comparison.md',...fs.readdirSync(lab).filter(f=>/\.(mjs|sh)$/.test(f)), 'follow.md','standard.json'];
  for(const stage of ['extract','integrate','finish','whole']){
    const path='inputs/'+stage+'/',input=join(lab,path);
    const a=compile(input,'calm'),b=compile(input,'indexed');
    assert.deepEqual({...b,format:a.format,input:a.input},a);
    const note=read('plain/'+stage+'.md');
    const intent=json(path+'intent.decorator.json').data,base=json(path+'baseline.architecture.json');
    for(const literal of [base.metadata.revision,intent['baseline-sha256'],intent.spec.sha256,...intent.spec.clauses,'Orders','META-INF/calm-extensions/notations/core.json','calm-diagram/src/lens/core.json','-Pserver-only','@finos/calm-diagram/lens','React','extension.json','notation.json',...a.checks])assert(note.includes(literal),literal);
    for(const rule of Object.values(base.metadata.directions))assert(read(path+'direction.md').includes(rule));
    for(const id of a.links)assert(!note.includes(id));
    assert(!/^([-*] |\d+\. |##|\||```)|\bD\d+\b|\]\(/m.test(note));
    assert.equal(note.includes('absolute file URI'),stage!=='extract');
    assert.equal(note.includes('local Layers'),['whole','finish'].includes(stage));
    files.push(...fs.readdirSync(input).map(f=>path+f),'plain/'+stage+'.md');
  }
  freeze('allocation.json',allocation);
  for(const f of files){
    if(f.startsWith('inputs/')||['follow.md','lock.mjs','standard.json'].includes(f))assert.equal(sha(read(f)),JSON.parse(prior)[f],f);
    if(f.endsWith('.mjs')&&!['prepare.mjs','score.mjs'].includes(f))assert.equal(sha(read(f)),sha(fs.readFileSync(join(earlier,f))),f);
  }
  freeze('freeze.json',Object.fromEntries(files.sort().map(f=>[f,sha(read(f))])));
}
for(const [f,digest] of Object.entries(json('freeze.json')))assert.equal(sha(read(f)),digest,f);
assert.deepEqual(json('allocation.json'),allocation);
console.log('Frozen',sha(read('freeze.json')));
const [mode,...selected]=process.argv.slice(2);
for(const {id,arm,model,route} of allocation){
  if(selected.length&&!selected.includes(id))continue;
  const stage=mode==='initial'?(route==='w'?'whole':'extract'):mode;
  if(!['whole','extract','integrate','finish'].includes(stage))continue;
  assert.equal(route==='w',stage==='whole');
  const dir=join(root,id,'sandbox'),base=`inputs/${stage}/`;
  const files={'job.md':base+(arm==='calm'?'calm':'indexed')+'.txt','lock.mjs':base+'lock.mjs',stage:base+'stage','spec.json':base+'spec.json'};
  if(arm==='calm')for(const f of ['baseline.architecture.json','intent.decorator.json'])files[f]=base+f;
  else files['direction.md']=arm==='plain'?`plain/${stage}.md`:base+'direction.md';
  for(const [name,path] of Object.entries(files))fs.copyFileSync(join(lab,path),join(dir,name),fs.constants.COPYFILE_EXCL);
  assert.deepEqual(fs.readdirSync(dir).sort(),Object.keys(files).sort());
  fs.symlinkSync(process.env.JAVA_HOME,join(dir,'jdk'));
  console.log(id,model,stage,arm);
}
