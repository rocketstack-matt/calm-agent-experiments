import fs from 'node:fs';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
process.chdir(import.meta.dirname);
const read = f => fs.readFileSync(f), sha = b => createHash('sha256').update(b).digest('hex');
const save = (f,b) => {fs.mkdirSync(dirname(f),{recursive:true});fs.writeFileSync(f,b,{flag:'wx'})};
const encode = obj => JSON.stringify(obj,null,2)+'\n';
const arms = {raw:'2703ed',jobs:'6d0623',json:'ac5b87',calm:'d23850'};
const rounds=JSON.parse(read('design.json'));
const assignments=rounds.flatMap((row,i)=>row.map((code,j)=>({round:i+1,code,model:['Haiku','Sonnet','Sol'][j],arm:Object.keys(arms)[(i+j)%4]})));
if(process.argv.includes('--build')){
  const old='../audit-trial', prior=read(old+'/manifest.json');
  assert.equal(sha(prior),'ead98067b35e5e5413a132d0f2d389a9bb37b0941aa938148c694a65a26d2a8b');
  const {shared,packets}=JSON.parse(prior);
  const sharedFiles={...shared,...JSON.parse(read(old+'/admin/design.json')).controls.original};
  for(const [path,hash] of Object.entries(sharedFiles)){
    const b=read('../execution/pack/'+path);assert.equal(sha(b),hash);
    if(path==='routing/post/t15.json')continue;
    save('base/'+path,path==='routing/post/t14.json'?read('../execution/pack/routing/post/t13.json'):b);
  }
  for(const [key,src] of Object.entries(arms)){
    for(const [name,hash] of Object.entries(packets[src])){
      const b=read(`${old}/packets/${src}/${name}`);assert.equal(sha(b),hash);save(`guides/${key}/${name}`,b);
    }
  }
  const ids='E04 R20-M T12 T14-M R03 E11-M R08 T13-M T05-M E05 T10 R24 R09 E06 T15-M R02-M'.split(' ');
  const register=[],approvals=[];
  for(const [i,entry] of ids.entries()){
    const id=entry.slice(0,3).toLowerCase(),series={r:'repair',e:'escalation',t:'routing'}[id[0]];
    const patch=sha(read(`base/${series}/patches/${id}-extract.patch`));
    const submission=entry.endsWith('-M')?sha(read(`base/${series}/follow/${id}.patch`)):patch;
    const grant='A'+(864+i*7);
    register.push({entry,submission,grant,status:'accepted'});
    approvals.push({grant,role:'architecture-owner',decision:'authorise-reuse',patch:entry==='E11-M'?patch:submission});
  }
  for(const f of ['brief.md','charter.md'])save('base/'+f,read(f));
  save('base/register.json',encode(register));save('base/approvals.json',encode(approvals));
  save('assignments.json',encode(assignments));
}
const inventory=dir=>Object.fromEntries(fs.readdirSync(dir,{recursive:true}).sort().flatMap(f=>{
  const p=join(dir,f),s=fs.lstatSync(p);assert(!s.isSymbolicLink());return s.isDirectory()?[]:[[f,sha(read(p))]];
}));
const base=inventory('base');assert.equal(Object.keys(base).length,569);
const guides=Object.fromEntries(Object.keys(arms).map(k=>[k,k==='raw'?{}:inventory('guides/'+k)]));
assert.deepEqual(Object.values(guides).map(g=>Object.keys(g).length),[0,2,101,101]);
assert.deepEqual(assignments,JSON.parse(read('assignments.json')));
assert.equal(new Set(assignments.map(a=>a.code)).size,12);
const control=Object.fromEntries(['protocol.md','rubric.json','brief.md','charter.md','dispatch.txt','design.json','assignments.json','prepare.mjs','check.mjs','observe.py','classify.mjs'].map(f=>[f,sha(read(f))]));
const manifest=encode({control,base,guides});
if(process.argv.includes('--build'))save('manifest.json',manifest);
assert.equal(read('manifest.json').toString(),manifest);
for(const {code,arm} of assignments){
  const d='desks/'+code;
  if(process.argv.includes('--desks')){
    fs.cpSync('base',d,{recursive:true,errorOnExist:true,force:false});
    for(const f of Object.keys(guides[arm]))fs.copyFileSync('guides/'+arm+'/'+f,d+'/'+f,fs.constants.COPYFILE_EXCL);
  }
  if(fs.existsSync('desks'))assert.deepEqual(inventory(d),{...base,...guides[arm]});
}
if(process.argv.includes('--desks'))fs.mkdirSync('answers');
console.log('Verified inputs and frozen design:',sha(manifest));
