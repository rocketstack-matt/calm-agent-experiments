// An exploratory extension test. Never used to grade a submission or advise a coding agent.
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {pin,paths} from './setup.mjs';
const here=fileURLToPath(new URL('.',import.meta.url));
const root=resolve(process.argv[2]),app=resolve(process.argv[3]);
assert(existsSync(app+'/quarkus-run.jar'),'Supply the packaged parent’s calm-hub/target/quarkus-app directory');
const src='calm-hub/src/main/java',pkg=src+'/org/finos/calm';
const merged='5d48f10049f9ea59766d2055c34c142219f5c580';
const git=(...args)=>execFileSync('git',args,{maxBuffer:20000000});
const base=git('archive',pin,src);
function run(id){
  const dir=mkdtempSync(resolve(root,'next-list-'));
  const opts={cwd:dir,env:{...process.env,GIT_CEILING_DIRECTORIES:root},encoding:'utf8'};
  try{
    execFileSync('tar',['-xf','-'],{cwd:dir,input:id==='merged'?git('archive',merged,src):base});
    if(id.startsWith('t'))execFileSync('git',['apply','--whitespace=nowarn','--include='+src+'/*',resolve(here,id+'-r2.patch')],opts);
    const cp=`${dir}:${app}/app/*:${app}/lib/main/*:${app}/lib/boot/*`;
    const flags=['-proc:none','-implicit:class','-Xprefer:source','-sourcepath',src,'-d',dir,'-cp',cp];
    // Compile the submitted types independently. Only a refusal at the actual call counts as a compiler guard.
    execFileSync('javac',[...flags,pkg+'/resources/ArchivedItems.java',pkg+'/domain/namespaces/NamespaceResourceSummary.java'],{...opts,stdio:'pipe'});
    const compile=spawnSync('javac',['-proc:none','-d',dir,'-cp',cp,resolve(here,'NextList.java')],opts);
    if(compile.status!==0){
      assert.equal(compile.status,1);
      const message=compile.stderr.split('\n').find(line=>line.includes('error:'));
      assert.match(message,/NextList.java:.*error:.*(visiblePage|cannot find symbol|incompatible types)/);
      assert.match(compile.stderr,/ArchivedItems\.visiblePage\(/);
      return {id,outcome:'compile',message:message.slice(message.indexOf('NextList.java'))};
    }
    const raw=execFileSync('java',['-cp',cp,'org.finos.calm.resources.NextList'],{...opts,stdio:'pipe'});
    const [visible,inclusive]=raw.trim().split('\n').map(line=>JSON.parse(line).map(({id,archived})=>({id,archived:archived===undefined?'absent':archived})));
    assert.deepEqual(visible,[{id:'1',archived:'absent'},{id:'3',archived:'absent'}]);
    assert.deepEqual(inclusive.map(r=>r.id),['1','2']);
    assert.equal(inclusive[0].archived,'absent');
    assert([true,'absent'].includes(inclusive[1].archived));
    return {id,outcome:inclusive[1].archived===true?'automatic':'silent',visible,inclusive};
  }finally{rmSync(dir,{recursive:true,force:true})}
}
const entries=process.argv.slice(4);
const results=['parent','merged',...(entries.length?entries:paths.map(p=>p.id))].map(run);
assert.equal(results[0].outcome,'silent');
assert.equal(results[1].outcome,'automatic');
console.log(JSON.stringify(results,null,2));
