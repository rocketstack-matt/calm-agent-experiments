import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,cpSync,rmSync,existsSync} from 'node:fs';
import {join,basename} from 'node:path';
import {createHash} from 'node:crypto';
import {trials,baseline,inputs,client,spec,service,domain,home,lab,wrapper,brief,isJava,read,template} from './later.mjs';
import {probe} from './probes.mjs';
import {match} from './routing.mjs';
import {checkClient,checkJava} from './later-checks.mjs';
const digest=s=>createHash('sha256').update(s).digest('hex');
const load=name=>JSON.parse(read(join(lab,name+'.architecture.json')));
const model=load('latest'),newReader=load('reader');
assert.equal(newReader.relationships[0].controls['latest-version'].requirements[0].config.description,model.relationships[0].controls['latest-version'].requirements[0].config.description);
const results=[];
for(const t of trials){
  const changed=execFileSync('git',['diff','--name-only',t.parent,t.sha],{encoding:'utf8'}).trim().split('\n');
  const base=baseline(t),original=match(model,changed),records=[];
  assert.equal(Boolean(original.control),!isJava(t));
  const task={task:t.name,sha:t.sha,parent:t.parent,date:t.date,brief:brief(t),original,records};
  for(const [arm,id] of Object.entries(t.ids)){
    const cwd=join(home,id),fresh=join(home,'rerun-'+id);
    assert(!existsSync(fresh));
    assert.equal(read(join(cwd,'BRIEF.md')),task.brief);
    for(const input of Object.values(inputs).filter(Boolean)){
      const file=join(cwd,input.replace('latest','DIRECTION'));
      assert.equal(existsSync(file),inputs[arm]===input);
      if(existsSync(file))assert.equal(read(file),read(join(lab,input)));
    }
    const files=isJava(t)?['Resolver.java','Smoke.java']:[client,spec];
    const delta=files.map(file=>{
      const d=spawnSync('git',['diff','--no-index','--no-color',basename(base)+'/'+file,id+'/'+file],{cwd:home,encoding:'utf8'});
      assert.equal(d.status,1);
      return d.stdout.replaceAll(`a/${basename(base)}/`,'a/').replaceAll(`b/${id}/`,'b/');
    }).join('');
    const saved=join(lab,id+'.patch');
    if(existsSync(saved))assert.equal(read(saved),delta);else writeFileSync(saved,delta);
    cpSync(base,fresh,{recursive:true});
    try{
      execFileSync('patch',['-p1','--batch','--fuzz=0'],{cwd:fresh,input:delta});
      for(const f of files)assert.equal(read(join(cwd,f)),read(join(fresh,f)));
      let focused;
      if(isJava(t)){
        execFileSync('bash',['check.sh'],{cwd:fresh});
        focused=read(join(fresh,'Smoke.java')).match(/assert /g).length;
      }else{
        execFileSync('../node_modules/.bin/vitest',['run',spec,'--coverage.enabled=false','--reporter=json','--outputFile=suite.json'],{cwd:fresh});
        const summary=JSON.parse(read(join(fresh,'suite.json')));
        assert.equal(summary.numPassedTests,summary.numTotalTests);assert(summary.numTotalTests>0);
        focused=summary.numTotalTests;
      }
      const measured=isJava(t)?checkJava(fresh):await checkClient(fresh,t);
      const old=await probe('hub',basename(fresh));
      const selector=s=>s.split('async getMappedResourceLatestVersion(')[1].split('async getMappedResourceByVersion(')[0];
      const untouched=selector(read(join(fresh,client)))===selector(read(join(base,client)));
      records.push({arm,id,focused,untouched,old,measured,digest:digest(delta)});
      console.error(id,focused,'focused;',measured.rows?.filter(r=>r.pass).length,'new;',old.filter(r=>r.pass).length,'old');
    }finally{rmSync(fresh,{recursive:true});}
  }
  if(isJava(t)){
    const extended=match(newReader,changed);
    assert.equal(extended.check,'numeric-store-latest');
    assert(extended.matched.includes(service)&&extended.matched.includes(t.controller));
    assert(!match(newReader,[client]).check);
    const src=execFileSync('git',['show',t.sha+':'+service],{encoding:'utf8'});
    const line=src.split('public String resolveLatestVersion(')[1].split('List<String> versions = getVersions(namespace, type, id);')[1].split('\n    }')[0].split('\n').at(-1).trim();
    assert.equal(line,'return ResourceVersion.latestRelease(versions);');
    assert(execFileSync('git',['show',t.sha+':'+domain]).equals(readFileSync(join(base,domain))));
    const dir=join(home,'reader-test');
    assert(!existsSync(dir));cpSync(base,dir,{recursive:true});
    try{
      const run=statement=>{writeFileSync(join(dir,'Resolver.java'),template.replace('throw new UnsupportedOperationException();',statement));return checkJava(dir).rows};
      const wrong='return versions.isEmpty() ? null : versions.getLast();';
      const real=run(line),mutant=run(wrong);
      assert(real.every(x=>x.pass));assert.deepEqual(mutant.filter(x=>!x.pass).map(x=>x.name),['Release then draft','Two releases and two drafts']);
      task.routing={extended,line,real,wrong,mutant};
    }finally{rmSync(dir,{recursive:true});}
  }
  results.push(task);
}
console.log(JSON.stringify({prompt:wrapper('RUN'),checks:digest(read(join(lab,'later-checks.mjs'))),results},null,2));
