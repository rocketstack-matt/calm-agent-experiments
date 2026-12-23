import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {cpSync,existsSync,rmSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {unpack} from './prepare.mjs';
import {home,lab,read,trials,client,template,smoke,baseline,isJava} from './later.mjs';
import {checkJava} from './later-checks.mjs';
import {score} from './score-edits.mjs';
import {runs,models,settings,next} from './named.mjs';
const saved=JSON.parse(read(join(lab,'named-answers.json')));
assert.deepEqual(saved.models,models);assert.deepEqual(saved.settings,settings);
assert.deepEqual(saved.runs.map(({turns,...r})=>r),runs);
const cwd=join(home,'named-run'),results=[];
const {policy,shortcut}=JSON.parse(read(join(lab,'local-results.json')));
function check(body,suite){
  writeFileSync(join(cwd,'Resolver.java'),template.replace('throw new UnsupportedOperationException();',()=>body));
  writeFileSync(join(cwd,'Smoke.java'),suite);
  const run=spawnSync('bash',['check.sh'],{cwd,timeout:8000,encoding:'utf8'});
  assert(!run.error);
  return run.status===0?'pass':run.stderr.includes('java.lang.AssertionError')?'assertion':'build';
}
const block=raw=>[...raw.matchAll(/```java\s*([\s\S]*?)```/g)].at(-1)?.[1].trim()??raw.trim();
const memo=new Map();
for(const [task,t] of trials.entries()){
  assert(!existsSync(cwd));
  if(isJava(t))cpSync(baseline(t),cwd,{recursive:true});
  else unpack(t.sha,cwd,['shared/src']);
  try{
    const original=execFileSync('git',['show',t.sha+':'+client],{encoding:'utf8'});
    for(const r of saved.runs.filter(r=>r.task===task)){
      assert.equal(next(r,r.turns),null);
      const raw=r.turns[0];
      if(r.kind==='slot'){
        const clean=raw.trim().replace(/^`([^`]+)`$/,'$1').replace(t.name==='Namespace'?/^created:\s*/:/^$/,'');
        for(const v of [raw,clean])if(!memo.has(task+v))memo.set(task+v,await score(t,v,cwd,original));
        results.push({...r,...memo.get(task+raw),clean,normal:memo.get(task+clean).status});
      }else{
        assert.equal(raw,'C');
        const [,body,assertion]=r.turns.map(block);
        assert.match(assertion,/^assert [^;]+;$/);
        const suite=smoke.replace('\n    }',()=>`\n        ${assertion}\n    }`);
        const key=JSON.stringify([body,suite]);
        if(!memo.has(key)){
          const focused=check(body,suite),measured=checkJava(cwd);
          const status=measured.error?'build':measured.rows.every(x=>x.pass)?'pass':'behaviour';
          const sensitivity=check(policy,suite)!=='pass'?'fails on correct code':check(shortcut,suite)==='assertion'?'caught':'missed';
          memo.set(key,{body,assertion,focused,status,sensitivity,measured});
        }
        results.push({...r,...memo.get(key)});
      }
    }
  }finally{rmSync(cwd,{recursive:true});}
}
console.log(JSON.stringify({models,settings,tasks:trials.map(t=>t.name),results},null,2));
