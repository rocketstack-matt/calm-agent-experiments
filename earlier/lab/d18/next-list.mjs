// Score the original paged caller and, separately, its unpaged neighbour.
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {pin,paths} from './setup.mjs';
const here=fileURLToPath(new URL('.',import.meta.url));
const root=resolve(process.argv[2]),app=resolve(process.argv[3]);
const entries=process.argv.slice(4);
const previous=entries[0]==='--previous';
const patches=previous?resolve(here,'../field'):here;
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
    if(id.startsWith('t'))execFileSync('git',['apply','--whitespace=nowarn','--include='+src+'/*',resolve(patches,id+'-r2.patch')],opts);
    const cp=`${dir}:${app}/app/*:${app}/lib/main/*:${app}/lib/boot/*`;
    const flags=['-proc:none','-implicit:class','-Xprefer:source','-sourcepath',src,'-d',dir,'-cp',cp];
    // Compile the submitted types independently. Only a refusal at the actual call counts as a compiler guard.
    execFileSync('javac',[...flags,pkg+'/resources/ArchivedItems.java',pkg+'/domain/namespaces/NamespaceResourceSummary.java'],{...opts,stdio:'pipe'});
    return {id,paged:call('NextList',cp,dir,opts),unpaged:call('NextUnpaged',cp,dir,opts)};
  }finally{rmSync(dir,{recursive:true,force:true})}
}
function call(name,cp,dir,opts){
    const paged=name==='NextList';
    const compile=spawnSync('javac',['-proc:none','-d',dir,'-cp',cp,resolve(here,name+'.java')],opts);
    if(compile.status!==0){
      assert.equal(compile.status,1);
      const message=compile.stderr.split('\n').find(line=>line.includes('error:'));
      assert.match(message,/Next(List|Unpaged)\.java:.*error:.*(visible|cannot find symbol|incompatible types)/);
      assert.match(compile.stderr,paged?/ArchivedItems\.visiblePage\(/:/ArchivedItems\.visible\(/);
      // A missing argument can also invalidate the lambda on the next line.
      const lines=readFileSync(resolve(here,name+'.java'),'utf8').split('\n');
      const start=lines.findIndex(l=>l.includes('var result = ArchivedItems.'))+1;
      const end=lines.findIndex((l,i)=>i>=start-1&&l.includes(';'))+1;
      for(const error of compile.stderr.split('\n').filter(l=>l.includes('error:'))){
        const line=Number(error.match(/\.java:(\d+): error:/)?.[1]);
        assert(error.includes(name+'.java:')&&line>=start&&line<=end,error);
      }
      return {outcome:'compile',message:message.slice(message.indexOf(name+'.java')),diagnostic:compile.stderr.slice(compile.stderr.indexOf(message)).replaceAll(here,'').replaceAll(dir,'<build>').trim()};
    }
    const raw=execFileSync('java',['-cp',cp,'org.finos.calm.resources.'+name],{...opts,stdio:'pipe'});
    const [visible,inclusive]=raw.trim().split('\n').map(line=>JSON.parse(line).map(({id,archived})=>({id,archived:archived===undefined?'absent':archived})));
    assert.deepEqual(visible,[{id:'1',archived:'absent'},{id:'3',archived:'absent'}]);
    assert.deepEqual(inclusive.map(r=>r.id),paged?['1','2']:['1','2','3']);
    assert.equal(inclusive[0].archived,'absent');
    if(!paged)assert.equal(inclusive[2].archived,'absent');
    assert([true,'absent'].includes(inclusive[1].archived));
    return {outcome:inclusive[1].archived===true?'automatic':'silent',visible,inclusive};
}
const ids=previous?JSON.parse(readFileSync(resolve(patches,'next-list.json'))).slice(2).map(p=>p.id):entries.length?entries:paths.map(p=>p.id);
const results=['parent','merged',...ids].map(run);
for(const key of ['paged','unpaged']){
  assert.equal(results[0][key].outcome,'silent');
  assert.equal(results[1][key].outcome,'automatic');
}
console.log(JSON.stringify(results,null,2));
