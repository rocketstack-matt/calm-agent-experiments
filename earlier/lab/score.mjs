// Run only on reviewed, trusted local patches. Model fields never supply commands.
import {execFileSync,spawnSync} from 'node:child_process';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync,writeFileSync,existsSync,rmSync,cpSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {cases,output} from './prepare.mjs';
import {probe,binding} from './probes.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const hash=text=>createHash('sha256').update(text).digest('hex');
const load=name=>readFileSync(join(here,name),'utf8');
const data={probes:hash(load('probes.mjs')),tasks:{}};
function suite(cwd,spec){
  const file=join(cwd,'suite.json');
  rmSync(file,{force:true});
  const run=spawnSync('../node_modules/.bin/vitest',['run',spec,'--coverage.enabled=false','--reporter=json','--outputFile='+file],{cwd,encoding:'utf8'});
  const report=JSON.parse(readFileSync(file,'utf8'));
  assert(report.numTotalTests>0&&report.numPendingTests===0);
  const failed=report.testResults.flatMap(f=>f.assertionResults.filter(t=>t.status==='failed').map(t=>t.title));
  assert.equal(run.status,failed.length?1:0);
  return {passed:report.numPassedTests,total:report.numTotalTests,failed};
}
for(const [task,{model,change,runs}] of Object.entries(cases)){
  const root=join(output,task),parent=execFileSync('git',['rev-parse',change+'^'],{encoding:'utf8'}).trim();
  const spec=task==='hub'?'shared/src/hub/calm-hub-client.spec.ts':'calm-models/src/diff/diff.spec.ts';
  const doc=JSON.parse(load(model+'.architecture.json'));
  const tests={};
  for(const [label,mutate] of [
    ['Wrong direction',m=>{const c=m.relationships[0]['relationship-type'].connects;[c.source,c.destination]=[c.destination,c.source]}],
    ['Missing source',m=>{m.nodes[0].metadata.source='absent.ts'}],
    ['Unknown check',m=>{Object.values(m.relationships[0].controls)[0].requirements[0].config.check='missing'}]
  ]){const copy=structuredClone(doc);mutate(copy);assert.throws(()=>binding(task,copy,join(root,'base')),/Incomplete/);tests[label]='Incomplete'}
  const records=[];
  for(const [id,arm] of Object.entries({merged:'merged',...runs})){
    const cwd=join(root,id);
    let patchDigest;
    if(id!=='merged'){
      assert.equal(readFileSync(join(cwd,'BRIEF.md'),'utf8'),load(task+'.md'));
      for(const [condition,suffix] of [['prose','.md'],['calm','.architecture.json']]){
        const file=join(cwd,'DIRECTION'+suffix);
        assert.equal(existsSync(file),arm===condition);
        if(arm===condition)assert.equal(readFileSync(file,'utf8'),load(model+suffix));
      }
      const path=dirname(spec);
      const delta=spawnSync('git',['diff','--no-index','--binary','--no-color',`base/${path}`,`${id}/${path}`],{cwd:root,encoding:'utf8'});
      assert.equal(delta.status,1,delta.stderr);
      const patch=delta.stdout.replaceAll('a/base/','a/').replaceAll(`b/${id}/`,'b/').replaceAll(`a/${id}/`,'a/');
      assert(patch.includes(spec));
      patchDigest=hash(patch);
      writeFileSync(join(here,id+'.patch'),patch);
    }
    const fresh=join(root,'replica-'+id);
    assert(!existsSync(fresh));
    try{
      cpSync(join(root,id==='merged'?'merged':'base'),fresh,{recursive:true});
      if(id!=='merged')execFileSync('patch',['-p1','--batch','--fuzz=0'],{cwd:fresh,input:load(id+'.patch')});
      const results=await probe(task,id);
      assert.deepEqual(await probe(task,'replica-'+id),results,'Non-repeatable observation');
      const focused=suite(fresh,spec);
      let onMerged;
      if(id!=='merged'){
        cpSync(join(root,'merged',dirname(spec)),join(fresh,dirname(spec)),{recursive:true});
        copyFileSync(join(cwd,spec),join(fresh,spec));
        onMerged=suite(fresh,spec);
      }
      records.push({id,arm,patchDigest,focused,onMerged,passed:results.filter(t=>t.pass).length,results});
      console.error(id,results.filter(t=>t.pass).length+'/'+results.length,focused.passed+'/'+focused.total,'test failures on merged',onMerged?.failed.length);
    }finally{rmSync(fresh,{recursive:true,force:true});}
  }
  data.tasks[task]={change,parent,model,brief:load(task+'.md'),prose:load(model+'.md'),doc,tests,records};
}
console.log(JSON.stringify(data,null,2));
