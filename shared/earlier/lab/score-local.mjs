// Apply only the saved and reviewed Java statements in local-answers.json.
import {join} from 'node:path';
import {writeFileSync,existsSync,cpSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {trials,inputs,isJava,lab,read,home,baseline,template,smoke} from './later.mjs';
import {checkJava} from './later-checks.mjs';
import {browse,seeds,start,lookup,implementation,test} from './local-agent.mjs';
const answers=JSON.parse(read(join(lab,'local-answers.json')));
const cwd=join(home,'local-java'),results=[];
const prompts=Object.fromEntries(Object.keys(inputs).map(k=>[k,start(k)]));
const sources=Object.fromEntries([...('ABC')].map(k=>[k,lookup(k)]));
assert.equal(answers.length,18);
assert(!existsSync(cwd));cpSync(baseline(trials.find(isJava)),cwd,{recursive:true});
function runChecks(body,suite){
  rmSync(join(cwd,'classes'),{recursive:true,force:true});
  writeFileSync(join(cwd,'Resolver.java'),template.replace('throw new UnsupportedOperationException();',()=>body));
  writeFileSync(join(cwd,'Smoke.java'),suite);
  const run=spawnSync('bash',['check.sh'],{cwd,encoding:'utf8',timeout:8000});
  assert(!run.error);
  return run;
}
// Keep null and empty inputs working so the fault affects only mixed histories.
const policy='return ResourceVersion.latestRelease(versions);';
const shortcut='return versions == null || versions.isEmpty() ? null : versions.getLast();';
function sensitivity(suite){
  if(runChecks(policy,suite).status!==0)return 'fails on correct code';
  const wrong=runChecks(shortcut,suite);
  if(wrong.status===0)return 'missed';
  assert.match(wrong.stderr,/java.lang.AssertionError/);
  return 'caught';
}
const statusOf=m=>m.error?'build':m.rows.every(x=>x.pass)?'pass':'behaviour';
// Secondary score: remove only a complete matching method or class wrapper.
function unwrap(reply){
  const method=reply.trim().match(/^(?:(?:import java\.util\.List;\s*)?(?:public )?class Resolver\s*\{\s*)?static String select\(List<String> versions\)\s*\{\s*([\s\S]*?)\s*\}\s*(\})?$/);
  if(!method||method[0].includes('class Resolver')!==Boolean(method[2]))return reply;
  return method[1];
}
const amp=[];
try{
  assert.equal(sensitivity(smoke),'missed');
  for(const [arm,id] of Object.entries(trials.find(isJava).ids)){
    const suite=read(join(home,id,'Smoke.java'));
    amp.push({arm,id,sensitivity:sensitivity(suite)});
  }
  for(const size of ['0.6','1.7','4'])for(const arm of Object.keys(inputs))for(const seed of seeds){
    const rows=answers.filter(r=>r.size===size&&r.arm===arm&&r.seed===seed);
    assert.equal(rows.length,1);
    const [r]=rows;
    assert(Object.hasOwn(sources,r.letter));
    const suite=smoke.replace('\n    }',()=>`\n        ${r.assertion}\n    }`);
    const run=runChecks(r.body,suite);
    const measured=checkJava(cwd);
    const status=statusOf(measured);
    const stripped=unwrap(r.body);
    let tolerant=status;
    if(stripped!==r.body){
      writeFileSync(join(cwd,'Resolver.java'),template.replace('throw new UnsupportedOperationException();',()=>stripped));
      tolerant=statusOf(checkJava(cwd));
    }
    const tested=run.status===0&&/\bassert\s*[(\w"!]/.test(r.assertion);
    const source=browse['ABC'.indexOf(r.letter)];
    results.push({...r,source,measured,status,tolerant,tested,sensitivity:sensitivity(suite),diagnostics:run.stderr.split('\n').slice(0,4).join('\n')});
    console.error(size,arm,seed,source,status,tested);
  }
}finally{rmSync(cwd,{recursive:true});}
console.log(JSON.stringify({prompts,sources,implementation,test,policy,shortcut,amp,results},null,2));
