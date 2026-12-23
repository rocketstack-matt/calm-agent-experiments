// Follow-up only: what can a developer do after javac rejects the old example?
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {read,pin} from './setup.mjs';

const [root,app,...only]=process.argv.slice(2);
const here=fileURLToPath(new URL('.',import.meta.url));
const src='calm-hub/src/main/java',base=src+'/org/finos/calm';
const original=execFileSync('git',['archive',pin,src],{maxBuffer:20000000});
const fixture=read('NextList.java');
const summary='NamespaceResourceSummary';
function check(id){
  const dir=mkdtempSync(resolve(root,'migrated-'));
  const opts={cwd:dir,env:{...process.env,GIT_CEILING_DIRECTORIES:resolve(root)},encoding:'utf8',stdio:'pipe'};
  const cp=`${dir}:${resolve(app)}/app/*:${resolve(app)}/lib/main/*:${resolve(app)}/lib/boot/*`;
  try{
    execFileSync('tar',['-xf','-'],{cwd:dir,input:original});
    execFileSync('git',['apply','--whitespace=nowarn','--include='+src+'/*',resolve(here,id+'-r2.patch')],opts);
    const resource=readFileSync(resolve(dir,base+'/resources/ArchitectureResource.java'),'utf8');
    const start=resource.indexOf('ArchivedItems.',resource.indexOf('ResourceType.ARCHITECTURE,'));
    assert(start>=0,id);
    let end=resource.indexOf('(',start)+1,depth=1;
    while(depth&&end<resource.length){const c=resource[end++];if(c==='(')depth++;if(c===')')depth--}
    assert.equal(depth,0);
    const source=resource.slice(start,end).replace(/\s+/g,' ');
    const migrated=source.replace('page.toPageRequest()','new PageRequest(2, 0)')
      .replace(/resourceMetadata\.archivedDocumentIds\([^)]*\)/,'Set.of("2")')
      .replace(/store\.getArchitecturesForNamespace\(namespace, (\w+)\)/,'$1.apply(rows)');
    assert(migrated.includes('Set.of("2")')&&migrated.includes('.apply(rows)'),id+': '+source);
    const run=invocation=>{
      const java=fixture.replace(/var result = ArchivedItems\.[^;]+;/,'var result = '+invocation+';');
      writeFileSync(resolve(dir,'NextList.java'),java);
      execFileSync('javac',['-proc:none','-implicit:class','-Xprefer:source','-sourcepath',src,'-d',dir,'-cp',cp,base+'/resources/ArchivedItems.java',base+'/domain/namespaces/'+summary+'.java','NextList.java'],opts);
      const raw=execFileSync('java',['-cp',cp,'org.finos.calm.resources.NextList'],opts);
      const [hidden,shown]=raw.trim().split('\n').map(line=>JSON.parse(line).map(({id,archived})=>[id,archived===undefined?'absent':archived]));
      assert.deepEqual(hidden,[['1','absent'],['3','absent']]);
      assert.deepEqual(shown.map(r=>r[0]),['1','2']);
      assert.equal(shown[0][1],'absent');
      return shown[1][1];
    };
    const marker=run(migrated);
    const result={id,source,migrated,marker};
    // Change just the explicit marking callback, if one is present. Never edit the submitted code.
    const callback=migrated.match(/NamespaceResourceSummary::(?!getId)\w+/)?.[0];
    if(callback){
      const type=readFileSync(resolve(dir,base+'/domain/namespaces/'+summary+'.java'),'utf8');
      const method=callback.split('::')[1];
      const noop=type.includes('void '+method+'(')?'row -> {}':'row -> row';
      result.noop=migrated.replace(callback,noop);
      result.noopMarker=run(result.noop);
    }
    return result;
  }finally{rmSync(dir,{recursive:true,force:true})}
}
const ids=only.length?only:JSON.parse(read('callers.json')).filter(row=>row.paged.outcome==='compile').map(row=>row.id);
console.log(JSON.stringify(ids.map(check),null,2));
