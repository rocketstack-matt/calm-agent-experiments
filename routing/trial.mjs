import fs from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync,execFileSync} from 'node:child_process';
import {sha,compile} from './plan.mjs';
import {route} from './route.mjs';
const here=import.meta.dirname,base=process.env.CANVAS_RUNS;
const read=f=>fs.readFileSync(join(here,f),'utf8'),json=f=>JSON.parse(read(f+'.json'));
const write=(f,data)=>{const path=join(here,f);fs.mkdirSync(join(path,'..'),{recursive:true});if(fs.existsSync(path))assert.equal(sha(fs.readFileSync(path)),sha(data),f);else fs.writeFileSync(path,data)};
const log=(f,data)=>write(f+'.json',JSON.stringify(data,null,2)+'\n');
const rows=[];
const starts=[...'abcdef'];
const t=performance.now();
const choices=Object.fromEntries(starts.map(id=>[id,route(json('calibration/'+id))]));
const ms=performance.now()-t;
for(const from of starts)for(const model of ['Haiku','Sonnet','Sol']){
 const policy=choices[from];
 rows.push({id:'t'+String(rows.length+1).padStart(2,'0'),from,model,policy,follow:'Sol'});
}
const tools=['calm.mjs','clock.mjs','destination.mjs','plan.mjs','notation.mjs','relationships.mjs','release.mjs','preview.mjs','preview.sh','open.cjs','lock.mjs','endpoints.mjs','bridge.ts','panel.tsx','control.json'];
const [command,...ids]=process.argv.slice(2);
if(command==='freeze'){
 const {default:Ajv}=await import('ajv/dist/2020.js');const {default:formats}=await import('ajv-formats');
 const ajv=new Ajv({strict:false});formats(ajv);
 for(const s of fs.readdirSync('node_modules/calm-schema-1.4/schema').filter(f=>f.endsWith('.json')))ajv.addSchema(JSON.parse(fs.readFileSync('node_modules/calm-schema-1.4/schema/'+s)));
 ajv.addSchema(json('standard'));
 for(const file of ['inputs/baseline.architecture','inputs/intent.decorator']){const d=json(file);assert(ajv.validate(d.$schema,d),JSON.stringify(ajv.errors))}
 const plan=compile(join(here,'inputs'));
 for(const from of [...starts,'clean']){const incoming=json('calibration/'+from);assert.equal(incoming.status==='PASS',from==='clean');assert.deepEqual(incoming.key.plan,plan);assert.equal(sha(read('start/'+from+'-extract.patch')),json('start/'+from+'-extract').sha256)}
 const clean=json('calibration/clean');
 assert.equal(route(clean),'accept');assert.equal(route(clean,['malformed block']),'owner');assert.equal(route({}),'inspect');
 log('dispatch',{utc:new Date().toISOString(),ms,choices});
 log('allocation',rows);
 log('freeze',Object.fromEntries([...tools,'seed.sh','job.md','protocol.md','trial.mjs','allocation.json','ticket.md','standard.json','cases.json','challenge.mjs','calibrate.mjs','starts.mjs','route.mjs','dispatch.json','evaluate.mjs',...['inputs','start','calibration','originals'].flatMap(folder=>fs.readdirSync(join(here,folder)).sort().map(f=>folder+'/'+f))].map(f=>[f,sha(read(f))])));
 console.table(rows);console.log(sha(read('freeze.json')));
}else for(const [f,h] of Object.entries(json('freeze')))assert.equal(sha(read(f)),h,f);
function install(cwd,files){for(const f of files)fs.copyFileSync(join(here,f),join(cwd,'sandbox',f.split('/').at(-1)))}
function build(cwd){
 fs.rmSync(join(cwd,'calm-diagram/dist'),{recursive:true,force:true});
 const p=spawnSync('npm',['run','build','-w','calm-diagram'],{cwd,encoding:'utf8',timeout:150000,maxBuffer:16e6});
 const summary=(p.stdout+'\n'+p.stderr).replaceAll(cwd,'<repo>').split('\n').filter(s=>/error|cannot|not found/i.test(s)).slice(0,8).map(s=>s.slice(0,250));
 return {exit:p.status,signal:p.signal,summary};
}
for(const id of ids){
 const row=rows.find(r=>r.id===id);assert(row);
 const {from,policy}=row;const follow=command.includes('ticket'),post=command==='post',gate=command==='gate'||post;
 const key=(follow?'u':'')+id, name=gate?'check-'+id+(post?'-post':'-extract'):key,cwd=join(base,name),dir=join(cwd,'sandbox');
 const input=post?`follow/${id}`:follow||gate?`patches/${id}-extract`:`start/${from}-extract`;
 const patch=read(input+'.patch'),hash=sha(patch);assert.equal(hash,json(input).sha256);
 if(follow){const g=json('gate/'+id);assert.equal(g.sha256,hash);assert(g.forward)}
 const git=(...args)=>execFileSync('git',args,{cwd,maxBuffer:32e6});
 if(command.startsWith('collect')){
  const records=f=>fs.readFileSync(join(dir,f+'.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
  const clock=JSON.parse(fs.readFileSync(join(dir,'time.json'))),saves=records('saves');
  assert.equal(clock.limit,follow?360000:600000);assert.equal(saves[0].hash,hash);assert.equal(saves[0].reason,'input');
  for(const s of saves)assert.equal(s.eligible,s.ms<=clock.limit&&s.ms>=0);
  const last=saves.filter(s=>s.eligible).sort((a,b)=>b.ms-a.ms)[0];
  const output=fs.readFileSync(join(dir,last.hash+'.patch'));assert.equal(sha(output),last.hash);
  for(const f of follow?['plan.mjs','clock.mjs','ticket.md']:[...tools,...fs.readdirSync(join(here,'inputs')).map(f=>'inputs/'+f)])assert.equal(sha(fs.readFileSync(join(dir,f.split('/').at(-1)))),sha(read(f)),f);
  if(!follow){assert.equal(sha(fs.readFileSync(join(dir,'job.md'))),sha(read('job.md')));assert.equal(sha(fs.readFileSync(join(dir,'incoming.json'))),sha(read('calibration/'+from+'.json')))}
  const advice=fs.existsSync(join(dir,'advice.jsonl'))?records('advice'):[];
  const file=follow?'follow/'+id:'patches/'+id+'-extract';write(file+'.patch',output);
  log(file,{id,input:hash,sha256:last.hash,clock,saves,advice});console.log(key,last.ms,last.hash!==hash?'changed':'unchanged',saves.length);continue;
 }
 assert(['seed','ticket','gate','post'].includes(command));
 execFileSync('bash',[join(here,'seed.sh'),name]);
 execFileSync('git',['apply','--index','--whitespace=nowarn','-'],{cwd,input:patch});
 assert.equal(sha(git('diff','--cached','--binary','--full-index','HEAD')),hash);
 const library=build(cwd);
 if(follow){install(cwd,['ticket.md','clock.mjs','plan.mjs']);console.log(name,'ready',library.exit);continue}
 install(cwd,[...tools,...fs.readdirSync(join(here,'inputs')).map(f=>'inputs/'+f)]);
 fs.symlinkSync(process.env.JAVA_HOME,join(dir,'jdk'));
 if(!gate){assert.equal(library.exit,json('calibration/'+from).build.exit);fs.writeFileSync(join(dir,'job.md'),read('job.md'));fs.copyFileSync(join(here,'calibration',from+'.json'),join(dir,'incoming.json'));console.log(id,'ready');continue}
 const res=spawnSync('node',['sandbox/calm.mjs','intent','check','--json'],{cwd,encoding:'utf8',timeout:400000,maxBuffer:16e6});
 const result=JSON.parse(res.stdout);assert.equal(res.status,{PASS:0,FAIL:1,UNKNOWN:2}[result.status]);
 assert.deepEqual(result.key.plan,compile(join(here,'inputs')));assert.equal(result.key.tool,json('calibration/'+from).key.tool);
 assert.equal(sha(git('diff','--cached','--binary','--full-index','HEAD')),hash);git('diff','--quiet');
 const pass=library.exit===0&&result.status==='PASS';const forward=pass;
 log((post?'post/':'gate/')+id,{id,sha256:hash,library,result,pass,forward});
 console.log(id,policy,library.exit,result.status,forward?'forward':'block');
}
