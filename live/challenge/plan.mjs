import {readFileSync,existsSync,lstatSync,readlinkSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

export const sha=b=>createHash('sha256').update(b).digest('hex');
export function fingerprint(root){
 const files=execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard'],{cwd:root,maxBuffer:4e6}).toString().split('\0').filter(Boolean).sort();
 const digest=createHash('sha256');
 for(const name of files){
  const file=join(root,name),stat=lstatSync(file,{throwIfNoEntry:false});
  if(!stat)continue;
  const content=stat.isSymbolicLink()?readlinkSync(file):readFileSync(file);
  digest.update(JSON.stringify([name,stat.mode,sha(content)]));
 }
 return digest.digest('hex');
}
export function compile(dir,format=existsSync(join(dir,'intent.decorator.json'))?'calm':'indexed'){
 const raw=f=>readFileSync(join(dir,f),'utf8'), read=f=>JSON.parse(raw(f));
 const stage=raw('stage').trim(), spec=sha(raw('spec.json'));
 assert(['extract','integrate','finish','whole'].includes(stage),'Unknown stage');
 let verify,links,input;
 if(format==='calm'){
  const intent=read('intent.decorator.json'),baseline=read('baseline.architecture.json'),data=intent.data;
  assert.equal(intent.type,'change-intent');assert.deepEqual(intent.target,['baseline.architecture.json']);
  assert.equal(data['baseline-sha256'],sha(raw('baseline.architecture.json')),'Changed baseline');
  assert.equal(data.spec.sha256,spec,'Changed specification');assert.deepEqual(data.spec.clauses,['#/outcome','#/'+stage]);
  assert.equal(data.spec.id,read('spec.json').id);assert.deepEqual(data.requires,[],'Prerequisites need independent evidence');
  assert.deepEqual(data.preserve,baseline.relationships.map(r=>r['unique-id']));
  verify=data.verify;assert(Object.hasOwn(baseline.controls,verify.control));
  const nodes=new Set(baseline.nodes.map(n=>n['unique-id']));
  links=[...baseline.relationships,...data.add].map(r=>{
   const {source,destination}=r['relationship-type'].connects;
   assert(nodes.has(source.node)&&nodes.has(destination.node));
   if(data.add.includes(r))assert(data.modify.includes(source.node));
   assert.equal(r['unique-id'],source.node+'-uses-'+destination.node,'Connection endpoints changed');
   return r['unique-id'];
  });
  input=sha(raw('intent.decorator.json'));
 }else{
  const text=raw('direction.md');assert(text.includes(`${spec}, #/outcome, #/${stage}.`),'Changed specification or step');
  const [,preserve,add]=text.match(/\. Preserve ([^.]+)\. Add ([^.]+)\./)||[];
  links=[...preserve.split(', '),...add.split(', ')];
  verify=JSON.parse(text.split('\n## Example\n\n')[1]);input=sha(text);
 }
 const {given,expect}=verify;
 assert.equal(verify.control,'parity');
 assert.deepEqual(given.build,{consumer:'backend-uses-drawing',source:'calm-diagram/src/lens/core.json',profile:'server-only'});
 assert.equal(expect.classpath,'META-INF/calm-extensions/notations/core.json');assert.equal(expect.absent,'reject-with-diagnostic');
 const expected=['web-uses-host','hub-uses-drawing',given.build.consumer];
 if(stage!=='extract')expected.push('web-uses-drawing','host-uses-c4');
 if(['whole','finish'].includes(stage))expected.push('host-uses-ea');
 assert.deepEqual(links,expected,'Unrecognised or missing obligation');
 const views=['unchanged Hub'];
 if(links.includes('host-uses-c4'))views.push('local C4');
 if(links.includes('host-uses-ea'))views.push('local Layers');
 assert.deepEqual(expect.views,views);assert.equal(expect.changedFile,false);assert.equal(expect.documentSent,false);
 assert.equal(stage,'extract');
 const checks=['notation','lock','release','relationships','regression','lint','destination','endpoints'];
 assert.deepEqual(expect.checks,checks,'Unrecognised or missing check');
 return {stage,format,input,spec,links,checks,views:views.slice(1).map(x=>x.slice(6)),...given.build,classpath:expect.classpath};
}
