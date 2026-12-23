// Exploratory: is changing the argument type enough to fix the copied unpaged call?
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {read,pin} from './setup.mjs';
const [root,app]=process.argv.slice(2).map(path=>resolve(path));
const cwd=mkdtempSync(resolve(root,'unpaged-'));
const opts={cwd,env:{...process.env,GIT_CEILING_DIRECTORIES:root},encoding:'utf8',stdio:'pipe'};
const src='calm-hub/src/main/java';
const cp=`${cwd}:${app}/app/*:${app}/lib/main/*:${app}/lib/boot/*`;
try{
  const original=execFileSync('git',['archive',pin,src],{maxBuffer:20000000});
  execFileSync('tar',['-xf','-'],{cwd,input:original});
  execFileSync('git',['apply','--whitespace=nowarn','--include='+src+'/*',fileURLToPath(new URL('t10-r2.patch',import.meta.url))],opts);
  const adapted=read('NextUnpaged.java').replace('() -> Set.of','Set.of');
  const results=['visible','marked'].map(method=>{
    const java=adapted.replace('ArchivedItems.visible(',`ArchivedItems.${method}(`);
    writeFileSync(resolve(cwd,'NextUnpaged.java'),java);
    execFileSync('javac',['-proc:none','-Xprefer:source','-implicit:class','-sourcepath',src,'-cp',cp,'-d',cwd,'NextUnpaged.java'],opts);
    const raw=execFileSync('java',['-cp',cp,'org.finos.calm.resources.NextUnpaged'],opts);
    const [visible,inclusive]=raw.trim().split('\n').map(s=>JSON.parse(s).map(({id,archived})=>[id,archived===undefined?'absent':archived]));
    assert.deepEqual(visible,[['1','absent'],['3','absent']]);
    assert.deepEqual(inclusive,[['1','absent'],['2',method==='marked'?true:'absent'],['3','absent']]);
    return {call:java.match(/var result = (.+);/)[1],visible,inclusive};
  });
  console.log(JSON.stringify({id:'t10',results},null,2));
}finally{rmSync(cwd,{recursive:true,force:true})}
